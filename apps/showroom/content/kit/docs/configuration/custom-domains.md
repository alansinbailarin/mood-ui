# Custom domains

A workspace can serve its public page and its panel at its own domain (`salon.com`, `reservas.salon.com`) besides
`acme.example.com`. Once the domain works, the subdomain hands over to it, and every link the kit makes (invitations,
notifications, Stripe returns) uses it, with one exception: links that carry a credential stay on the platform's
subdomain (see [Sessions and credentials](#sessions-and-credentials)). The platform (the landing, signup, find
workspace and the admin) stays on the root domain, and a domain does not change the workspace's brand.

This page is for whoever runs the server. The code behind it is in [Domains](../packages/domains.md).

## What you need

- A server with a public IP address and ports 80 and 443 both open. Both: the certificate challenges use them.
- DNS you control for `domains.<root domain>`, the name a customer's subdomain points to.
- The Caddyfile of this release, read by a running Caddy. The image is the same; the file is mounted from `deploy/`, so
  restart Caddy after you update it: `docker compose restart caddy` (see [Docker images and the production stack](docker.md)).

## Turn it on

Nothing changes until you do these.

1. **Set the server's address.** In `deploy/.env`, set the variables below, then `docker compose up -d` (the backend
   restarts and Caddy reloads its Caddyfile).

   | Variable | Default | Meaning |
   | -------- | ------- | ------- |
   | `DOMAINS_SERVER_IP` | empty | This server's public IPv4 address: where a customer's main domain (`salon.com`) points. Empty: main domains cannot be connected (`domains.apex_unavailable`), only subdomains. |
   | `DOMAINS_SERVER_IPV6` | empty | Its IPv6 address, when it has one. A main domain then also needs an `AAAA` record. |
   | `DOMAINS_CNAME_TARGET` | empty | What a customer's subdomain points to. Empty: `domains.<root domain>`. |
   | `DOMAINS_TXT_PREFIX` | `_moodkit` | The ownership record is `<prefix>.<domain>`. |

   `DOMAINS_INTERNAL_HOSTS` (the Host Caddy's certificate question is made to) keeps its default,
   `backend,backend:8080,localhost,127.0.0.1`; there is no reason to change it unless you rename the backend service.

2. **Point `domains.<root domain>` at the server.** The wildcard record `*.<root domain>` that
   [Deploy to a VPS](../guides/deploy-to-a-vps.md#5-point-dns-at-the-server) asks for already covers it. Keep it DNS
   only if the zone is on Cloudflare: a proxied record would end the customer's TLS at Cloudflare.
3. **Turn the flag on.** In the admin, Flags, turn **Custom domains** on, for the whole platform or for one
   workspace (a rollout, or an exception). It is off by default.
4. **Give it to a plan.** The sample catalog (`backend/config/plans.php`) gives the feature `custom_domains` and
   three hosts to Business and none below. The plan editor changes it per plan. The quota counts every host a
   workspace has, a paused one too.
5. **Tell your workspaces.** The section is Settings, Domains.

## What a workspace does

In Settings, Domains, **Add domain**. The workspace types `salon.com` or `reservas.salon.com` and gets the
records to set at its registrar:

| Record | For | Where |
| ------ | --- | ----- |
| `TXT` at `_moodkit.<domain>` | proves the domain is theirs (the value is a token made for that domain) | every domain |
| `CNAME` to `domains.<root domain>` | sends visitors here | a subdomain |
| `A` to `DOMAINS_SERVER_IP`, and `AAAA` to `DOMAINS_SERVER_IPV6` when set | sends visitors here | a main domain |

The dialog names the registrar when it recognises it from the name servers (GoDaddy, Namecheap, Cloudflare, Google,
Hostinger, and a generic guide for the rest), lists its steps and links its DNS panel. Whoever clicked Add is often
not the person who manages the DNS, so **Email the instructions** sends the same records and steps to any address.
You can add a guide for another registrar (see [Domains](../packages/domains.md#dns-and-the-registrars-guides)).

Press **Verify** to check at once. A domain shows one of four states:

| State | Means |
| ----- | ----- |
| Waiting for DNS | The records are not right yet. The schedule checks every five minutes for 72 hours. Past that, a person presses Verify, which gives it another 72 hours. |
| Working | Both records are right. The workspace answers at the domain. |
| Not working | A domain that worked failed three checks in a row. The workspace answers at its subdomain again. One good check makes it Working again. |
| Paused | The plan no longer includes it, or a super admin paused it. It serves nothing and is not checked. |

A working domain is checked once a day, and a failing one every hour. A DNS resolver that cannot be reached never
counts against a domain: that run changes nothing.

### How the checks read DNS

The checks do not ask the server's own resolver (the provider's, behind Docker's `127.0.0.11`) for the customer's records.
They ask the domain's own name servers, directly. The reason: the first check almost always runs when the domain is
added, before the customer has set anything, and a resolver keeps that "no such name" answer for the zone's SOA
minimum (1800 seconds on Cloudflare, more on other zones). The customer sets the records a minute later, and every
public resolver already sees them, but the server would say "Waiting for DNS" for half an hour. The zone's servers keep
no such memory, so Verify turns right the moment the records are right.

How it works: the zone is the first name, going up from the domain, that has name servers (the resolver answers that,
since those are positive answers that exist long before). One or two of those servers are asked by IPv4 address over UDP
(TCP when the answer is truncated), two seconds each, without recursion. A CNAME that answers where an address or the
ownership text was asked is followed through the resolver: its target (`domains.<root domain>`) is a stable record. If
the authoritative path fails (no zone found, no reply in time, REFUSED, a server that is not authoritative for the
name), the check reads DNS through the resolver as before, so nothing gets worse. The server then needs outbound UDP and
TCP on port 53; where it cannot send that, set `DOMAINS_DNS_AUTHORITATIVE=false`.

**Main domain and aliases.** The first domain a workspace connects is its main one. The others are aliases: a visitor
who opens an alias is redirected (301) to the main one, with the same path. That is how `www.salon.com`, a
`salon.com.mx` or an old name keep working. For a main domain, the dialog offers to add `www.` as an alias too (a setting
the workspace keeps, `includeWww`). **Make main** is refused (`domains.not_active`) for a domain that does not work yet.

## How a request reaches the workspace

1. The browser opens `https://salon.com`. DNS sends it to your server, to Caddy.
2. Caddy has no certificate for that name yet, so it asks the backend whether it may issue one: a request to
   `http://backend:8080/internal/domains/allowed?domain=salon.com`. The backend says yes only for a host that is
   `active`, whose workspace is not suspended or deleted, with the flag on. Anything else is a 404, and Caddy refuses
   the connection without ever contacting the certificate authority.
3. Caddy proxies the request to the frontend, which asks the backend which workspace the host is (`GET
   /domains/lookup`, cached for 30 seconds) and serves that workspace.
4. An alias answers 301 to the main domain. A workspace's subdomain also answers 301 to the main domain for its public
   pages, and moves a signed-in person to the domain through a handoff, so the session follows.
5. The page talks to the API at `api.<root domain>`, like every other host. The backend accepts the origin of an active
   host, and nothing else.

A host nobody connected that reaches the server (a domain that was paused, removed or never added, or a stranger's name
pointed at your IP) gets a small page instead: a 404 that says "This domain is not connected" (or "Este dominio no está
conectado", by the visitor's language) and that the site's owner can connect it again. It is plain HTML with `noindex`, no
canonical, no link and none of your brand, so your landing never shows, or gets indexed, under a name that is not yours.
`/robots.txt` on that host answers 200 with `Disallow: /` and `/sitemap.xml` answers 404. The app does not run there, so a
page left open makes no calls to the API: the server asks the backend once per host every few seconds at most.

Nothing changes while the platform's flag **Custom domains** is off for everyone: then the backend cannot tell "nobody
connected it" from "the feature is off" (its 404 says `domains.disabled`), and an unknown host is served as it was,
with `noindex`. The same goes for a lookup that fails (a limiter, a backend that is down). The root domain, a workspace's
subdomain, the admin's host and an IP address are never asked about, with the flag on or off.

## Certificates

Certificates for customers' domains are issued by Caddy on demand, the first time somebody opens the domain, by the
HTTP-01 and TLS-ALPN challenges (ports 80 and 443). The first request takes a few seconds. They are kept in the
`caddy_data` volume: keep it, because losing it makes Caddy ask for new certificates, which the authority limits.

Each customer's domain is its own registered domain, so the authority's per-domain limits do not add up across your
customers. The root domain's own wildcard certificate is unchanged (`CADDY_TLS=cloudflare`, DNS-01). With
`CADDY_TLS=internal`, a test on one machine, the customers' domains get certificates from Caddy's own CA, still on
demand.

## What the platform refuses

| Refused | Because |
| ------- | ------- |
| The root domain and anything under it | Those are the platform's own hosts: workspaces, the API, the realtime server and the admin. |
| A name ending in `.local`, `.localhost`, `.internal`, `.invalid`, `.example`, `.test`, `.arpa` or `.onion` | Nobody can reach it from the internet. |
| An IP address, a port, a wildcard, a name with a user or a single label | It is not a domain a customer owns. |
| A host another workspace holds | One host, one workspace. |

### How a name cannot be squatted

A host is held only while it is active, failing or paused, or pending inside its 72 hours of checks, and never by a
deleted workspace. Anything else is released to whoever asks next: when someone adds a host whose previous holder is
a pending row past its window, that row is removed (and the removal is audited in the workspace that had it) and the
new workspace gets the name. Nobody can block a name by adding it and walking away. To keep a name, a workspace has
to prove the domain is its own with the TXT record, which only whoever controls the DNS can set.

## Sessions and credentials

- The session is per origin. A person signs in once on each host of a workspace, and nothing is shared between hosts.
- CORS and the realtime server accept the origin of an active host, and nothing else: the backend never answers `*`.
- A link that carries a credential (a password reset, an invitation, a notification preference) always points at the
  workspace's subdomain on the platform, never at a custom domain. The workspace's owner controls the custom domain,
  and could read what the link carries there. The same goes for the links in the emails of a workspace that has a
  main domain: only the ones with nothing secret in them follow it.
- A passkey belongs to the platform's root domain, so it works on a workspace's subdomain and never on its custom domain: there the sign-in's
  passkey button opens the workspace's subdomain page, which runs the passkey and hands the person back to the main domain signed in.
- A workspace's pages, its login included, are served by the same frontend on every host. A custom domain gets no more
  access than the subdomain had.

## Plans, pausing and the demo

Losing the feature or going over the quota pauses hosts: the aliases first, the newest first, and the main one last.
Upgrading brings them back to pending and they are checked at once. A host a super admin paused stays paused, and
holds its place.

A super admin can add, pause, resume and remove a workspace's domain from the workspace's page in the admin, and sees
the ones with a problem on the overview and at `/platform/domains`.

In a public demo (`DEMO_MODE`), adding a host is capped at ten an hour per person, and "Email the instructions" only
sends to `example.com`.

## Troubleshooting

| Symptom | Cause | Fix |
| ------- | ----- | --- |
| Add says it cannot connect a main domain | `DOMAINS_SERVER_IP` is empty | Set it in `deploy/.env` and `docker compose up -d`, or connect a subdomain. |
| The TXT record never turns right | The registrar appended the domain to the name (`_moodkit.salon.com.salon.com`), or proxies the record | Type only `_moodkit` where the registrar adds the domain itself, and the full name where it does not. Read the registrar's step in the dialog. |
| Routing says "Points somewhere else" | An old `A` record, or a proxy (Cloudflare's orange cloud) in front of the name | Replace the old record. In Cloudflare, set the record to DNS only. |
| It works, but the browser warns about the certificate | Port 80 is closed, or the first request is still being issued | Wait a few seconds and reload. Then check both ports are open and read `docker compose logs caddy`. |
| Caddy logs that on-demand TLS was not allowed | The backend said no: the host is not active, the flag is off, or the workspace is suspended | Check the domain's state in Settings, Domains and the flag in the admin. Test it from the stack: `docker compose exec caddy wget -qO- --server-response "http://backend:8080/internal/domains/allowed?domain=salon.com"` answers 200 for yes. |
| A domain stays "Waiting for DNS" after 72 hours | Automatic checks stopped | Press Verify, then look at which record the dialog says is wrong. |
| The domain is Not working although nothing changed | Three checks in a row found a record missing or changed (a registrar edit, a renewal that reset the zone) | Fix the record. One good check, run by the schedule within the hour or by Verify, makes it Working again. |
| The realtime bell does not update on the domain | The realtime server takes a new host within a minute | Wait a minute. If it still fails, check that `ws.<root domain>` is reachable (see [Realtime](realtime.md)). |

## Limits

- No white label: the platform's own name and brand stay on the platform's pages.
- No Cloudflare for SaaS: Caddy issues each certificate itself on your server.
- No automatic DNS: the workspace sets its own records (no Domain Connect, no registrar APIs).
- No email sent from the domain: the workspace's mail still goes out as the platform's.
- No per-domain content or analytics: a domain shows the workspace, the same as its subdomain.
- No wildcard custom domains: every host is connected one by one.
