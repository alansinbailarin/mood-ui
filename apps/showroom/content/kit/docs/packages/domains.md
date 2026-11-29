# Domains

A workspace's own domains: a buyer's customer connects `salon.com` or `reservas.salon.com`, proves it is theirs with a
DNS record, and the workspace answers there. Backend package `backend/packages/Domains` (namespace `MoodKit\Domains\`),
frontend layer `frontend/layers/domains`. Remove both and the kit behaves as before, because Tenancy's default
`WorkspaceHosts` knows only subdomains. How a buyer turns it on and what a workspace does is in
[Custom domains](../configuration/custom-domains.md); this page is for whoever extends the code.

## The table

`tenant_domains` is global on purpose: a request for `salon.com` has to become a workspace before any workspace is known,
as `tenants` does. It has a `tenant_id` and no row-level security, and the package lists it in
`Support\Database\GlobalTables` so `RlsCoverage` does not ask for a policy. Every query of a workspace's own filters by
`tenant_id` (`Hosts\WorkspaceDomains`), and only `Hosts\HostRows` and `Hosts\HostStates` write it, each inside the
workspace's advisory lock (`domains:<tenant id>`).

| Column | Holds |
| ------ | ----- |
| `id`, `tenant_id` | the host's id and its workspace (deleted with it) |
| `host` | unique, always lower case (punycode for an IDN) |
| `kind` | `subdomain` or `apex` (`salon.com.mx` is an apex: see `second_level_labels`) |
| `is_primary` | the workspace's main host |
| `status` | `pending`, `active`, `failing` or `paused` |
| `verification_token` | the value of the ownership `TXT` record |
| `verified_at`, `last_checked_at` | when it first worked and when it was last checked |
| `check_until` | until when the schedule keeps checking a pending host |
| `failures` | checks in a row that went wrong |
| `paused_reason` | `plan` or `admin`, set exactly when `status` is `paused` |
| `last_check` | `jsonb`: what the last check saw, `{at, provider, records: [{type, name, state, found}]}` |

The database enforces what the code relies on: a unique lower-case `host`, one primary per workspace (a partial unique
index on `tenant_id where is_primary`), and `paused_reason` present if and only if the host is paused. The platform's
read role is granted the table (`PlatformRead::grant`).

## States

| From | Check or event | To |
| ---- | -------------- | -- |
| (new) | added | `pending`, with `check_until` 72 hours ahead (`domains.pending_hours`) |
| `pending` | a check where every record is right | `active` |
| `pending` | a check that is wrong | `pending` (stays, nothing counts) |
| `pending` | past `check_until` | still `pending`, no longer checked: a person presses Verify, which adds 72 hours |
| `active` | a wrong check | `active`, `failures` + 1 |
| `active` | the third wrong check in a row (`failures_before_failing`) | `failing` |
| `active` or `failing` | a good check | `active`, `failures` 0 |
| any but `paused` | plan reconciler or super admin | `paused` with a reason |
| `paused` | the plan has room again, or a super admin resumes | `pending`, a fresh window, checked at once |

`domains:check` looks at a pending host inside its window every run, a failing host once an hour
(`recheck_failing_minutes`) and an active one once a day (`recheck_active_hours`). A paused host is never checked. A
resolver that is down (`DnsUnavailable`) changes nothing: no counter moves.

A host is held only while it is active, failing or paused, or pending inside its window, and never by a deleted
workspace. `Actions\AddDomains` releases what holds nothing (a pending row past its window, any row of a deleted
workspace) when someone asks for the name, so nobody can squat a name by adding it and walking away.

## Permissions and the menu

| Permission | Notes |
| ---------- | ----- |
| `domains.view` | see the workspace's domains and the Settings section |
| `domains.manage` | add, verify, make main, email the instructions, remove. Requires `domains.view`. |

The owner and the manager have both through their templates (`all`); a member neither. The package's one menu entry is
the admin's list, `/platform/domains` (`platform_admin`): the workspace's own screen is a section of Settings.

## Plans and flags

- Feature `custom_domains` and quota `custom_domains` (`DomainsPlansProvider`, counted by `Quotas\HostsCounter`: every
  host of the workspace, a paused one too). The quota's `limitByTier` is `[0 => 0, 2 => 3]`: a plan that says nothing
  of it gets none below tier 2 and three from it, so a catalog written before the package keeps its limits.
- Platform flag `domains.enabled` (`DomainsPlatformFlags`), off by default, forceable per workspace. It hides every
  host at once without taking one away: `HostDirectory` asks it on every answer.
- `Plan\PlanReconciler` makes a workspace's hosts agree with its plan. The places are the quota's limit (none without the
  feature), handed out to the primary and then the aliases by age. A host past the last place is paused with the reason
  `plan`, the newest first and the primary last; a host the plan paused that has a place again goes back to `pending`
  and is checked at once. A host a super admin paused stays paused and holds its place. It runs on `PlanGranted`,
  `PlanGrantEnded` and `SubscriptionPlanChanged` (`ReconcileDomainsPlan`), and every `reconcile_plans_minutes` for all
  workspaces with a host, from `domains:check`, because a catalog can change with no event.

## Routes

All under `/api/v1` except the last row.

| Route | Guard | Limiter |
| ----- | ----- | ------- |
| `GET /domains` | `workspace`, `domains.view` (no flag or plan guard, so the screen can say it is locked or off) | none |
| `POST /domains` | `domains.manage`, not impersonating, flag, feature `custom_domains`, demo cap `domains` | `domains` (20 a minute per member) |
| `POST /domains/{id}/verify` | `domains.manage`, flag (an impersonation may) | `domains-verify` (6 a minute per member) |
| `POST /domains/{id}/instructions` | `domains.manage`, not impersonating, flag | `domains-instructions` (5 an hour per member) |
| `POST /domains/{id}/primary` | `domains.manage`, not impersonating, flag | `domains` |
| `DELETE /domains/{id}` | `domains.manage` (an impersonation is refused by its group) | `domains` |
| `GET /domains/lookup?host=` | public: the frontend's server asks it before it knows the workspace | `domains-lookup` per host (600 a minute), and `CountLookupMisses` per address |
| `GET /platform/domains` | `platform` group (a signed-in super admin) | none |
| `GET /platform/workspaces/{workspace}/domains` | `platform` | none |
| `POST /platform/workspaces/{workspace}/domains` | `platform` | `platform` |
| `POST /platform/workspaces/{workspace}/domains/{id}/pause` and `/resume` | `platform` | `platform` |
| `DELETE /platform/workspaces/{workspace}/domains/{id}` | `platform` | `platform` |
| `GET /internal/domains/allowed?domain=` (not under `/api`) | Caddy only, see below | `domains-allowed` (600 a minute) |

Error codes: `domains.invalid_host` (422), `domains.host_reserved` (422), `domains.host_taken` (422),
`domains.apex_unavailable` (422), `domains.not_active` (422), `domains.paused` (409, `meta.reason` is `plan` or
`admin`), `domains.not_found` (404), `domains.workspace_not_found` (404); plus the platform's `plans.feature_not_included`,
`plans.quota_exceeded`, `platform.flag_off` and `auth.forbidden`.

### The route Caddy asks

`/internal/domains/allowed` is Caddy's `ask` for on-demand TLS: 200 with no body when a certificate may be issued for
`?domain=`, 404 otherwise. It is protected in two places. The backend answers only when the request was made to one of
`domains.internal_hosts` (`backend`, `backend:8080`, `localhost`, `127.0.0.1`, set by `DOMAINS_INTERNAL_HOSTS`): at any
other host, the API's own included, it is a 404, and the trusted-host middleware lets that path through for the
container's name alone. And `deploy/Caddyfile` answers 404 to `/internal` on every public site block, before the
request reaches the backend. `CaddyfileTest` asserts both the ask URL and that every public block blocks `/internal`.

`HostDirectory::mayHaveCertificate()` is the answer: the host is `active`, its workspace is not suspended or deleted, and
the flag is on.

## Settings

The group `domains` (`DomainsSettingsProvider`) has one key, `includeWww` (`boolean:strict`, default true): whether the
Add dialog offers `www` with a main domain. Viewing needs `domains.view`, changing it `domains.manage`. The domains
themselves are changed by their own routes, not by the page's Save.

## Notifications

Three event types (`DomainsNotificationsProvider`), to the owner and the manager by default, by email and in the app,
and none counts against the plan's emails.

| Event type | When |
| ---------- | ---- |
| `domains.activated` | a host that works, or works again (from `pending` or `failing`) |
| `domains.failing` | a host stopped working; it carries `problem.summary`, what is wrong, in every language |
| `domains.plan_paused` | the plan no longer includes a host |

The event key carries the moment of the change (`domains.<type>:<domain id>:<timestamp>`), so a state that does not
change sends nothing twice and a second failure after a recovery is news. An admin's pause sends nothing.

## Audit

Seven entries, `Domains\AuditEntries`, about a `TenantDomain`: `domains.domain.added`, `verified`, `failed`,
`primary_changed`, `paused`, `resumed` and `removed`. They are written in the workspace's own trail, and, when a super
admin did it, also on the platform's trail about that workspace (`Hosts\DomainTrail`).

## DNS and the registrars' guides

`Contracts\DnsResolver` answers the four lookups a check needs (`txt`, `cname`, `addresses`, `nameservers`) as plain
lists. `Dns\SystemDnsResolver` uses `dns_get_record`, which says `false` both for a name with no such record and for a
resolver that is down; to tell them apart it asks for a control name (the platform's own root domain) when a lookup
fails, and throws `DnsUnavailable` if that fails too. With no control name (development, where the root domain is
`localhost`) a failure is simply no record. Tests never touch the network: `fakeDns()` binds a zone in memory.

The app binds `Dns\AuthoritativeDnsResolver`, which wraps the system resolver: it finds the zone's name servers (the first name
going up the labels that has NS records, through the system resolver), takes the IPv4 address of one or two of them and asks
them directly through a `Dns\DnsTransport`, so no resolver's cached NXDOMAIN hides a record the customer set after the first
check. The transport is `Dns\NetDns2Transport` (`mikepultz/netdns2`, MIT, PHP 8.1+, last release 2026-02): UDP with recursion
off, TCP when truncated, a timeout per server, the next server on failure, and an answer that is not authoritative (`aa` unset)
counts as a failure. A CNAME answered in place of an address or a text is followed through the system resolver. Every failure
(`DnsQueryFailed`, no zone, no server address) falls back to the system resolver; `nameservers()` is always the system
resolver's. `domains.dns.authoritative` (`DOMAINS_DNS_AUTHORITATIVE`, default true) turns the whole path off;
`domains.dns.timeout_seconds` (2) and `max_servers` (2) are package defaults. Tests give the resolver a fake transport.

`Verification\DomainChecker` says, record by record, whether it is `ok`, `missing`, `elsewhere` or `old_value`, and
names the registrar from the name servers of the host or of the domain above it. A CNAME that is flattened or proxied
counts as right when the name resolves to `DOMAINS_SERVER_IP`.

The registrar guides are data (`Providers\ProviderCatalog`): one PHP file per registrar in
`backend/packages/Domains/resources/providers`, named by its slug (`godaddy`, `namecheap`, `cloudflare`, `google`,
`hostinger`, and `generic`, which answers when none is recognised). To add one, or replace one of the same name, put a
file in `backend/resources/domain-providers/<slug>.php` of the app:

```php
return [
    'name' => 'Acme DNS',
    'nameservers' => ['acmedns.example'],        // suffixes of the name servers that identify it
    'panel_url' => 'https://dns.acme.example',   // or null
    'steps' => [
        'en' => ['Sign in to Acme DNS.', 'Open the zone of your domain.', 'Add the records below, then press Verify.'],
        'es' => ['Entra a Acme DNS.', 'Abre la zona de tu dominio.', 'Agrega los registros de abajo y pulsa Verificar.'],
    ],
];
```

A language a guide does not have is shown in English.

## Links

A link to a workspace is built through `Tenancy\Urls\WorkspaceUrl`, never `"{$slug}.{$root}"` by hand.
`WorkspaceUrl::to()` and `origin()` ask `Tenancy\Contracts\WorkspaceHosts` for the workspace's primary host
(`DomainWorkspaceHosts`, bound by this package) and fall back to the subdomain; `GET /tenant` gains `primaryUrl`
(`Tenancy\TenantPrimaryUrl`) for the frontend. Only an `active` primary is used. A link that carries a credential uses
`WorkspaceUrl::onPlatform()` instead, which always names the platform's subdomain.

## CORS and Reverb

`Http\Middleware\AllowCustomDomainOrigin` takes `HandleCors`'s place in the global middleware. When the request's
`Origin` is an active host (with the frontend's scheme and port), that one origin joins the options of
`config/cors.php` for that request only. The regex of the root domain stays as it is, and `*` is never used.

`Reverb\DomainsApplicationProvider` is Reverb's own configured application with the active hosts added to
`allowed_origins` each time the application is asked for, which is on every connection, so a host that became active
after `reverb:start` is accepted within `origins_ttl` with no restart. It takes Reverb's `config` provider's place only
while the app still uses that one.

## Configuration

`config/domains.php` (the package ships the defaults, `backend/config/domains.php` reads the environment):

| Key | Default | Meaning |
| --- | ------- | ------- |
| `server_ip`, `server_ipv6` | null | where a main domain points (`DOMAINS_SERVER_IP`, `DOMAINS_SERVER_IPV6`) |
| `cname_target` | null | what a subdomain points to; null is `domains.<root domain>` (`DOMAINS_CNAME_TARGET`) |
| `txt_prefix` | `_moodkit` | ownership record `<prefix>.<host>` (`DOMAINS_TXT_PREFIX`) |
| `internal_hosts` | `backend`, `backend:8080`, `localhost`, `127.0.0.1` | hosts the certificate question is answered at (`DOMAINS_INTERNAL_HOSTS`) |
| `pending_hours` | 72 | the window of automatic checks of a new host |
| `recheck_active_hours`, `recheck_failing_minutes` | 24, 60 | how often a working and a failing host are checked |
| `failures_before_failing` | 3 | wrong checks in a row before `failing` |
| `checks_per_run`, `check_seconds_per_run` | 200, 240 | what one run of `domains:check` may do |
| `reconcile_plans_minutes` | 60 | how often the schedule reconciles every workspace's plan |
| `reserved_suffixes` | `local`, `localhost`, `internal`, `invalid`, `example`, `test`, `arpa`, `onion` | names refused |
| `second_level_labels` | `co`, `com`, `org`, `net`, `gov`, `edu`, `ac`, `gob`, `mil`, `nom` | `salon.com.mx` is an apex |
| `changes_per_minute`, `verifies_per_minute`, `instructions_per_hour` | 20, 6, 5 | per member |
| `lookups_per_host_per_minute`, `allowed_per_minute` | 600, 600 | per host |
| `lookup_misses_per_ip_per_minute` | 60 | past it, an address's lookups of hosts nobody has are 429 |
| `lookup_ttl`, `lookup_missing_ttl`, `origins_ttl`, `primary_ttl` | 30, 5, 60, 300 | seconds cached; every change forgets them at once |

## Commands and schedule

`php artisan domains:check` runs every five minutes (`onOneServer`, `withoutOverlapping`) from the scheduler the stack
already runs, so a deploy needs no new command. It checks the hosts that are due, the longest unchecked first, within
`checks_per_run` and `check_seconds_per_run`; what is left goes first on the next run. Once every
`reconcile_plans_minutes` it also reconciles every workspace's plan. `--host=<host>` checks that one now, due or not.

## The frontend layer

- `server/middleware/custom-host.ts` asks `GET /domains/lookup` for any host that core's `hostKind()` calls `other`
  (not the root domain, a subdomain or the admin's host). A connected host is that workspace (the event's context
  carries it for `robots.txt` and the sitemap); an alias is answered 301 to its primary with the same path and query;
  a host the backend says nobody connected (404 `domains.not_found`) is answered right there with `notConnectedReply()`
  (`app/utils/not-connected.ts`): a 404 HTML page in the visitor's language, `noindex`, no canonical, `robots.txt` 200
  `Disallow: /`, sitemap 404, and the Vue app never runs. A host the backend can say nothing about (404
  `domains.disabled` while the platform flag is off, a limiter, a failure) is served as before with `noindex`.
  `answerForHost()` keeps the three-way answer in a 5 second cache (30 when connected).
- `app/plugins/custom-host.ts` (`enforce: "pre"`) fills core's `useCustomHostState()` before tenancy reads the host.
- `server/middleware/workspace-primary.ts` answers 301 from a subdomain whose workspace has a primary host, for its
  public routes. Its panel and its way in are moved in the browser by the `workspace-primary` route middleware, through
  a handoff when someone is signed in. Core's `useWorkspacePrimaryState()` holds the primary origin
  (`GET /tenant`'s `primaryUrl`), and `workspaceUrl()` takes it as its fifth argument.
- `app/utils/host-routing.ts` lists `APP_ROUTES`, the top-level routes that are not a workspace's pages; a test fails
  when the app gains a route it does not name (`hostRoutingDrift.test.ts`).
- The Settings section (`DomainsSection`, added by the `kit:settings:sections` hook), the admin's list
  (`/platform/domains`), a card on each workspace's page (`kit:platform:workspace-sections`) and a card on the overview
  (`kit:platform:overview-sections`) live here too.
- Its words are under `domains.*` in `i18n/locales/{en,es}.json`.

## Testing

Backend: `domainsWorld($this)` sets the world (workspaces, a plan with the feature and room for three hosts, the flag on,
a fake resolver, the root domain `example.com` and a server address), `aDomain($tenant, 'salon.com', [...])` writes a
host straight to the table, and `fakeDns()` binds the in-memory zone. Test hosts are `.com` names, never `.test`, which is
a reserved suffix.

Frontend: the layer's tests use `tests/support`. The end to end spec (`frontend/tests/e2e/custom-domains.spec.ts`) runs
against a stub API (`support/stub-domains.ts`); Chromium maps `salon.test` and `www.salon.test` to this machine with
`--host-resolver-rules` in `playwright.config.ts`, and nothing else.

## Related

- [Custom domains](../configuration/custom-domains.md): turning it on, DNS, certificates and troubleshooting.
- [Tenancy](tenancy.md): `WorkspaceHosts`, `WorkspaceUrl` and the addresses of a workspace.
- [Plans](plans.md): the feature and the quota.
