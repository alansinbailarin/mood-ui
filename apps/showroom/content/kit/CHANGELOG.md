# Changelog

What changed in each release of Mood Kit, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the versions are tags of the distribution repository (`vX.Y.Z`).

A section titled **Upgrading** lists what you must run or set after you merge that version. Read it before you migrate. How to
merge a release is in [Update to a new version](docs/getting-started.md#update-to-a-new-version).

## [Unreleased]

## [0.13.1] - 2026-11-30

### Fixed

- `php artisan kit:add-on ai`, run by hand in a terminal, printed a raw line of git output and then said the add-on had no release yet.
  It now finds the release; you can still be asked for git credentials when it downloads.
- The guide for the add-on's license key splits the key line in two and adds a check that tells you whether the variable is set, for terminals
  (zsh on macOS) where a pasted line ended the prompt too soon and left the key empty.
- Rector's cache is now inside your project (`backend/storage/framework/cache/rector`) instead of a fixed folder of the system temp
  folder, which every copy of the kit on one machine shared: `composer refactor:check` in one copy could report the files of another.
- Vitest gives a suite's setup 60 seconds (it was 10) and a test 30: Nuxt takes about 11 seconds to start on a busy machine, and a layer's
  tests timed out before they began.

## [0.13.0] - 2026-11-30

The biggest release since 0.9. In short, you get:

- **More ways to sign in**: Google, Apple, Microsoft, Facebook, GitHub, GitLab, LinkedIn, X and any OpenID Connect provider; a code by email;
  passkeys; two-factor with an authenticator app and recovery codes; and the same providers on your clients' portal, with client self-signup.
- **Your own domain** for each workspace (Settings, Domains), with a certificate issued for you.
- **A public site you build on the page**: several pages, sections made of columns and elements, drag and drop, a theme with seven typefaces,
  an appearance for every block, a contact form with its inbox, a history of publications and ready-made sections.
- **A dashboard you arrange**: a layout per person and per role, views (figure, line, area, bars, donut, list), a period, a custom chart built from
  any dataset, and four new widgets.
- **Modules with your fields**: `kit:make-module` takes your fields (sixteen types, files and relations included), CSV export and import and a
  limit per plan; `kit:make-field` adds fields later; `kit:remove-module` takes a module out.
- **Your coding agent knows the kit**: an MCP server (`kit:mcp`) with the docs, the rules and tools to build and check.
- **Guided tours** of the main pages, a logo for dark backgrounds, and a search palette that takes commands.
- **The Mood Kit AI add-on goes on sale**: `php artisan kit:add-on ai` installs it with its Polar license key (the add-on needs this version or later).

### Updating from 0.12.2

Merge the tag, then, in this order (details of each feature are in **Upgrading** below):

1. `composer install` in `backend/` and `pnpm install` at the root (new packages: Socialite, `web-auth/webauthn-lib`, `pragmarx/google2fa`,
   `bacon/bacon-qr-code`, `laravel/mcp` in development, six `@fontsource-variable/*` fonts, `@simplewebauthn/browser`).
2. `php artisan migrate`, `php artisan rbac:sync`, `php artisan plans:sync` and `php artisan notifications:sync`.
3. Restart the app, the queue worker and Reverb (`docker compose up -d --build` on a server; then `docker compose restart caddy`, because the
   Caddyfile changed). The scheduler gains `domains:check` and `public-page:prune-messages`.
4. Check your `.env` against `.env.example` (and `deploy/.env` against `deploy/.env.example`). New variables, all optional unless said:
   `PLATFORM_ADMIN_TWO_FACTOR` (true: every super admin sets up two-factor at their next sign-in; a public demo sets it to `false`),
   `AUTH_PASSKEYS_RP_ID`, the provider keys `AUTH_<PROVIDER>_*` (Google, Apple, Microsoft, Facebook, GitHub, GitLab, LinkedIn, X, OIDC;
   `AUTH_GITLAB_HOST`, `AUTH_OIDC_ISSUER` and `AUTH_OIDC_NAME`), `PUBLIC_PAGE_FORMS_REQUIRE_CAPTCHA` (set Turnstile in production),
   `DOMAINS_SERVER_IP`, `DOMAINS_SERVER_IPV6`, `DOMAINS_CNAME_TARGET`, `DOMAINS_TXT_PREFIX`, `DOMAINS_DNS_AUTHORITATIVE`,
   `DOMAINS_INTERNAL_HOSTS`, `NUXT_PUBLIC_TOURS_AUTO_START`, `NUXT_BRAND_SHELL_TTL_MS` and `REVERB_ALLOWED_ORIGINS` (when unset it now accepts your
   root domain and its workspaces instead of any origin).
5. If you added a third language: `php artisan i18n:check` lists the new messages to translate.

Nothing you published stops working: with the new sign-in methods, domains and flags off, screens and answers are what they were.

### Added

- **The kit's MCP server** for your coding agent (Claude Code, Cursor, VS Code Copilot, Codex, Windsurf): `php artisan kit:mcp:install`
  connects it, and the agent gets `search_docs`, `rules_for`, `list_packages`, `describe_package` and `describe_module`, and every doc page
  as a resource. It runs on your machine only (`kit:mcp`, stdio), reads no `.env` and no database, and is not installed in production
  (`mood-kit/mcp` and `laravel/mcp` are in `require-dev`). Packages add tools and docs with the `McpContributor` contract or
  `extra.mood-kit.mcp` in their `composer.json`. `scripts/setup.sh` offers it at the end (`--no-agent` skips it). See
  [Connect your coding agent](docs/guides/connect-your-coding-agent.md).
- **The MCP server builds and verifies**: the generators as tools (`make_module` from a JSON spec, `make_field`, `make_block`,
  `add_locale`), `remove_module`, `migrate` and `make_field` in two steps (a plan with a key, then an apply that is refused if anything
  changed), `run_checks` and `run_tests` that answer structured failures (file, line, message, rule; at most 50 per tool) instead of
  logs, the commands a package declares in its `composer.json` as tools, and four prompts (`build-a-module`, `add-a-field`,
  `add-a-public-page-block`, `fix-the-checks`). `migrate` only runs on a local database (its host, read and write hosts and `DB_URL` are all checked, and the child that migrates must resolve the same one). A test run that matched nothing is not ok, a timeout stops the whole process tree, and a plan takes its dry run and its fingerprint under one lock. See [mcp](docs/packages/mcp.md).
- **The MCP server, last fixes.** `remove_module` asks a fresh process who points at a module (one made after the server started is seen);
  `rules_for` summaries are whole sentences with the label after a separator; plans work on any database (only `migrate` insists on a local
  one); an answer always fits 24 KB (lists trimmed with `truncated`, a diff loses whole files); `run_checks` with `module` says its `scope`
  and never lints the whole kit for it; generator messages are kept whole up to 2 KB; a failed child forwards no `.env` value.
- **The MCP server's walkthrough, fixed.** What an agent did in one long session (make a module, migrate it, remove it) found: the
  migrate plan and `describe_module` read what the server booted with, so a module made or removed in the session was not seen; they are
  read by a fresh child (`kit:mcp:fresh`) now, and the migrate plan's SQL shows the `DROP TABLE` of a removal. Answers are capped
  (a `make_field` plan lists its files with their lines and 6 KB of diffs, a long list of paths is summed up by folder, every answer is
  cut at 24 KB), a refusal says what to do next, `run_checks` runs pint in parallel with its cache (57 s to 11 s the first time, 1 s
  after) and takes a `module` to look at its folders only, `search_docs` ranks the guide of a task first, and `make_module` lists the
  valid icons. A module with a relation no longer fails its own lint, and its page tests no longer expect an Undo button.
- **A module describes itself to the MCP server.** `kit:make-module` writes `<Plural>Mcp.php` (Projects has one) and a guarded tag in the
  provider, so `describe_module` answers the module's fields with their labels, types and enum values (`source: declared`).
  `kit:make-field` adds a line for each new field, and `kit:make-field <Module> --describe` gives it to a module made before, with no
  field and no migration. A contributor that throws, answers badly, is not an `McpContributor` or cannot be built no longer stops
  `kit:mcp`: it is left out, said on stderr and listed under `list_packages.errors`. A class PHP cannot compile (a wrong signature, a
  missing method) still stops the server, with the error on stderr and never on stdout.

- Guided tours for the sign-in screens: **My profile, Security** (password, connected accounts, two-factor, passkeys) and the admin's **Sign-in**
  (the ways to sign in, a way whose keys are missing, saving). A step about a part that is not on the page (a way switched off) is left out. The
  settings' tour now points at the tabs and has steps for **Security** and **Client portal** (it starts again for everyone: its `version` is 2).
  Core gains `anchorOnPage()`, `showSettingsSection()` and `restoreSettingsSection()` for steps like these.

- Review fixes of the portal's providers and signup. Strings that are no signup ticket no longer use up the workspace's hourly signups; a
  provider the platform stopped offering no longer blocks saving **Settings, Client portal** (it stays inert and the page drops it on the next
  save); a signup that lands on a client who now exists mails them about the provider account it links; the codes of people signing up have a
  budget of their own (`clients.portal.signup_mails_per_workspace_per_day`, 200) so clients can still sign in; the sign-in says "we email you a
  code to sign in, or to create your account" while signup is on; the providers and the signup show in Settings only while the portal is open; the
  signup's phone starts in the workspace's country (`POST /portal/signup/ticket` answers its `timezone`), then the browser language's; and a
  signed-in client who opens an old handoff link keeps their session.

- Providers on the client portal, and client self-signup. A workspace chooses, in **Settings, Client portal**, which of the platform's providers its
  clients see (**Continue with Google** above the email; the code to their email stays), and may let people who are not clients yet create their own
  account there (off by default), by the portal's code or by a provider, with the phone, birthday or address it asks for and their choice about news
  and offers. A provider account is kept per workspace (`client_identities`) and linked to a client on its own only when the provider vouches for the
  email (never a relay); the client is mailed, sees and disconnects their connected accounts in the portal, and the team sees which providers a client
  uses. A provider's return hands a one-time code to the browser, never a token in an address. The owners and managers are told of every account made
  in the portal, and the owners (once a day) when the plan's clients are full. New routes: `POST /portal/handoff`, `POST /portal/signup/ticket`,
  `POST /portal/signup`, `GET /portal/me/identities` and `DELETE /portal/me/identities/{identity}`; `GET /portal` gains `providers` and `selfSignup` when
  chosen, `POST /portal/session` may answer `{signup}`, and a client's `portal` gains `providers`; errors `clients.portal_handoff_invalid`,
  `clients.portal_signup_ticket_invalid`, `clients.portal_signup_unavailable` and `clients.portal_identity_not_found`; the settings keys `providers`,
  `selfSignup` and `signupFields` of `client_portal`, and `SettingKey::$list` for a key that holds a list; audit entries `clients.client.portal_signed_up`,
  `portal_identity_linked` and `portal_identity_unlinked`; the notifications `clients.portal_signed_up` and `clients.portal_signup_refused`; config
  `clients.portal.handoff_seconds`, `handoffs_per_ip_per_minute`, `signup_ticket_minutes` and `signups_per_*`. With no provider chosen and signup off the
  portal is what it was. See [Clients](docs/packages/clients.md#signing-in-with-a-provider) and [Set up sign-in](docs/guides/set-up-sign-in.md#your-clients-portal).

- Passkeys. A person signs in with a passkey (fingerprint, face or screen lock), with no email and no password, from a button on the sign-in
  screen or from the browser's own suggestions in the email field; a passkey proves both factors by itself, and also passes the second step after a
  password, a code or a provider, in a workspace and on the admin host (never as an admin's first step). The platform switches the method
  `passkey` on in `/platform/sign-in` (off by default, no keys). **My profile, Security** gains a Passkeys section to add (a person with two-factor proves a code or a
  passkey; anyone else gives the current password, or a fresh session when they have none), rename and remove them (never the last way in, nor the
  last second factor a workspace requires); the person is emailed when one is added. The first passkey of someone with no authenticator also makes
  their ten recovery codes, shown once; the Two-factor card shows the authenticator, the passkeys and the recovery codes apart, and new codes or
  turning the app off take a passkey too. A super admin's or the console's removal of two-factor takes the passkeys as well, and the shared accounts
  of a public demo can add none. New route `POST /me/passkeys/proof`; `GET /me/security`'s `twoFactor` is `{enrolled, app, passkeys, required,
  recoveryCodesLeft}`; error `auth.authenticator_not_on`. A passkey belongs to the platform's root domain (`AUTH_PASSKEYS_RP_ID` overrides it), so on a workspace's custom domain
  the button hands the person to the workspace's subdomain page `/auth/passkey` and back signed in. New routes: `POST /auth/passkeys[/options]`,
  `POST /auth/two-factor/passkey[/options]`, `POST /me/passkeys[/options]`, `PATCH|DELETE /me/passkeys/{passkey}` and
  `POST /platform/auth/two-factor/passkey[/options]`; `GET /me/security` gains `passkeys` while they are offered; errors `auth.passkey_invalid`,
  `auth.not_member`, `auth.reauth_required`, `auth.passkey_not_found` and `auth.passkey_name_taken`; audit entries `auth.passkey.added|renamed|removed|used`;
  config `auth-kit.passkeys.*` and `AUTH_PASSKEYS_RP_ID`; the table `user_passkeys`; the contract `VerifiesPasskeys`; the dependencies
  `web-auth/webauthn-lib` ^5.3.17 and `@simplewebauthn/browser` ^14.0.0. With the method off, nothing of it is on any screen and the sign-in and
  signup answers and screens are what they were. See [Auth](docs/packages/auth.md#passkeys) and [Set up sign-in](docs/guides/set-up-sign-in.md#passkeys).
- Two-factor with an authenticator app and recovery codes. A person turns it on in **My profile, Security** (scan a QR, type the first code, keep ten
  single-use recovery codes shown once) and every sign-in, whatever the first factor (a password, a code by email, a provider), then asks for a code
  of the app before any session exists: a challenge of five minutes and five tries, each code working once, and a lockout per person after ten wrong
  ones. A workspace chooses who must use it in the new **Settings, Security** (nobody, administrators or everyone); people it covers who have none
  are walked through the setup at their next sign-in, and a session they already had can do nothing but set it up. Every super admin uses it on the
  admin host, and a super admin removes a member's two-factor from the Members tab with a reason (audited, the person is emailed and their sessions
  end); a super admin's own is reset on the server with `php artisan auth:reset-two-factor <email>`. A switch of workspace carries the second factor.
  New routes: `POST /auth/two-factor`, `/auth/two-factor/recovery`, `/auth/two-factor/setup` and `/auth/two-factor/setup/confirm`,
  `POST /me/two-factor`, `/me/two-factor/confirm`, `/me/two-factor/recovery-codes` and `/me/two-factor/disable`, `GET|PATCH /settings/security`,
  `POST /platform/auth/two-factor[...]`, `POST /platform/me/two-factor/recovery-codes` and
  `POST /platform/workspaces/{workspace}/members/{user}/two-factor/remove`; `GET /me` gains `twoFactor`, `GET /me/security` gains `twoFactor` and
  the admin's members gain `twoFactor`; errors `auth.two_factor_*` and `platform.two_factor_*`; audit entries `auth.two_factor.enabled|disabled|removed|
  recovery_used|recovery_regenerated` and `platform.two_factor.removed`, and `auth.user.signed_in` says the second factor in its `after`; config
  `auth-kit.two_factor.*`, `settings.security.administrator_permissions` and `PLATFORM_ADMIN_TWO_FACTOR`; the tables `user_two_factor` and
  `user_recovery_codes` and the token's `second_factor_at`; the contracts `SecondFactorProvider` (tag `auth.second_factors`), `TwoFactorRequirement`,
  `TwoFactorOrigin` (tag `auth.two_factor_origins`), `TwoFactorChallenger` and `ManagesTwoFactor`; the frontend hook `kit:two-factor:factors` and core's
  `TwoFactorCodeForm`, `TwoFactorSetupForm` and `RecoveryCodesList`; `/auth/two-factor-setup`. With nobody required and nobody enrolled, the sign-in
  and signup answers and screens are what they were. The shared accounts of a public demo never get a second factor, and a super admin is asked
  for one only while `platform.admins_need_two_factor` is on (new contract `AdminTwoFactorRequirement`). See [Auth](docs/packages/auth.md#two-factor) and [Set up sign-in](docs/guides/set-up-sign-in.md#two-factor).
- Sign-in methods and the code by email. Signing in is now a registry of methods that the platform switches on and off in a new
  **Sign-in** page of the admin (`/platform/sign-in`); an add-on registers its own with a `SignInMethodProvider`, a route behind
  `sign-in-method:<key>` and a component on the new hook `kit:sign-in:methods`, and a second step can stand between a first factor and
  the session (`SignInStep`, `kit:sign-in:steps`). The first new method is a 6-digit **code by email**, off by default, with a button in
  the same email that signs in on the browser that asked; only an active member of the workspace gets one, never a super admin, and the
  answer is the same whoever asks. The password stays always on, and with every new method off the sign-in and signup answers and
  screens are what they were. **My profile, Security** (`/dashboard/me/security`) is a page of its own, open to other sections
  (`kit:security:sections`). New routes: `POST /auth/code`, `/auth/code/verify` and `/auth/code/link`, `GET /me/security`,
  `GET|PUT /platform/sign-in`; errors `auth.method_off`, `auth.code_invalid`, `auth.code_link_invalid`, `auth.last_sign_in_way` and
  `platform.sign_in_unknown|unavailable|not_switchable`; audit entries `auth.user.signed_in` and `platform.sign_in.updated`; config
  `auth-kit.sign_in.switches` and `auth-kit.sign_in_code.*`; the table `auth_sign_in_codes`. `GET /tenant` gains `signIn` only while a
  method besides the password is offered. The portal's code machinery moved to Support (`Codes\EmailCodes`, `Codes\CodeRound`,
  `Limits\LimitBuckets`) and works as before. See [Auth](docs/packages/auth.md#sign-in-methods) and
  [Set up sign-in](docs/guides/set-up-sign-in.md).
- Sign in, sign up and accept an invitation with a provider. Google, Apple, Microsoft, Facebook, GitHub, GitLab, LinkedIn, X, any OpenID
  Connect provider and any Socialite community provider (a config entry) are sign-in methods `provider:<slug>`, offered once their keys are in
  `.env` and the admin switches them on in **Sign-in**; with none switched on every screen and answer is what it was. Every provider returns to
  one platform address, `<APP_URL>/auth/callback/<slug>`, which finds the person and sends the browser to the workspace through the existing
  handoff; state and PKCE are kept on the server, an id token's signature, issuer, audience and nonce are checked, and the return host must be
  the workspace's own, and the round trip is bound to the browser that started it (a device key kept in the tab's sessionStorage, asked for again
  by the handoff and the link page), so an address sent to someone else's browser opens nothing. An email the provider vouches for links to the account on its own (the person is emailed at once); otherwise the
  password is typed once (`/auth/link`); a relay address never links on its own; an active membership is still required and a super admin signs in
  with the password. In **My profile, Security** a person connects and disconnects accounts (never the last way in) and, if they only had a
  provider, creates a password. "Create my business with a provider" on the signup follows the access mode (new platform option `provider_signup`),
  and "Accept with a provider" on an invitation needs the invitation's own email. New routes: `POST /auth/providers/{provider}`,
  `/auth/providers/{provider}/signup`, `/auth/providers/link` and `/auth/providers/link/show`, `GET|POST /auth/callback/{provider}`, `POST /me/identities/{provider}`,
  `DELETE /me/identities/{identity}`, `POST /auth/signup/provider/ticket` and `/auth/signup/provider`; `GET /me/security` gains
  `connectedAccounts` and `GET /platform/public` gains `signIn`; errors `auth.provider_*`, `auth.identity_not_found`, `signup.provider_*`,
  `team.provider_email_mismatch`; audit entries `auth.identity.linked|unlinked` and `auth.user.password_created`; the tables
  `user_identities` and the signups' `provider_identity`; the contracts `ProviderIntentHandler` (tag `auth.provider_intents`),
  `LinksProviderIdentities`, `ProviderIdentity` and `ProviderReturn`; variables `AUTH_<PROVIDER>_*`; the frontend's `KitProviderButtons`,
  `KitProviderIcon`, `/auth/link` and `/auth/provider-error`. See [Auth](docs/packages/auth.md#providers) and
  [Set up sign-in](docs/guides/set-up-sign-in.md).
- A logo for dark backgrounds. A logo with dark parts disappears on a dark page, so a workspace (Settings, Identity: **Logo for dark
  backgrounds**) and the platform (the admin's Settings) may each upload a second, optional logo; the top bars, the published page and
  the admin draw it wherever the page is dark, and the sign-in screens and the landing, which are light by design, keep the logo. It is
  checked, stored, limited and removed like the logo. New: `POST|DELETE /settings/identity/logo` take `variant=dark` (`logoDarkUrl` in
  their answers, in `meta` of the identity group, in `/me` and `GET /tenant`'s `brand`), `POST|DELETE /platform/settings/logo-dark`
  (`logoDarkUrl` in `GET /platform/settings` and `GET /platform/public`), `PlatformBrand::logoDarkUrl()`, the audit entries
  `settings.logo_dark.*` and `platform.logo_dark.*`, and the frontend's `ThemedLogo`. See [Settings](docs/packages/settings.md#the-workspace-logo)
  and [Brand the platform](docs/guides/brand-the-platform.md).
- Custom domains. A workspace connects its own domain (`salon.com`, `reservas.salon.com`) from Settings, Domains: it is told the records
  to set, with the steps of its registrar (GoDaddy, Namecheap, Cloudflare, Google and Hostinger, and a generic guide; add your own in
  `backend/resources/domain-providers/`), checks it, makes one the main domain and the others aliases that redirect to it, and can email
  the instructions to whoever manages the DNS. A domain that works serves the workspace's page and panel; its subdomain hands over to it,
  and the links the kit makes (invitations, notifications, Stripe returns) use it, except those that carry a credential (a password reset,
  an invitation, a preference link), which stay on the platform's subdomain. Certificates are issued by Caddy on demand, only for a host
  the backend says is active. A name nobody holds is released to whoever asks next, so it cannot be squatted. The plan's feature and quota
  `custom_domains` (Business has three), the platform's flag `domains.enabled` (off by default), the permissions `domains.view` and
  `domains.manage`, three notices (the domain works, stopped working, was paused by the plan) and an admin side: `/platform/domains`, a
  card on each workspace's page and one on the overview. New routes: `GET|POST /domains`, `POST /domains/{id}/verify|primary|instructions`,
  `DELETE /domains/{id}`, `GET /domains/lookup`, `GET /platform/domains` and `/platform/workspaces/{workspace}/domains`, and Caddy's own
  `GET /internal/domains/allowed` (outside `/api`, answered only at the container's name and blocked by the Caddyfile from outside);
  `GET /tenant` gains `primaryUrl`. New command `domains:check` (scheduled every five minutes). New variables: `DOMAINS_SERVER_IP`,
  `DOMAINS_SERVER_IPV6`, `DOMAINS_CNAME_TARGET`, `DOMAINS_TXT_PREFIX` and `DOMAINS_INTERNAL_HOSTS`. New hook
  `kit:platform:overview-sections`. See [Custom domains](docs/configuration/custom-domains.md).
- The search palette takes commands: the new hook `kit:search:commands` (`useSearchCommands.ts`; a layer pushes `{ id, label, icon,
  keywords?, order?, when?, run }`) lists them under "Actions" once two characters match their label or keywords, in the workspace's
  palette and the admin's, and runs one after the palette closes. Core registers "Tour of this page" (`recorrido`, `tour`, `help`,
  `ayuda`), offered only on a page with a tour.
- Guided tours: a page gets a skippable tour of three to six cards by registering `defineTour()` on the new hook `kit:tours`
  (types `TourDefinition`, `TourStep`, `TourContext`; `useTour()` with `available`, `current`, `start(id)` and `resetSeen()`). Core's
  `KitTour`, mounted by the dashboard's and the admin's layouts, starts a page's tour by itself once per version, shades the page around
  `data-tour` anchors (the shared `page.header`, `page.actions`, `page.toolbar`, `page.action-bar`, `nav.search`, `nav.notifications`,
  `nav.profile`) and draws mood-ui's `PopoverPanel`. The kit's tours: the home, Clients, the public page's editor and inbox, Team,
  Settings, and the admin's overview, workspaces, plans and flags. "Tour of this page" in the profile menu and the admin's menu, "Show
  the tours again" on My profile and in the admin's menu. What a person saw is `tours.seen`: a new key of `/me/preferences/{key}`, and
  for a super admin `GET|PUT /platform/me/preferences/{key}` (table `platform_admin_preferences`, limiter `platform-preferences`).
  `NUXT_PUBLIC_TOURS_AUTO_START=false` keeps tours for replay only. `kit:make-module --tour` (`"tour": true` in a spec) writes a
  module's list tour; without it the output is unchanged. See `docs/guides/add-a-tour.md`.
- A layer or add-on adds steps to a guided tour it does not own: the new hook `kit:tour:steps` (`defineTourSteps({ tour, after?, steps })`,
  type `TourStepsContribution`) puts them after the step with that id, or at the end. They follow the same rules as the tour's own steps
  (`when`, permissions, a missing target skips them), never change the tour's version (so no one who saw it sees it again by itself: they
  show on replay and on a first view) and are ignored, with a warning in development, for a tour no layer registers. Nothing changes for
  the kit's tours or for `kit:make-module`. See `docs/guides/add-a-tour.md`, "Add a step to another tour".
- Platform actions, what a super admin may do through an assistant: a `PlatformActionProvider` tagged `data.platform_actions`, a
  `PlatformOperation` (key, label, description, permission of the platform, fields, handler), the `PerformsPlatformAction` handler
  (`preview()` only reads, `perform()` calls the package's Action) and `PlatformOperationRegistry`, which refuses a key or field with a
  word of the never list (delete, charge, refund, stripe, close, suspend, impersonate, admin, secret, token, password and the like)
  and a `secret()` field. The kit declares; only an add-on runs them. See `docs/guides/add-a-platform-action.md`.
- Permissions of the platform: `platform_admin_permissions`, held by super admins one by one and written only by the schema owner
  through `platform:grant-permission`, `platform:revoke-permission` and `platform:permissions`; read through
  `Platform\Contracts\ChecksPlatformPermissions`. Four are declared (`platform.plans.grant`, `platform.flags.force`,
  `platform.invitations.send`, `public_page.holds.manage`), all `platformOnly`.
- Four platform actions declared: `platform.plan_grant`, `platform.flag_set`, `platform.invitation_resend` (Platform) and
  `public_page.page_hold` (PublicPage), each over the Action the panel already calls.
- `Operation` takes an optional `descriptionKey` (last parameter, default null), a line on what the action changes; an action with none
  is described by its label. Modules made with `kit:make-module` are unchanged.
- `KIT_ROUTES.settings`, and a section of the settings page opens from `?section=<slug>`.
- `data:verify` also builds the registry of platform actions.
- `Plans\Contracts\DescribesSubscription`: the workspace's plan and usage, with the features the plan lacks and nothing of billing;
  `GET /me/subscription` is built from it and answers the same as before.
- Platform and PublicPage now require `mood-kit/data`.

- A contact form for the public page: a block (one per page) with the fields the owner chooses, up to three questions of their own,
  consent with a privacy link and the thanks, and an inbox at `/dashboard/public-page/inbox` with tabs, search, read, archive, delete and
  turn into a client. New permissions `public_page.messages.view` and `.manage`, the notification `public_page.message_received` (no word of
  the message), spam defenses (hidden field, minimum time, limits by address and workspace, Turnstile), retention
  (`public-page:prune-messages`), Rbac's `ListsPermissionHolders` and Clients' `CreatesClients` and `KnowsClients`. **Upgrading**: `composer install`,
  `php artisan migrate`, `rbac:sync`, `notifications:sync`; set `PUBLIC_PAGE_FORMS_REQUIRE_CAPTCHA` with Turnstile in production.
- Arranging the public page on the page itself: drag elements, sections and columns with a line that shows where they land and a clear
  refusal where they cannot go; stretch columns by their divider (or, on a tablet and a phone, by each column's edge); hide and show
  columns per device from the page; set an image's width, proportion, fit and focal point on it; align, space and size from the
  toolbar; a focal point picker in the panel. Keyboard (Alt and Alt+Shift arrows, focusable dividers) and touch (the toolbar's handle)
  ways for all of it, and the admin's template editor gets the same. **Upgrading**: nothing to run.
- The dashboard's home gains four widgets: Recent activity (the newest audit entries a person may open, with a link; every module of
  `kit:make-module` appears by itself), Quick actions (the top bar's Create actions, all or a list of the person's own, in their
  order), the branches on a map (with how many clients each has when the person may see clients) and Pending (unread notifications,
  open invitations, onboarding steps left). New contracts: `showsUnset` (last parameter of `DashboardWidget`), `RecentAuditEntries`
  (Audit), `ActivityKind` and `ActivityProvider` (Dashboard), `PendingSource` and `PendingItem` (Support), `BranchTally` (Branches).
  The frontend's `collectTopbarActions({ everyone })` lists every action for a role's dashboard. `kit:make-module` prints a note, apart from its
  numbered steps, about what a module gets on the dashboard.
- Polish of editing on the page. The preview's toolbar and chip stay a size to press over the shrunk frame, the page ignores an answer
  of the editor older than its last selection (a held arrow key), typing in the panel is one step of the history, spellcheck
  replacements are allowed, a literal asterisk, bracket or leading dash typed on the page stays literal (a backslash escapes them, in
  the page's parser and in `SafeMarkdown`), refusals also show a toast, and a removed section selects its neighbour. The kit's blocks
  with a title (`text`, `gallery`, `branches`, `contact`, `faq`) take an optional `align` (`start`/`center`), and an image field shows its
  picture like the logo, with a trash button and a Replace area. The gap between a section's columns no longer breaks a phone.
- A title of its own for any widget of the dashboard, not only the custom chart: the Set up panel has a Title field (up to 60
  characters; empty keeps the widget's name), kept in the item's settings. A layout saved before has none and shows the widget's name.
- `DashboardWidget` takes a `flag`. A widget of a module whose platform flag is off (`<package>.enabled`, or the one named) is no
  longer offered in the catalog, saved or drawn: the Projects card stays off the dashboard while `projects.enabled` is off.
- The landing: the header shows Features, Day to day (the list of everything else the account does), Pricing and FAQ, and the same
  in the phone's menu and the footer. The client portal has its own card among the features, drawn with mood-ui. The pricing and the
  FAQ sections are back in the default `marketing.sections`; pricing draws nothing while no plan is for sale. The yearly/monthly choice
  is mood-ui's Tabs, no longer a Segmented. New FAQ question about the client portal.
- The demo workspace opens with more to show: the client portal open, with a client who has everything the portal shows
  (`lucia.ramos@example.com`), a third tag (Referido), the owner's dashboard arranged (counts, new clients by week, clients by branch,
  the plan's use) and a public site of five pages (Services, About us, Prices, Contact) filled with the kit's ready-made sections.

- The custom chart on the dashboard ("Built by you"): build a figure, a line, an area, bars, a donut or a list from any dataset you may
  read, with a metric, a grouping by days, weeks, months, a choice, a yes or no or a linked record, days of its own and field filters (a
  choice, yes or no, branch, number range, date range). Every module made with `kit:make-module` is there with no code. New route
  `GET /dashboard/datasets`; the catalog says `configurable`. Up to 8 per layout; each chart reads for at most 1.5 s and the home for 4 s.
- Editing on the page. The owner clicks an element, a column or a section of the preview to select it, with an outline, a small toolbar
  (select the parent, type, change the image, duplicate, delete, settings) and breadcrumbs in the panel; Esc climbs a level. A double
  click types a title or a text where it is, in each language (plain text for titles, bold and italics for texts, paste always as plain
  text), and a click on "Change image" replaces a picture. The preview also draws a tablet (834 px). Undo and redo (100 steps, a burst
  of typing is one) by two buttons and by the keys, and copy, cut, paste and duplicate of elements and sections, all from the keyboard
  too. The super admin's template editor has the same canvas. Blocks of your own may mark their texts with `PublicPageEditable`.
- Several pages in a workspace's public site. Besides the home page the owner adds pages (Services, About), each with an address of its
  own (`/servicios`), a name by language, its own SEO, a "show in the menu" switch, a "hidden" switch and an order. The header shows the
  menu, on a phone too, and an old address answers 301 to the new one. New routes: `GET /public-page/pages` and
  `GET /public-page/pages/{slug}`. The editor has a toolbar to pick the page, a drawer to manage pages and a dialog to add one.
- The history of publications: every publish keeps a version (the last 30), the owner looks at one in the preview and restores it as
  the draft. New routes: `GET /public-page/versions`, `GET /public-page/versions/{number}` and `POST /public-page/versions/{number}/restore`.
- The `robots.txt` and the `sitemap.xml` of a workspace name its published pages, and the demo publishes two pages.
- Sections for the public page: a block of the page can be built from pieces on a 12-column grid, with a width, a place and a "hide"
  switch for each device (computer, tablet, phone), one to four columns, and nine elements (title, text, image, button, list with icons,
  video, divider, number and space), each with alignment and spacing from the kit's scale and, for an image, its width, proportion, fit and
  focal point. Buttons and images lead to a page of the site, a web address, a call, an email or a WhatsApp chat. A video keeps only its
  provider and its id, loads nothing until it is played and then comes from the privacy-enhanced player of YouTube or Vimeo. No HTML, no
  style and no script: the server checks every piece, and only the kit's components draw it. A page that has sections allows those two
  players to be framed, on a workspace's host only. The editor builds a section with a form (a tree of columns and elements with add, move up
  and down, move to another column, duplicate and remove, announced to a screen reader), and the data model carries what a later drag and resize
  editor needs. Blocks you made with `kit:make-block` and the pages you published keep working unchanged.
- Seven ready-made sections of the kit, in Spanish and English: hero, services, pricing, testimonials, hours, call to action and numbers. "Add a
  block" has three tabs now: Blocks, Ready-made and Yours. Inserting copies the section with new ids.
- A library of up to 50 sections a business saves from its own page ("Save to my blocks", and "My blocks" in the toolbar to rename or delete),
  with its limit in `public_page.library_max`.
- The admin's ready-made blocks: the super admin builds sections with the same editor, with images of the platform and a preview on a
  computer, a tablet and a phone, and publishes them for every workspace, gated by a plan feature like the blocks (a new tab of
  `/platform/public-page`; limit `public_page.templates_max`). A business that uses one gets its images copied into its own folder.
- New routes: `GET /public-page/templates`, `POST /public-page/templates/{key}/use`, `GET` and `POST /public-page/library`, `PATCH` and
  `DELETE /public-page/library/{id}`, `GET` and `POST /platform/public-page/templates`, `GET`, `PATCH` and `DELETE /platform/public-page/templates/{id}`
  and `POST /platform/public-page/media`. Six audit actions: `public_page.library.saved`, `.renamed` and `.deleted`, and `public_page.template.created`,
  `.updated` and `.deleted`.
- `Contracts\NamesMedia` (the images of a block that its fields do not name), `Contracts\RulesByData` (rules built from a block's data) and
  `Contracts\ComposedTemplate` (a ready-made section in code, tagged `public-page.templates`, which a module can use for its own). See
  [PublicPage](docs/packages/public-page.md#sections) and [Add a block to the public page](docs/guides/add-a-public-page-block.md).
- A Nitro hook in core, `kit:csp:frames`: a layer pushes the `https://` origins a page may frame, and core adds them to its policy's `frame-src`
  (never on the admin's host). The public-page layer uses it for the two video players. See [Frontend](docs/frontend.md).

- Dashboard: widgets come in views (figure, line, area, bars, donut, list), picked from a widget's menu; no gauges and no stacked bars.
  The team and the clients start as lines. See [Dashboard](docs/packages/dashboard.md#views-and-the-period).
- Dashboard: a widget's lines, areas, bars, donuts and lists keep its icon, its link and its own line, and say what they count
  ("Joined in the last 30 days", "2 invitations waiting"). A layer's `kit:dashboard:widgets` entry may add `icon`, `to`, `linkTooltip`,
  `note(data)` and `caption(data)`, all optional: an entry without them works as before. Counts are drawn in straight segments, and
  a range of its own cannot end after today.
- Dashboard: a period in the toolbar (7, 30 or 90 days, 12 months), kept per person, compared with the period before as a trend.
- Dashboard: a widget may count days of its own (a period or two days), set in a side panel with a live preview and shown as a chip.
- Dashboard: `DashboardWidget` gains `views`, `view`, `rangeable` and `filters` (last, with defaults), and there are `WidgetDataInRange`,
  `WidgetRange`, `WidgetSeries`, `WidgetCategories`, `WidgetFilter` and `WidgetFilters` in `Dashboard\Contracts`. A new route,
  `POST /dashboard/widgets/preview`, works out an unsaved item (limiter `dashboard-preview`, `dashboard.previews_per_minute`).
  How to write one: [Add a dashboard widget](docs/guides/add-a-dashboard-widget.md#views-and-the-period).
- Support: `Database\BucketCounts` (rows per UTC day, week or month). Settings: `Contracts\ReadsUserPreferences` and the key
  `dashboard.period`. Auth: `Contracts\CountsMemberJoins`.
- The dashboard's home is a layout people arrange. **Customize** turns the grid (four columns, two on a tablet, one on a phone)
  into an editor in place: drag a widget or move it with the arrow keys, pick its width (1 to 4 columns) and height (1 or 2
  rows) from its menu, remove it, add others from a side panel, then Save, Cancel or Restore. A person's home is their own layout,
  else their role's, else the kit's. Whoever holds the new permission `dashboard.manage_layouts` ("Arrange dashboards", owner and
  manager by their templates) arranges the layout of any role. New routes: `GET /dashboard/catalog`, `GET /dashboard/widgets/{key}`,
  `PUT|DELETE /dashboard/layouts/me` and `PUT|DELETE /dashboard/layouts/roles/{role}`. See [Dashboard](docs/packages/dashboard.md#layouts).
- `DashboardWidget` takes `widths`, `width`, `heights` and `height`, all optional, last and defaulted from `size`: every widget
  declared before keeps working as it was. The kit's widgets draw a variant by width (compact at one column, the card at two, a
  roomy one at three and four); the grid hands a component `width` and `height` only if it declares them, so a widget of yours that
  ignores them renders as before.
- `PageActionBar` has a `#start` slot for a page's own action (the home's Restore).
- `kit:make-field <Module> [fields]` adds fields to a module that `kit:make-module` made. A new `add_<fields>_to_<table>` migration (the
  first one is never edited), the fragments of each field at the `kit:fields:` anchors of the module's backend, frontend, tests, e2e and
  docs, and the words in the i18n JSON and lang files. It prints the whole diff and asks (`--yes` with no terminal), refuses a module with
  uncommitted changes (`--force`), writes all the files or none, keeps CRLF line endings and tab indentation, and prints the part of a
  field whose anchor is gone for you to paste (**Paste by hand**). Options: `--from` (`{"fields": [...], "groups": [...]}`),
  `--enum-labels`, `--list`, `--after`, `--yes`, `--force` and `--allow-untranslated-phrases`; `default=` in the grammar (and `"default"` in
  the JSON) gives the rows that exist a value. A required field **always** needs a default (an empty table here says nothing of
  production), and a unique field is added optional first. A new section becomes the last card of the form. See
  [Add fields to a module](docs/guides/add-fields-to-a-module.md).
- A module made by v0.12.x with the template's fields (no mark, no anchors) and **never edited** can take `kit:make-field`: the command
  knows it by the fingerprint `kit:remove-module` uses, lists the files it will rewrite and asks (`--force` skips the question), makes it
  again as `kit:make-module --fields` would (with its own words, icon and languages, plus the new field) and adds only the migration of
  the new field, so the table keeps its data. An edited one is refused, with the edited files listed.
- `kit:add-on ai` installs the paid Mood Kit AI add-on with its own Polar license key, updates it, and removes it (`--remove`, its data
  stays; `--purge` writes a migration that drops it and does not run it). It validates the key with Polar, downloads the newest release
  with your GitHub access, checks an ed25519 signature and a SHA-256 for every file, checks that your kit has what the add-on needs,
  keeps the old folders in `backend/storage/app/add-on-backups/`, and rolls back on a failure (rebuilding `vendor` and `node_modules`). A run
  that dies half way leaves a journal, and `--restore` undoes it; one run at a time. The key is never stored or printed. The add-on
  carries its Polar benefit and is available from v0.13.0; a kit older than that answers "not on sale yet". See
  [Install the AI add-on](docs/guides/install-the-ai-add-on.md).
- `kit:remove-module <Name>` removes a module that `kit:make-module` made with its own fields: it refuses the kit's modules and a
  module another one points at (and names it), shows what goes, asks for the module's name (`--force` with no terminal), moves its
  files to `backend/storage/app/removed-modules/`, runs `composer update`, and writes a `drop_<table>` migration in
  `backend/database/migrations` that it does **not** run. The migration drops the module's tables (the export and import runs too),
  its permissions, flag and plan quotas, and queues the deletion of its files in the bucket. See
  [Remove a module](docs/guides/remove-a-module.md).
- `kit:make-module` makes a module with **your** fields. Say them with `--fields`, with a JSON file (`--from`, the schema is
  `backend/packages/Support/resources/module-spec.schema.json`) or let a guided flow ask what is missing (it asks only that, and
  `--guided` asks everything). Twelve field types: `string`, `text`, `int`, `decimal`, `money`, `bool`, `date`, `datetime`, `enum`,
  `email`, `phone` and `url`, and four types that hold files (below). Each has its column, its form control, and its search, filter and sort. `php artisan kit:make-module --help`
  lists the types, the grammar and a complete JSON example. See [Build a module](docs/guides/build-a-module.md).
- New options of `kit:make-module`: `--fields`, `--words` (the words of one language, once per language), `--enum-labels`, `--list`,
  `--title`, `--icon`, `--from`, `--guided`, `--no-branch` and `--allow-untranslated-phrases`. A JSON spec can also mark a field
  `unique`, `sensitive`, `searchable`, `sortable` or `listable`, and split the form into sections with `groups`.
- A module is made in **every language** of `support.locales`, not only English and Spanish: the words, the field labels, the enum
  labels and the section titles are mandatory in each, and the command refuses and names the exact place when one is missing
  (`fields[2].values[0].label.fr`). The texts that are not yours come from a phrase file per language
  (`backend/packages/Support/resources/module-phrases/<locale>.php`).
- `kit:make-module --no-branch` makes a module whose records never belong to a branch.
- **File fields** in `kit:make-module`: `file(types,maxMb)` and `image(maxMb)` keep one file in a `jsonb` column, `files(types,maxMb)`
  and `images(maxMb)` keep up to 20 in a child table. The browser uploads straight to the bucket with a presigned address and the
  save of the record takes the file, after checking its extension, its real type and its size. A picture is written again and gets a
  thumbnail. A file field is **always optional**. Files are **private**: they live under `private/<workspace>/<module>/<uuid>.<ext>`
  (never under the public `tenants/`) and are read only through short-lived signed addresses that the API issues for the workspace and
  the record that holds them. A file that is replaced, removed or deleted with its record is deleted by a queued job (a record in the
  trash keeps its files). The AI dataset exposes the name, the type and the size of a file, never an address.
- The module the generator makes with fields has a line `// kit:generated {...}` in its service provider: the facts (names, words,
  title, icon, branch, sections) that a later command needs to render its stubs again. Never edit it.
- `PrivateFiles`, `UploadTickets` and `UploadedObjects` in Support (the generic upload code), and `KitFileField`, `KitFileCell` and
  `useDirectUpload` in core.
- Generated forms and details use an automatic two-column grid, with titled sections when the module has groups.
- Generated lists have search, filters and sort for each field's type, and a **column picker**: a person chooses the columns of the
  table, and the choice is saved for them in each workspace.
- `KitListToolbar` in core: the toolbar of a list, with the search and the page's primary action always in view, at most two filter
  chips, and every other filter in one "Filters" popover (one per row, a date range is a `DateRangeField`) with a count and a removable
  chip for each filter that is on. `ColumnPicker`, `useColumnPreference` and `moneyText()` come with it.
- `user_preferences` (Settings): a per-person, per-workspace store with row-level security, and `GET` and `PUT
  /me/preferences/{key}` for the keys the kit allows (today `table.<module>.columns`).
- `AGENTS.md` tells AI coding agents how to work with modules: describe the module in the JSON spec and run `kit:make-module --from`,
  never copy the template, run it with `--no-interaction`, never edit the `kit:fields` anchors of a module made with fields,
  translate every installed language, build **new** list pages with `KitListToolbar`, and run the module's tests, `data:verify` and `tenancy:verify-rls` afterwards. The guide has an "Ask your agent"
  prompt that turns a plain description into the JSON.
- A quota resource may declare `limitByTier` (`[0 => 0, 1 => 2000]`): a plan whose catalog says nothing of the resource gets the
  limit of the highest tier key at or below its own tier, so a package installed later needs no edit of `config/plans.php`. See
  [Plans](docs/packages/plans.md) and [Add a quota or a feature](docs/guides/add-a-quota-or-feature.md).
- `Dataset::screen()` (Data): a dataset may declare its module's list screen and the URL parameters that screen reads (`?status=`,
  `?search=`), so a reader can open the list narrowed to what an answer was about. Projects declares it. See
  [Data](docs/packages/data.md#a-screen-for-the-datasets).
- The hook `kit:dashboard:floating`: a layer pushes `{ id, order, component }` for something that floats over every dashboard page,
  such as a chat button. The dashboard layout draws it after the frame, outside the page's scroll. See [Frontend](docs/frontend.md).
- A package adds its own checks to `php artisan platform:verify`: a class that implements `PlatformCheck`, tagged `platform.checks`.
  A problem fails the deploy and a warning is only printed. See [Platform](docs/packages/platform.md#checks-from-other-packages).

- `kit:make-module`: `belongsTo(Module|self)` and `belongsToMany(Module)` fields, with composite foreign keys that keep every link inside the
  workspace, a searchable picker, linked cells and chips, a filter by record, an automatic panel on the target's page, and isolation,
  delete and no-loop tests. See [Build a module](docs/guides/build-a-module.md#relations).
- The `relation.targets` registry (Support) and the `RelationTarget` contract; Clients, Team and Branches declare themselves as
  targets, and a module of yours can too ([Add a relation target](docs/guides/add-a-relation-target.md)).
- The `kit:record:related` hook and `RecordRelatedPanels`, `KitRecordPicker`, `KitRecordLink` and `KitRecordChips` in core.
- `POST /search/relations/{target}` (Search) lists a target's records for a picker, and the `search.relation_options` setting (100) caps it.
- `Relation::belongsToMany` in Data: a dataset's link to many records through a table of links.
- `kit:make-module --with=export,import,limit` (also `"with"` in the JSON spec and a question in the guided flow) gives a module any of three
  extras. **Export**: the list as a CSV file (the search and filters, the columns the table shows or all of them, a job in the queue above
  1000 rows with a notification and a signed download link). **Import**: a CSV with a mapping of columns in any language, a preview with the
  error of each row, and a run in the queue with its record. **Limit**: a number of records per plan, which the admin edits like any
  quota, with the **New** actions off at the limit and a tooltip that says why. New permissions `<module>.export` and `<module>.import`. A
  module made without `--with` is unchanged. Clients streams its export in the answer, with no job; the queued export is new, and the guide
  says how the two differ ([Export, import and limit](docs/guides/build-a-module.md#export-import-and-limit)).
- Support: `Csv` (`CsvCell`, `CsvWriter`, `CsvFile`, `HeaderGuess`, `Cells`) and `Transfer` (the export and import engines, the run tables
  made by `TransferTables`, `SealedFile`, `ActingAs`, `Prune`), the engine the extras stand on. See [Support](docs/packages/support.md#transfer-the-csv-engine-behind---with).
- Notifications: the event types `transfers.export_ready` and `transfers.import_finished`, and `AnnouncesTransfers`, so a module has no
  notification words of its own. See [Notifications](docs/packages/notifications.md#the-notices-of-the-generated-modules-announcestransfers).
- Core: `useImportFlow` (Clients' import flow, made generic), `useExportFlow`, `useTransferExport` and `useFollowedRun`, and the components
  `TransferExportButton`, `ImportUpload`, `ImportMapping`, `ImportPreview`, `ImportProgress`, `ImportErrors` and `ExportStatus`.
- A module's docs page has a section for each extra it has, and `AGENTS.md` tells agents to say the extras with `"with"` in the JSON spec.
- A theme for a workspace's public site: a typeface from seven (the kit's own, Inter, DM Sans, Space Grotesk, Source Serif 4, Lora and
  Fraunces), the corners of its buttons (as on your screens, round or square), the width of its content and the space between its
  sections. The typefaces are served from the app itself (never from Google Fonts), only the chosen one is loaded and it is preloaded from
  the server's HTML. A site with no theme looks as it did. The new npm dependencies are `@fontsource-variable/inter`, `dm-sans`,
  `space-grotesk`, `source-serif-4`, `lora` and `fraunces` (SIL Open Font License 1.1, like Poppins). `GET /public-page` and
  `GET /public-page/pages/{slug}` answer `theme`, and a block with one answers `appearance`.
- An appearance for any block of a page, the kit's, sections and the ones you made with `kit:make-block` included: a background (none,
  soft, dark, the brand color, or an image with a focal point) and the space above and below it. Text and primary buttons stay readable (WCAG AA) on each
  background, whatever the brand color: a brand section picks the light or the dark text, or a darker shade of the brand when neither
  reads. Ready-made sections and saved blocks carry no appearance. See [PublicPage](docs/packages/public-page.md#theme-and-appearance).
- The editor's panel has a **Theme** tab beside Page, and every block's form ends with its **Appearance**; the preview draws both as typed.

### Changed

- `kit:make-module` writes one more file, `<Plural>Mcp.php`, and a guarded tag in the module's provider (the v0.12.2 compatibility snapshot names
  both). A module made before is still the template's, never "edited", for `kit:remove-module` and `kit:make-field`.
- **Settings** shows one tab per section instead of an accordion. The tab of a section with changes shows the unsaved dot; `?section=<slug>` opens
  a tab (and picking one updates the address without adding history); a save the API refuses shows the tab of the first section refused; on a
  phone the tabs scroll sideways. Every section stays mounted behind its tab, so what you typed in a tab you left is still there. A section that
  draws nothing (domains while the flag is off) has no tab. Nothing changes for code: `SettingsSection` keeps its props, slots and `v-model:open`
  (now "this section is the one shown"), so sections of your layers and add-ons built for 0.12 work as they are. They draw no title or card of
  their own any more (the tab names them).

- A super admin's sign-in on the admin host now asks for two-factor once the password matched, and walks one who has none through setting it up: a
  successful password sign-in answers `{step}` instead of a token (the failed one is unchanged). A public demo sets `PLATFORM_ADMIN_TWO_FACTOR=false`.
- `CreatesMembers::create()` takes a null password hash for a person who signs in with a provider, and `IssuesHandoffLinks::handle()` a `$method` for the audit
  (an implementation of either must accept them). `POST /me/password` takes no `currentPassword` from a person who has no password.
- The password card moved from My profile to My profile, Security. Every sign-in is written to the workspace's trail as
  `auth.user.signed_in`, with its method (`password`, `email_code`, `switch`, `handoff`), and a workspace switch or a finished signup
  now stamps the person's last sign-in like any other. The audit trail keeps a browser's words as the sessions do (invalid bytes
  and control characters are dropped).
- The Filters sheet of a list on a phone is titled "Filters" (it holds the order and every filter, not only the "more" ones), and every
  field in it has the same height, a form's: the order, the chips folded into it and the controls a list's `control` draws (they
  were small). The Delivery log's status filter no longer sets a size of its own.
- The user menu is short enough never to scroll: the language (and the admin's color mode) is one row, "Language · English", that opens a dialog with the choices; "Your workspaces" shows at most three rows, the current one first and checked, and "See all" opens the full list with a search. With one language the row is not drawn. New core component `KitChoiceDialog` and slot `dialogs` of `KitUserMenu`.
- Two danger actions side by side no longer look the same. On a workspace's page and its row in the admin, Suspend stays an outline danger button and Close is a text danger button, last; a suspended workspace shows Resume as the primary button. `mood-kit/kit-button` fails on two statically equal danger buttons in one parent.
- The user menu's workspace section is now "Your workspaces" (es: "Tus workspaces"): it lists all of the person's workspaces, the current one first with a check mark and not clickable, and stays hidden for someone with a single workspace. The translation key `dashboard.user_menu.switch_workspace` is now `your_workspaces`.
- One look for the same thing on every screen. The role decides a button's color (primary is solid `primary`, destructive is `danger`,
  the rest `default`; `KitButton` gives a solid button `primary` by itself), a status has one color everywhere (`STATUS_TONES`),
  badges are always subtle and small, every card head is `KitCardHeader` and every empty state `KitEmptyState`, opening a record is a
  pencil or an eye, the home is called Home, a page's title is its menu label, PageHeader and dialogs give their buttons one size, the
  cancel of a dialog is an outline button, and the user menu and the bell are the same in the workspace and in the admin (the admin
  gets the language, the workspace's menu scrolls so Sign out stays in view). A workspace's pages (sign-in, portal, errors, 404) no
  longer wear the platform's blue: its palette, or the monochrome default. A phone starts in the workspace's country, the admin top bar
  fits a phone, projects lose Undo like clients and branches, and the contact block's links share one size. New lint rules
  `mood-kit/kit-badge`, `mood-kit/kit-card-header`, `mood-kit/kit-empty-state` and a stricter `mood-kit/kit-button`; new tests
  `consistency.test.ts` and `consistency.spec.ts` (every screen at 375 px). The generated modules (`kit:make-module`) follow it; modules you
  generated earlier keep working, and you can adopt it with `STATUS_TONES`, `KitCardHeader` and `KitEmptyState` by hand.

- The public page's inbox shows in the menu, the search palette and the breadcrumb only while the page (draft or published) has a contact
  form block or the inbox holds messages. Its address still opens: with no form and no message it explains that messages arrive from a
  contact form block, with a button to the editor. New optional argument `when` of `MenuItem` (`Closure(string $tenantId): bool`, asked on
  every `GET /menu`), new `meta.form` in `GET /public-page/inbox`, new class `Inbox\InboxEntry`; the editor asks the menu again after
  saving on the way out and after publishing or discarding.
- On a phone the search opens as one full-height sheet (`SearchSheet`) with the field under the title and the results inside it, in place
  of a dialog with the results hanging outside it; the on-screen keyboard never covers a row. `SearchPalette` loses its `autofocus` prop
  and its `chosen` event (they were the phone dialog's). The desktop dropdown is unchanged.
- Phone patterns, on every surface (the workspace, the admin and the modules `kit:make-module` writes). Below `sm` the page header's actions are one floating
  button at the bottom right: `PageHeader` has new `primary` and `secondary` slots (one action runs on a tap; two or more open a speed dial with a scrim and
  labelled pills), and the page keeps room under the button; `actions` stays in the header for what must not float. The list
  toolbar is one row on a phone, the search and one icon button with the count of active filters, whose sheet holds the order, the filters and an
  "Actions" group (export, columns). The actions column of every table is a normal column, never pinned, and every row action is an icon-only outline button
  (the Roles, Domains, Invitations, Waitlist and Workspace members tables lost their words). The Projects template and the stubs follow, and their list toolbar is
  now `KitListToolbar`. If you moved a header's `#actions` of a list to `#primary`, nothing else changes; a page that keeps `#actions` behaves as before.
- On a phone the list toolbar keeps the search and one row with the Filters button and the actions; the order, the chips and the other
  filters are all inside the button's sheet (new optional prop `sortOn` of `KitListToolbar` counts a non-default order on the button).
  The pager of a list shows one line on a phone: the range, previous, "Page 1 of 3" and next. From `sm` up nothing changes.
- `Tenancy\Urls\WorkspaceUrl` builds a workspace's address with its primary host when it has an active one: build links through it, never
  by hand (`onPlatform()` for a link that carries a credential). `RlsCoverage` skips the tables listed in the new
  `Support\Database\GlobalTables`.
- The signup invitation mail is queued after the commit of any transaction it is sent from, so no mail goes for an invitation that was rolled back.
- `ValidateDocument::ONE_PER_PAGE` holds `contact_form`, and `GET /public-page` may answer a `contact_form` block.
- The `team.members` dataset's row id is now the person's user id, no longer the membership's, so a record that links to a team
  member, the recent activity and the dashboard's charts all name the same id. A chart saved before groups by the same member, only
  under the new id.
- Every control of a page's toolbar (search, selects, filter and action buttons) is one size and one look on all the lists of the
  dashboard and the admin; the toolbar decides it (`TOOLBAR_CONTEXT`), a page can no longer pick another. Row actions of every table are
  outline icon buttons.
- Withdrawing an invitation (Team, and the admin's waitlist) and undoing the last saved change of a role ask first. In the admin's
  Features tab the reason of an exception has its own Save and Cancel.
- The admin's top bar has a menu (the admin's avatar): the color mode of this browser (light, dark, system, or the platform's default,
  which forgets the choice) and Sign out. Settings > Appearance says when the admin's own mode wins over the default, and after saving
  a new default asks whether to apply it to them too.
- A member's page lists and edits their branches (New route `PUT /branches/of-member/{user}`), and says everyone works at the only
  branch when the workspace has just one.
- The setup wizard centers every step in the space beside its steps rail. "Its look" now also offers the person's color mode and
  corner style, and a live preview of a button, a field, a card and a badge with the chosen color, corners and mode. The logo field
  (workspace settings, the platform's settings) shows the logo centered with a trash icon button at its top right and a "Replace
  logo" drop area under it. Every form error ("Your plan allows 3 members", sign-in, sign-up) is now mood-ui's subtle `Banner` with
  the app's corners, the same as the load errors.
- Arranging the dashboard: a widget's options are a Select each for its width, height and view, Set up, Move before and after, and
  Remove apart as the one destructive button; a widget that moves glides to its new place (off under reduced motion); the cards of
  the Add widget panel are roomy, with an icon, what the widget shows, the widths and views it comes in, and Add; the role picker and
  Add widget sit on one line.
- Clients: the clients picked show a bar above the table (how many, Tag, Clear) instead of the table's own. Tag opens a picker with a
  search, a checkbox for each tag (on all, on some or on none of the clients) that adds or takes it away, a line that says what will
  change and the way to create a tag from what was typed. The new tag dialog no longer previews the tag. The import's review lists the
  clients it would bring or leave and the tags it would add in tables, with a summary line. `POST /clients/imports/{import}/preview`
  answers `preview.clients` (the lines that are not errors: line, name, email, phone, tags, outcome and warnings), in that answer only.
- Dashboard requires `mood-kit/data` and `mood-kit/platform`.
- Settings of a layout item take `title` and a configurable widget's own keys; a filter's value is bounded (`validation.filter_value`).
- The kit now reads rows through a dataset in one place, the custom chart, read only and with every rule of the dataset.
- The editor's preview speaks protocol version 2 (a version 1 message is still read), the six kit blocks mark their titles (and the text
  blocks their bodies) with `PublicPageEditable`, and the editor's toolbar has Undo and Redo. A selection made on the page leaves the
  focus on the page, so its keys keep working.
- The admin's catalog of public page blocks lists a seventh block, "Section" (`composed`), on by default, and has a second tab, "Ready-made
  blocks". The kit's blocks are seven now: `Blocks\KitBlocks` and the order both catalogs show.
- A workspace's pages may frame the two video players (`https://www.youtube-nocookie.com` and `https://player.vimeo.com`) in their Content
  Security Policy, once a section has a video; every other page, and the admin's host, keep `frame-src 'self'` or none.
- `BlockContext` takes an optional fourth argument, `$pagePaths` (the pages of the site a link may lead to). Nothing to change in a block of
  yours: without it a link to a page draws no link.
- `BlockRules::E164` ends the pattern with `D`, so a phone number followed by a line break is refused (before, `+526641234567\n` passed).
  A phone or WhatsApp number a page already keeps is unaffected.
- Security tightening, on purpose: `SafeLink` (and its twin in the frontend) refuses an address with a user and password in it
  (`https://a@b`) or a backslash, in the six blocks of the kit that take a link and in the links of a section and of a text. Such an address
  can pass for another host in a browser, so the kit no longer accepts it anywhere. A link you saved before that has one is not changed,
  but the editor refuses it the next time the block is saved, until the address is fixed: check yours if you wrote one by hand. External
  links send no referrer.
- The editor's toolbar has a "My blocks" button, so the captures of the editor changed (a visual difference only).
- The header of a workspace's site is one row: the logo and the name, the menu of its pages beside them as plain text links (the
  current page underlined in the primary color), and the language and "Sign in" at the end. On a phone the menu button opens a drawer
  with the pages, the language and "Sign in". The tagline moved from under the name to the footer. A site of one page still shows no
  menu. Visual only: nothing to change in a project (`WorkspaceHomeHeader` still takes `tagline`, and ignores it).
- The header and the footer of a workspace's site have the same side padding as its blocks, so header, body and footer share the
  same left edge. Visual only: nothing to change in a project.
- `PUT /public-page/draft` with `site` answers `resolved` (and `media`) only for the blocks that are new or changed, and no
  `document`. `GET /public-page/draft` and a save with `document` answer everything, as before.
- `GET /public-page/draft` (and the answers of saving, publishing, discarding and restoring) now answers `site`, the whole site, beside
  `document`, the home page as before, which stays for editors that read it. `PUT /public-page/draft` takes either one. A Branches block
  is allowed once **per page**. `public_page.max_document_bytes` is 1 MB for the whole site. The daily cleanup of images keeps the ones a
  kept version names.

- `clients.overview` and `team.members` start as lines; their figure, the card as it was, is one pick away in the widget's menu.
- `GET /dashboard`: each widget adds `view`, the layout adds `review`, and the answer adds `period`; the clients' and the team's
  `data` add `series` (and the clients' `recentPreset`). The clients' `recent` and `previous` now count whole UTC days, as `daily`
  always did, so the figure can differ by one day's clients from before. A test of yours that compares a whole `data` object sees the
  new keys.
- `projects.overview` and the modules of `kit:make-module` keep their card (the template is unchanged); they follow no period.
- The files `kit:make-module` writes for a module **with fields** changed so that every part that depends on the fields ends at an
  anchor: the audit shapes of the model and the presenter are `array<string, mixed>`, `$fillable`, the column lists and the other lists
  have one entry per line, and the words, the tests, the e2e and the docs page have anchors too. A module with no fields, and the
  template's, are byte for byte what v0.12.2 wrote.
- The generic parts of Clients' import and export moved to Support: the CSV reader, writer and cell, the encrypted file and the guard that
  names the uploader in the audit trail. Clients wraps them, keeps its API codes, areas and limits, and behaves as before; its own tests
  did not change. Its dashboard import flow is core's `useImportFlow` now.
- Deptrac has a layer `Exports` for the one class of a module that rebuilds the list's query in a job (`<Plural>Exports`, written by
  `--with=export`) and so names an Http class from the Domain. Nothing else is let through.
- A generated module's `<Singular>Relations` reads the table of its relations through a method, so a module whose relations are all of one
  kind (for example only a `belongsTo` to Clients) passes Larastan.
- With no fields given, `kit:make-module` writes exactly what it wrote in 0.12.2, except for one deliberate change of the template:
  generated modules declare their list screen for the assistant's "Open in" (`->screen(...)` in `<Plural>Data`, the list's composable
  starting from `?search=` and `?status=` and following them while the list is on screen, and one more test file). A module with no fields has the template's list and no column
  picker; a module made with fields declares the screen with `?search=` on its title.
- `kit:make-module` writes every generated stub from one `ModuleSpec`. The parts of a stub that depend on the fields are `%%slot:...%%`
  regions, and the generated files of a module **made with fields** keep a `// kit:fields:<slot>` anchor after them (a module with no
  fields, and the template modules, have none). Do not edit an anchor: the command that adds a field to an existing module reads them.
- `kit:add-locale` also writes `backend/resources/module-phrases/<code>.php`, a copy of the kit's English phrase file for you to
  translate. `kit:make-module` refuses to write a module while that file is still a copy of English.
- The generated form gives a `datetime` field a translated placeholder, and the list's branch column says "Todas" (or "Every branch")
  on one line.
- The plan editor accepts a save that leaves out a quota resource that has `limitByTier`: the plan keeps the limit it has. A resource
  without `limitByTier` must still be named by every save. Tests that hard-code a plan's limits can build them with the registry
  (`withTierLimits()` in Plans' test world).
- The Clients, Team (members and invitations), Branches and delivery log lists, and the platform's workspaces, waitlist and
  invitations lists, use core's `KitListToolbar`: the search and the order always in view, at most two filters as chips, the rest
  in the "Filters" popover. Their API parameters do not change. Clients shows the first two of tags, consent and branch as chips
  and keeps the other and the trash in the panel; the Clients table has a column picker (`table.clients.columns`). The Projects
  module's list, the template of `kit:make-module`, is not changed.
- The public page's presign and confirm of images use Support's `UploadTickets` and `UploadedObjects`, the generic halves of the same
  code that the file fields use. Their behavior and their endpoints do not change.
- The Content Security Policy's `img-src` names the origin of `NUXT_SECURITY_ASSETS_UPLOAD_URL` too (never on the admin's host): the
  thumbnails of a module's files are signed reads on the bucket's S3 endpoint.
- The filter bar `kit:make-module` writes has the `label` and `anyOf` helpers only when some filter uses them, so a module with no
  filter passes lint.
- `GET /dashboard` sends, after the keys it always sent for each widget, its `id`, `w` and `h`, and the `layout` it was drawn from.
  A test of yours that compares a whole widget with `toEqual` sees the new keys.
- The clients' widget starts at 4 columns (it draws two cards).
- The small and medium widgets start at 2 columns in a layout, where v0.12 drew each of them in one column and filled its row. A
  home nobody has arranged looks different at first: the cards are wider and fewer per row. Resize them from Customize.
- `BuildDashboard::handle()` returns a `DashboardHome` (the shown widgets and the layout they were drawn from) and not a list of
  `ShownWidget`, and its `ShownWidget` has three more constructor arguments, `id`, `w` and `h`, all with defaults. Code of yours that
  calls the action reads `$home->widgets`.
- The kit's own default layout holds every widget the person may see, even past 24; only a saved layout is capped at 24.
- `WorkspaceHomeHeader` and `WorkspaceHomeFooter` take an optional `wide`. Every block of a page is now drawn inside `PublicPageSection`
  (the same markup plus `data-surface`).
- The public site's menu on a phone (landing, legal pages) opens as mood-ui's bottom sheet over the page, with its own scrim and
  slide animation, instead of pushing the page down. A link closes it first, so an in-page anchor scrolls to its section.
- The landing's hero picture is now a capture of the kit's own dashboard with a made-up business (Northwind) and person, not
  another product's screenshot. `pnpm --filter ./frontend run hero:refresh` takes it again after the dashboard changes.
- The landing's hero picture comes in Spanish and English (`hero-dashboard-es.webp`, `hero-dashboard-en.webp`, both made by
  `hero:refresh`), and the landing draws the one of the visitor's language. New app config `marketing.hero.images` (a path per
  language code); a language with no entry, or a config that only sets `marketing.hero.image`, keeps drawing `image`. After you add a
  language, add its picture to `images` (or leave it with the English one). `public/marketing/hero-dashboard.webp` is gone: point any
  use of it at the new files.
- Custom domains: the DNS checks (ownership TXT, CNAME, A and AAAA) ask the domain's own name servers directly instead of the server's
  resolver, which kept the "no such name" of the first check, run before the customer set the records, for the zone's SOA minimum (30
  minutes on Cloudflare). Verify now turns right as soon as the records are. Any failure falls back to the resolver as before. New
  dependency `mikepultz/netdns2` (MIT), new variable `DOMAINS_DNS_AUTHORITATIVE` (default true; false where the server cannot send port 53
  traffic out) and the `Dns\DnsTransport` seam. `GET /domains/lookup` answers its 404 with the code `domains.disabled` while the platform
  flag is off, `domains.not_found` otherwise.
- Custom domains: a host nobody connected (a paused or removed domain, a stranger's name pointed at the server) no longer shows the
  platform's landing. The server answers a small 404 page, en/es, `noindex`, no canonical, no link and no brand, `/robots.txt` says
  `Disallow: /` and `/sitemap.xml` is a 404; the app does not run there, so an open page makes no calls. The root domain, workspace
  subdomains and the admin are untouched, and so is any host while the platform's flag `domains.enabled` is off (the lookup's 404 code
  `domains.disabled` tells them apart).

### Fixed

- A page opened after a deploy could be an old one that stayed loading. The frontend's pages carried no `Cache-Control`, so a
  browser (Safari) could reuse one whose files the new build no longer has. Every rendered page now sends `Cache-Control: no-cache`
  (revalidate each time, a `304` when unchanged), in development too; the hashed files under `/_nuxt/` stay `immutable`, and Nuxt
  reloads a page once when a file of an old build is gone. See [Production](docs/configuration/production.md#caching-of-the-pages).
- `GET /api/v1/tenant` is no longer counted per IP address, which answered 429 (a 503 page) to every workspace at once when the
  frontend's server, the one address that renders all of them, passed 60 lookups a minute, or when one visitor asked for random
  hosts. A lookup that names a well-formed workspace counts against that workspace and the address that asks
  (`tenancy.current_workspace_lookups_per_ip_per_minute`, 120 a minute, new; never the workspace alone, which anyone could use up
  with its slug), one that names none the API could have keeps the per-address limit (`tenancy.current_tenant_lookups_per_minute`,
  60), and an address that looks up more than `tenancy.current_missing_workspace_lookups_per_minute` (30, new) names that are no
  workspace is answered 429 for its further misses, its real ones still working. The count runs before the workspace is looked
  up, so a refused lookup never reaches the database, and uses the app's own throttle (`throttleWithRedis()` is honoured). The
  frontend's server remembers each workspace's answer for 5 seconds (`NUXT_TENANT_ANSWER_TTL_MS`, `0` turns it off), never keeps a
  "not found", and, if the API fails, serves the last good one for up to a minute and does not ask again until the TTL has passed.
- `TenantResolver` now caches a slug nobody has, as its docblock said it did (an empty list, for `tenancy.cache_ttl`); creating,
  restoring or deleting a workspace forgets the entry, so a new workspace still resolves at once.
- The frontend takes every name of the backend's `tenancy.reserved_slugs` as no workspace's host (`status.example.com` was drawn as a
  workspace and got the video frames in its Content Security Policy); the list is `frontend/layers/tenancy/reserved-slugs.json`, which
  a backend test keeps equal to `reserved_slugs.php`. `NUXT_PUBLIC_TENANCY_NON_TENANT_SUBDOMAINS` still replaces it.
- `TENANCY_ROOT_DOMAIN` in upper case or with a dot at its ends works the same in the trusted hosts, CORS, links, the admin's host and
  the signup email (`Tenancy\Hosts\RootDomain`, one rule for all of them), and a host with a dot at its end (`acme.example.com.`) is
  trusted, allowed by CORS and read as the workspace on both sides.
- The signup email says the workspace address is the one the person asked for, and that they get a close one if it is taken before
  they confirm, instead of promising an address that can change.

### Security

- Reverb accepts, when `REVERB_ALLOWED_ORIGINS` is not set, the root domain and its workspaces (`example.com,*.example.com`) and the
  frontend's host, not any origin. A value you set is kept as it is, and `.env.example` still sets `*` for development.
- A handoff code (a workspace switch, impersonation, an accepted invitation, a finished signup) travels in the address fragment,
  `/handoff#code=...`, which no server, proxy log or `Referer` sees, as a password reset's does. The handoff page still reads a
  `?code=` of a link sent before.
- New workspaces cannot take `autodiscover`, `autoconfig`, `mx`, `mta-sts`, `wpad`, `cpanel`, `webdisk`, `git`, `domains`, `cname`,
  `edge`, `proxy` or `custom` (`tenancy.reserved_slugs_for_new_workspaces`, new). A workspace that already has one keeps working:
  requests are identified with `tenancy.reserved_slugs` as before.

- A web session no longer ends by a refusal that is not its own: `kit:api:unauthenticated` now hands its listeners
  `{ token }`, the token the refused request carried, and the auth and platform sessions ignore a 401 of another token (a request
  that left before a new sign-in, or before the stored session was restored), and forget the stored token only while it is still
  theirs, so a tab whose session ended never wipes the token another tab stored. A listener typed `(error) =>` keeps working, and so does a caller of the hook with one argument (`callHook("kit:api:unauthenticated", error)`):
  the `request` argument is optional, and without it a 401 is taken as before, as a refusal of the session that is here.
- The first paint of the pages the browser draws (sign-in, signup, dashboards, admin) no longer flashes mood-ui's blue before the
  workspace's or the platform's color: the server's shell now carries the brand `<style>` for the request's host, through the
  hooks `kit:brand:workspace` (tenancy) and `kit:brand:platform` (platform). Cached 30 seconds per host
  (`NUXT_BRAND_SHELL_TTL_MS`); with no answer the page loads as before.
- The API accepts the `Idempotency-Key` header cross-origin, so a browser's preflight no longer blocks an add-on's creates that send it.
- Subscription page: the workspace's own plan always wears the "Current plan" badge and a disabled button, whoever gave it (a seed,
  Stripe, a grant), and a plan that cannot be taken says why under its button (a grant, not for sale, payments not set up, or the
  limits the workspace is over). Platform Flags: the share field reads "Only for some workspaces (optional)" with a plain help.
- The dashboard's grid is no longer dense: a widget keeps the place it was arranged at after saving (one added last used to jump to the
  top when a hole above it was left by a card with nothing to show).
- A custom chart's menu offers only the views its data can be drawn in (a donut for parts, a line or an area for dates, one figure with
  no grouping), so a view never draws a bare figure. The same goes for the Set up panel.
- The brand color no longer flashes. A workspace's (or the platform's) color is in the HTML the server sends, so the first paint
  wears it instead of mood-ui's blue until the page hydrates, and the default brand (black and white) no longer flashes either.
- Public page editor: a new contact form block arrives with a title and a line in both languages instead of empty, the canvas toolbar
  never leaves what is seen of the page on a tablet or phone (its buttons wrap), and the toolbar of a block of the kit keeps clear of
  the words of the section above it. The inbox's "View client" button says "Open their record" on hover.
- The page editor's name chip never covers the selected text: when there is no room above, it goes inside the top edge only where no
  words are, and otherwise is said in the toolbar. The location picker keeps two lines of room under its map on a phone, so the page
  below does not move when the search answers (a press on Review changes right after typing an address was lost).

### Upgrading

- The kit's MCP server: run `composer install` in `backend/` (two new development packages, `mood-kit/mcp` and `laravel/mcp`), then `php artisan kit:mcp:install` if you use a coding agent. Optional, for each module made before: `php artisan kit:make-field <Module> --describe --yes --no-interaction`.
- Portal providers and signup: run the migrations (`client_identities`, and `client_portal_codes.client_id` nullable) and `php artisan notifications:sync` (two
  new event types).
- Passkeys: run the migrations (`user_passkeys`), `composer install` and `pnpm install`. They are bound to `TENANCY_ROOT_DOMAIN`: choose it before
  people make passkeys, because changing it voids every one. Switch them on in `/platform/sign-in`.
- Two-factor: run the migrations (`user_two_factor`, `user_recovery_codes` and a column of `personal_access_tokens`) and `composer install`, which
  brings `pragmarx/google2fa` and `bacon/bacon-qr-code`. Every super admin sets up two-factor at their next sign-in on the admin host: keep their recovery
  codes. A public demo sets `PLATFORM_ADMIN_TWO_FACTOR=false` in its `.env`; `platform:verify` fails while it is `false` outside a demo.
- Providers (this feature): run the migrations (`user_identities`, the signups' `provider_identity`); `composer install` brings Socialite. To
  offer a provider, set its variables (see [Set up sign-in](docs/guides/set-up-sign-in.md)), register `<APP_URL>/auth/callback/<slug>` at it, and
  switch it on in /platform/sign-in.
- Run the migrations (`auth_sign_in_codes`, and the platform's settings checks for `signin.*`). The code by email is off until an admin switches it on in `/platform/sign-in` (or `auth-kit.sign_in.switches`); it needs a real queue and mailer, as the portal's code does.
- The logo for dark backgrounds adds two migrations (`php artisan migrate`): a `variant` column on `tenant_logos` (the logos that exist
  are the light ones) and a new key allowed in `platform_settings`. Nothing else to run, and no change until someone uploads one.
- Custom domains change nothing until you turn them on. After merging: `docker compose up -d --build`, then
  `docker compose restart caddy` (the Caddyfile changed; the Caddy image did not), the usual deploy commands (the migration makes
  `tenant_domains`; `rbac:sync` gives the owner and manager roles the two permissions; `plans:sync` writes the feature and the quota; `notifications:sync` writes the three notices; `domains:check` is a task of
  the scheduler you already run), then, to offer them: set `DOMAINS_SERVER_IP` in `deploy/.env`, make sure `domains.<your root domain>`
  resolves to the server (DNS only if the zone is on Cloudflare), and turn the flag **Custom domains** on in the admin's Flags. Ports 80
  and 443 must both be public. A plan the catalog already edited keeps its limits: give a plan the feature and a limit in the plan editor.
- Nothing to migrate or set. If you keep your own `config/tenancy.php` or `config/reverb.php`, the new keys are
  `tenancy.current_workspace_lookups_per_ip_per_minute`, `tenancy.current_missing_workspace_lookups_per_minute`,
  `tenancy.reserved_slugs_for_new_workspaces` and a default for `REVERB_ALLOWED_ORIGINS`
  (delete `REVERB_ALLOWED_ORIGINS=*` from a production `.env` to take it; an explicit value is kept). A link to `/handoff?code=` of
  an older version still signs in.
- If you read the `team.members` dataset in code of your own (a saved link to a member, a test), its `id` is the user's id now;
  there is no migration and nothing to run.
- The dashboard's new widgets add no migration and need no `rbac:sync`. Run `composer update mood-kit/dashboard` (Dashboard now
  requires `mood-kit/audit`). A workspace with no saved layout sees the four new widgets on its home; a configurable widget of yours
  keeps meaning what it meant (`showsUnset` is false). With a third language, `php artisan i18n:check` asks for the new lines of the
  Dashboard, Branches, Clients, Notifications, Onboarding and Team packages' `lang` and of the dashboard and branches layers.
- The custom chart adds no migration. Run `composer update` (Dashboard's new requirements, `mood-kit/data` and `mood-kit/platform`).
- If you added a third language, `php artisan i18n:check` fails after the merge: copy to your `<code>` files and translate the new
  `custom.php` of Dashboard's `lang/en`, the new messages of its `errors.php` (`settings_not_allowed`, `setting_not_allowed`,
  `layout_too_large`, `too_many_custom`) and `validation.php` (`filter_value`, `filter_numbers`, `whole_number`, `filter_days`,
  `group_by`), the `custom` entry of `widgets.php`, and in the dashboard layer's `i18n/locales/<code>.json` the `custom` block and the
  four new tooltips (`build_chart`, `custom_add`, `filters_clear`, `filter_remove`).
- Editing on the page needs nothing to run. A third language of your own needs the new `public_page.canvas` keys in the layer's
  `i18n/locales/<locale>.json` (`php artisan i18n:check` lists what is missing).

- Run `php artisan migrate`: three new tables (`public_page_saved_blocks`, `public_page_templates` and `public_page_platform_media`) are created and
  nothing that exists changes. The "Section" block is on by default in the admin's catalog: to keep it from every workspace, turn it off in
  `/platform/public-page`. A third language of your own needs the new keys: in the layer's `i18n/locales/<locale>.json`, `public_page.composed`, `public_page.templates`
  and the additions to `public_page.editor` (the three tabs of "Add a block", the library) and `public_page.catalog` (the tabs); in the package's
  `lang/<locale>/`, `templates.php` (the words of the kit's seven ready-made sections), the `composed` entry of `blocks.php`, the six new messages of
  `errors.php` and the `composed_*` messages of `validation.php`. `php artisan i18n:check` lists what is missing.

- Run `php artisan migrate`: every workspace's public page becomes a site and what was published is kept as version 1. It can run twice.
  A `max_document_bytes` of yours in `backend/config/public_page.php` stays. If your app has a route of its own at the root of a
  workspace's address (`/something`), add its first part to `public_page.reserved_slugs`, or a page could take it.

- The dashboard's views and period add no migration and no permission. `composer install` takes the lock as it comes (Dashboard now
  requires `mood-kit/settings`).
- If you added a third language, `php artisan i18n:check` fails after the merge: this version adds messages to Dashboard's `errors` and
  `validation` files (`backend/packages/Dashboard/lang/en`) and keys to the `en.json` and `es.json` of the `dashboard` and `clients`
  layers (`frontend/layers/*/i18n/locales`). Copy them to your `<code>` files and translate them.
- A module made with fields before this version has no generator mark, and `kit:make-field` refuses it (the message says so). Add the line
  from "Modules made before kit:make-field" in the [guide](docs/guides/add-fields-to-a-module.md#modules-made-before-kitmake-field) to
  its service provider to use the command. A module made by v0.12.x with the template's fields needs nothing: if it has not been edited,
  `kit:make-field` makes it again by itself.
- Nothing to run for `kit:add-on`: the command is available after `composer install`.
- A module made before this version has no `// kit:generated {...}` line in its service provider if it was made with no fields, and
  `kit:remove-module` refuses it (the message says so): remove it by hand.
- New `support.transfers` keys (the export and import limits): if your app has its own `backend/config/support.php`, the package's defaults
  apply to the keys it leaves out, and you may copy the block to change them.
- If you add the extras to a module, run `php artisan migrate` (its run tables), then give `<module>.export` and `<module>.import` to the
  roles that need them. The owner and the manager have them already.
- The queued export and the import need a running queue worker (`queue:work`), and the scheduler runs the prune.
- If you added a third language, `php artisan i18n:check` fails after the merge: this version adds the `core.transfers` messages to core's
  `en.json` and `es.json` only. Copy them to your `<code>.json` and translate them. A module made with `--with` also needs the six `extras.*`
  keys in your `backend/resources/module-phrases/<code>.php` (the permissions of the export and the import, and the name of the limit).
- If your `deptrac.yaml` is your own copy, add the `Exports` layer and its rules (see the kit's): `kit:make-module --with=export` writes a
  class that needs them.
- Clients did not change for you. If you extended Clients' `CsvFile`, `ImportFile`, `ImportActor` or `ClientImport` models, read their new
  bodies: they wrap Support's.

- If you make a module with file fields (`file`, `image`, `files`, `images`) and your bucket is **R2**: turn its `r2.dev` address off
  (bucket → Settings → Public access → R2.dev subdomain → Disallow access) and serve it only from a custom domain with a WAF rule that
  blocks `URI Path starts with "/private/"` and another for `"/uploads/"`. With `r2.dev` on, anyone who knows a private file's key reads
  it without a signature: access is only through signed addresses. Add the lifecycle rule on `uploads/` too (delete objects 1 day after
  upload). [Storage](docs/configuration/storage.md#private-files-of-modules) says how, and `php artisan storage:verify` (new, run by
  `docker/backend/deploy.sh` and listed in the production checklist) warns when the bucket serves a private probe; copy its line into
  your own deploy if you do not use the script.
- Run `php artisan migrate` in `backend/`: it creates the `user_preferences` table (with row-level security, so
  `php artisan tenancy:verify-rls` must stay green).
- Lists you write by hand do not change, and neither do the kit's own lists or the template modules: nothing of them was moved to
  `KitListToolbar`. A **new** list page should use it (see the generated `<Plural>Filters.vue` of a module with fields, and
  `frontend/layers/core/app/components/KitListToolbar.vue`).
- If you added a third language (any besides `en` and `es`), `php artisan i18n:check` fails after the merge: this version adds 18 messages to
  `frontend/layers/core/i18n/locales/en.json` and `es.json` only. `i18n:check` prints one line for each, with the English text, for example
  `frontend/layers/core/i18n/locales/fr.json: core.list_toolbar.filters: missing in fr (English: "Filters")`. Copy these keys from `en.json` to
  your `<code>.json` in the same folder and translate them: `core.column_picker.title`, `.reset` and `.tooltips.open`, and
  `core.list_toolbar.filters`, `.clear`, `.apply`, `.panel`, `.from`, `.to`, `.dates`, `.active`, `.tooltips.open`, `.tooltips.clear`,
  `.tooltips.apply`, `.tooltips.remove`, `.range.both`, `.range.from` and `.range.to`. Keep the `{field}`, `{from}` and `{to}` placeholders.
- A module with no fields given now asks for the words of **every** installed language with `--words="<code>:singular,plural[,gender]"`
  (0.12.2 asked only for Spanish with `--es`). With a third language installed, `kit:make-module Name --es=...` alone is refused and names
  the language that is missing.
- If you already added a language with `kit:add-locale`, copy `backend/packages/Support/resources/module-phrases/en.php` to
  `backend/resources/module-phrases/<code>.php` (a language you add from now on gets it) and translate it. Until you
  do, `pnpm lint:dup` reports it as a copy of the English file (translate it; do not add it to `.jscpd.json`), and `kit:make-module`
  refuses to run unless you pass `--allow-untranslated-phrases`.
- Modules you made with an earlier version are not changed.
- The detail pages of Clients, Team and Branches carry one new line, `<RecordRelatedPanels target="clients" :record-id="id" />` (`team`,
  `branches`). If you edited one of them, add it after your sections, inside the loaded part of the page; it draws nothing until a
  module pushes a panel.
- Clients, Team and Branches each gain a `<Module>RelationTarget` class and one `$this->app->tag([...], 'relation.targets');` line in
  their service provider. Search gains the route `POST /search/relations/{target}` and `search.relation_options` in its config: if you
  copied `config/search.php` into `backend/config`, add the key.
- A module made with fields now gets `unique (tenant_id, id)` on its table, a `<Plural>RelationTarget` and a tag in its service provider.
  Modules already generated keep working; regenerate them, or add those three things, to make one a relation target. A module with no
  fields cannot be a target.
- Phrase files gain `lang.errors.link_*` (`link_not_found`, `link_self` and `link_cycle`): run `kit:add-locale` again for a language you
  added, or copy the three lines from `backend/packages/Support/resources/module-phrases/en.php` and translate them.
- A module you wrote by hand that implements `RelationTarget` gains one method, `breaksRequiredLinks(): bool` (`false` unless deleting
  one of your records fails, with an error you do not answer, while a required link points at it). `kit:make-module` now refuses a
  required `belongsTo(Team)`: make it optional (`belongsTo(Team)?`). Removing a team member that a record still holds on to answers
  409 `team.member_in_use` (copy the new `member_in_use` line of `lang/en/errors.php` into a language you added to Team).
  The same method list gains `testHide()` (a statement that trashes or deactivates one of your records, or `null`).
- Phrase files gain `custom.ui.filters.any_record` (the "Any" of a filter by a set of records, with no noun): copy it from
  `backend/packages/Support/resources/module-phrases/en.php` into a language you added, and translate it. A module made before this
  keeps its "Any spares" until it is made again.
- A search source whose finder implements the new `FindsLinkableRecords` narrows the relation picker to what a link may point at (Team
  and Branches do: active members and active branches). Nothing to do for yours.
- With a third language, the core locale files gain the `core.relation.*` messages: copy them from `en.json` and translate them.
- Nothing to run for a module that has no file field. For one that has (made with this version or later): set
  `NUXT_SECURITY_ASSETS_UPLOAD_URL` to the bucket's S3 endpoint so thumbnails load, allow `PUT` in the bucket's CORS policy (as for the
  logo), and on R2 block `URI Path starts with "/private/"` on the custom domain next to the rule for `/uploads/`. The module's tests
  need a bucket (MinIO) to run.
- With a third language, this version adds 14 more messages to `frontend/layers/core/i18n/locales/en.json` and `es.json`: `core.files.*`
  (`drop_one`, `drop_many`, `hint`, `hint_images`, `too_large`, `wrong_type`, `too_many`, `remove`, `remove_named`, `move_up`,
  `move_down`, `download`, `uploading` and `count`). Copy them to your `<code>.json` and translate them, as above.
- Run `php artisan migrate` (the table `dashboard_layouts`) and `php artisan rbac:sync` (the permission `dashboard.manage_layouts`
  for existing workspaces).
- With a third language, this version adds messages in these files, which you copy from `en` and translate: the dashboard layer's
  `dashboard.layout.*` and `dashboard.tooltips.*`, the clients layer's `clients.widget.previous`, and in the backend
  `backend/packages/Dashboard/lang/<code>/` the files `errors.php`, `permissions.php`, `modules.php` and `validation.php`
  (`dashboard::errors`, the permission's label and description, the module's name and the attribute names).

- Run `pnpm install`: six font packages are new (`@fontsource-variable/*`). Nothing to migrate. A third language of your own needs the new
  keys: in the layer's `i18n/locales/<locale>.json`, `public_page.editor.panel`, `public_page.editor.theme` and `public_page.editor.appearance`,
  the tooltip `public_page.editor.tooltips.use_font`, and the settings `background`, `background_image` and `padding` with their option lists
  of `public_page.composed.fields` and `public_page.composed.options`; in the package's `lang/<locale>/validation.php`,
  `appearance_image_required`. `php artisan i18n:check` lists what is missing.
- Guided tours: run `php artisan migrate` (Platform's `platform_admin_preferences`). With a third language, translate the `tours` blocks
  added to the core, dashboard, clients, public-page, team, settings and platform layers' `i18n/locales/<code>.json`, and copy the
  `ui.tour.*` lines of `backend/packages/Support/resources/module-phrases/en.php` into `backend/resources/module-phrases/<code>.php`
  before you use `kit:make-module --tour`. Pages whose actions you laid out with CSS that targets `PageHeader`'s actions as direct
  children: they are now inside a `display: contents` wrapper (`data-tour="page.actions"`).

## [0.12.2] - 2026-11-22

### Fixed

- The backend job of the CI workflow had 30 minutes, and on a slow hosted runner the suite with coverage went past it, so
  GitHub cancelled the job. It has 45 minutes now.

## [0.12.1] - 2026-11-22

### Added

- `scripts/setup.sh`: one command sets up a fresh clone, `bash scripts/setup.sh`. It lists every missing tool at once, then
  creates the `.env`, starts Docker's services, installs the dependencies, generates the app key, migrates, prepares the
  assets bucket, seeds the demo workspace and offers to activate your license (`--no-activate` skips the question). Run it
  again at any time: it never overwrites a `.env` and never makes a second `APP_KEY`. See
  [Getting started](docs/getting-started.md).
- A guide from paying on Polar to a clone of the repository: the license key, the GitHub invitation and several GitHub
  accounts. See [Buy the kit and get access](docs/guides/buy-and-get-access.md).
- `pnpm dev` is now in the docs as the way to run the kit: the API, the worker, the scheduler, Reverb and the frontend in one
  terminal. The table of the five processes stays for running them one by one.

### Fixed

- `.env.example` defined `NUXT_SECURITY_ASSETS_URL` and `NUXT_SECURITY_ASSETS_UPLOAD_URL` before the `ASSETS_URL` and
  `ASSETS_ENDPOINT` they copy, so `docker compose` warned that the variables were not set and the Content Security Policy's
  assets addresses were empty. They now come after the `ASSETS_*` block, and a test fails on any reference to a variable
  defined further down.
- `php artisan db:seed` on a fresh install failed with "The assets disk refused to write" because the demo's public page stores
  its pictures in a bucket that did not exist yet. The seeder now stops early and says to run
  `php artisan assets:prepare-bucket` and then `php artisan db:seed` again, and the docs run the bucket step before the seed.
- The `generated-module` job of the CI workflow had no MinIO service, so the S3 tests of the kit's suite failed there with
  `S3Exception`. It has the same service as the backend job, and a test keeps every job that runs Pest on the image
  `docker-compose.yml` pins.

### Upgrading

- In your `.env`, move the lines `NUXT_SECURITY_ASSETS_URL=${ASSETS_URL}` and `NUXT_SECURITY_ASSETS_UPLOAD_URL=${ASSETS_ENDPOINT}`
  below the `ASSETS_*` block, as `.env.example` now has them. Where they stay above, Docker Compose warns that the variables are
  not set and the values come out empty. If you set them to literal addresses, change nothing.
- On a new install, run `php artisan assets:prepare-bucket` before `php artisan db:seed`, or use `bash scripts/setup.sh`.

## [0.12.0] - 2026-11-21

### Added

- A guide to deploy the kit to a rented server, from an empty Ubuntu 24.04 VPS to a running install, and two scripts it uses:
  `deploy/server-setup.sh` (firewall, user, swap, Docker, and ssh hardening that refuses when the user has no authorized key)
  and `deploy/make-env` (makes `deploy/.env`, generates every internal secret without printing it, merges your account keys,
  and never regenerates a secret on an existing file). The guide also covers the provider firewall, Cloudflare DNS and token,
  R2, Resend with its DMARC record, and the checks to run. See [Deploy to a VPS](docs/guides/deploy-to-a-vps.md).
- A platform flag can be forced on or off for one workspace, over its global state and its rollout. The admin's workspace page has a
  new **Features** tab (Funciones in Spanish): one switch per flag that saves at once, a **Forced** badge, **Reset** to go back
  to the global state, and an optional reason. The Flags page shows how many workspaces each flag is forced for. New table
  `platform_flag_overrides`, routes `GET`, `PUT` and `DELETE /platform/workspaces/{id}/flags`, and audit entries
  `platform.flag.forced` and `platform.flag.override_cleared`. Run `php artisan migrate`. See
  [Force a flag for a workspace](docs/guides/force-a-flag-for-a-workspace.md).
- Every route of the app (but the framework's own) now has a class, and a test fails on one that has none: a member's with a `permission:` guard, the
  platform's, or declared by its package. A package declares the routes of the `workspace` group that need no permission
  (`OpenRoute`, with its reason) and the ones outside every signed-in group (`PublicRoute`, with its lock) in a
  `RouteDeclarations` class tagged `routes.declarations`. The kernel's own are declared the same way. See
  [Declare open and public routes](docs/guides/declare-open-and-public-routes.md).
- `MoodKit\Tenancy\Testing\AssertsIsolation`, a test helper that proves a record never crosses a workspace or a person:
  `assertTenantIsolated()` seeds a record in two workspaces and checks that the other one's is in no list, answers 404 on its id
  and is in no search, and `assertPersonIsolated()` does the same between two people of one workspace. Projects, the sessions of
  Auth and the inbox of Notifications use it. See [Testing](docs/guides/testing.md).
- `php artisan kit:activate`: records your license once, at install. It activates the key from your Polar purchase under your
  project name and saves `KIT_LICENSE_KEY` and `KIT_LICENSE_ACTIVATION_ID` in the root `.env`. Nothing in the kit reads them
  while it runs, and nothing stops working without them. See [Activate your license](docs/getting-started.md#activate-your-license).
- Production images: `docker/backend` (nginx, php-fpm, queue worker, scheduler and Reverb under supervisord, chosen by
  `APP_ROLE`), `docker/frontend` (the Nuxt server) and `docker/caddy` (Caddy with the Cloudflare DNS and rate limit modules).
- `deploy/compose.yml`, `deploy/Caddyfile`, `deploy/.env.example` and the Postgres role script: Caddy, the API, the
  frontend, Postgres, Redis and optional Meilisearch in one stack. See `docs/configuration/docker.md`.
- A CI job, "Production images", that builds the images, lints the Dockerfiles and validates the Compose file.
- `Projects`, the example module: a `Projects` backend package and a `projects` frontend layer that follow every standard of the
  kit, to read, copy and delete. A workspace's projects with a status, a due date and an optional branch; a list with search,
  status filter and pages; a form; permissions `projects.view` and `projects.manage`; a sidebar entry, a search source, a card
  on the home and a **New project** action in the top bar. It is off until the platform flag `projects.enabled` is turned on.
  See [Projects](docs/packages/projects.md), [Build a module](docs/guides/build-a-module.md) and
  [Remove the Projects module](docs/guides/remove-the-projects-module.md).
- `php artisan kit:make-module <Name> --es="singular,plural,gender"`: makes a module of your own, with its tests, as a copy of
  `Projects` under another name: a backend package and a frontend layer, an end-to-end spec, a page for the docs, the package in
  `backend/composer.json`, and everything a module registers (permissions, role templates, menu entry, search source, home
  card, **+** action, a platform flag that starts off, words in English and Spanish). It checks everything before it writes,
  never overwrites a file, and edits two files: `backend/composer.json` (the package) and `.jscpd.json` (it adds the module to the
  `ignore` list while the module is a copy of the template; remove that line once it is your own). A stub API for a module is a file in
  `frontend/tests/e2e/support/modules/`, found by its name. A CI job, "Generated module", makes one and runs its tests and the
  checks of the backend and the frontend. See [Build a module](docs/guides/build-a-module.md).
- Route middleware `impersonation-allowed` (does nothing): a write route of the `workspace` group says with it, or with
  `not-impersonating`, whether a super admin acting as the person may use it. A module's routes say so themselves, and
  `ImpersonationRoutesTest` accepts them, so a module needs no edit of the kernel's tests.
- Page meta `platformFlag` (`definePageMeta({ platformFlag: "module.enabled" })`): while the platform flag is off for the
  workspace, whoever opens the page goes to the dashboard. See [Frontend](docs/frontend.md#pages).
- The admin's overview draws the last 30 days as three lines: new workspaces, subscriptions in force at the end of each day, and
  people who joined the waitlist. `GET /platform/overview` answers them as `series`.
- The platform's look in the admin's Settings: an Appearance card with the default color mode (light, dark or system) and the
  corner style. The color mode applies to the admin panel; the corners apply to the admin panel and to the root domain's pages (the
  landing, the signup and the sign in), which keep their light design. Neither applies to a workspace, and a visitor's own color
  mode still wins. `GET /platform/settings` and `GET /platform/public` answer `colorMode` and
  `radius` (null in the public read until a style is chosen, so the public screens keep their own shapes), and `PATCH /platform/settings`
  takes them.
- Public demo mode (`DEMO_MODE=true`, off unless it is that word): the kit runs as a demo anyone can try, with shared accounts
  (`owner@demo.test`, the workspace's owner and the platform's super admin, and `member@demo.test`) and a password the sign-in screens
  print (`DEMO_PASSWORD`). Mail is forced to the log, a live Stripe key stops the boot, and what would do harm answers 403 `demo.locked`:
  changing a shared account's password, email, sessions, place in the team or role, inviting outside `@example.com`, suspending or closing
  a workspace, changing or cancelling a plan or opening the billing portal, offering plan prices or saving a plan with another price or
  sale state, changing the signup access mode, switching impersonation off, impersonating anyone but the shared accounts. Uploads and
  Stripe Checkout are capped per person and hour (`demo-capped:<bucket>`, `support.demo.caps`). The app refuses to boot a demo with a
  database cache. `php artisan demo:reset` (scheduled daily at `DEMO_RESET_AT`, 04:00 in
  `DEMO_TIMEZONE`, only in a demo) wipes the database as the schema owner and makes the demo again with every date counted from today:
  other workspaces with subscriptions, 60 to 75 clients over 90 days, a waitlist and bell over 30 days, the Projects module on. It refuses a
  database it did not wipe itself unless `--adopt` says so, and tries again once when a reset fails. A thin banner with the hour of the reset sits on the dashboard and the admin,
  and the sign-in screens print the account with a button that fills it. A module gives a demo its rows with a `DemoDataProvider`
  tagged `demo.data`. See [Run a public demo](docs/guides/run-a-public-demo.md).
- The admin's Invitations tab has a search by email and a status filter. `GET /platform/invitations` takes `search` and `status`.
- `ReportsSubscriptions::liveByDay()` in Plans, the subscriptions in force at the end of each of the last days.
- `php artisan i18n:check` checks every language file against English, in the backend (each package's `lang/` and
  `backend/lang`) and the frontend (the app's and each layer's `locales/*.json`): a missing file, a missing or extra key, an
  empty message, a placeholder that differs (`:name`, `{{ name }}`, `{name}`, `@:key`), fewer plural forms than English's
  several, a vue-i18n message that cannot compile, a language file nobody declared and a `nuxt.config.ts` that does not load one. It prints
  `<file>: <key>: <problem>` for each and exits with an error, and it is part of `composer check`, so CI fails on a gap. See
  [Add a locale](docs/guides/add-a-locale.md#check-the-translations).
- `php artisan kit:add-locale <code> --name=<Name>` adds a language to the whole kit: it declares the code in
  `support.locales`, copies every package's `lang/en` and Laravel's English validation messages, adds the language to the
  plans' names and descriptions, and in the frontend declares it in each `nuxt.config.ts`, copies each `en.json` and names it
  in the profile menu. It refuses outside `APP_ENV=local`, never overwrites a file, writes nothing unless every check
  passes and takes back what it wrote if a write fails. It warns when the language is written right to left. The copies are in English until you translate them.
- Cmd+K in the admin: the super admin's top bar has the palette, with the same shortcut and phone dialog as the dashboard's. It finds
  workspaces (name, slug), plans, waitlist entries and invitations (email) and super admins (name, email), plus the admin's pages,
  and opens the page of each (a waitlist entry opens the waitlist filtered to its email). `POST /platform/search` answers it, with
  its own sources (`PlatformSearchSourceProvider`, tagged `search.platform_sources`) and limiter (`search.platform_per_minute`).
  See [Search](docs/packages/search.md#the-admins-palette).
- The admin's notification bell: each super admin has an inbox of what happened on the platform (a workspace was made, someone
  joined the waitlist, a payment failed, a workspace was closed), unread or read per admin and kept 60 days
  (`platform:prune-notices`, daily). `GET /platform/notices`, `POST /platform/notices/{id}/read` and `/read-all`. A module adds its
  own kind of notice with a `PlatformNoticeProvider` tagged `platform.notices` and the event `PlatformNoticeRequested`. No email.
  See [Add a platform notice](docs/guides/add-a-platform-notice.md).
- `Data`, a kernel package: the declarations of the datasets and the actions a module offers. A package declares a dataset (the description
  of a read view of its records: its columns, the permission, the platform flag and the plan feature behind it, and a scope that narrows
  rows by branch) with a `DatasetProvider` tagged `data.datasets`, and an action (a create or an edit, with its fields, whose handler
  calls the module's own Action) with an `ActionProvider` tagged `data.actions`. The registries refuse what cannot work on first use, and
  an action that deletes can never be declared. A `Field` gives both the Laravel rules and the JSON Schema of an input. These are
  declarations only: the kit reads no row and runs no action as a person through them. They are what the paid Mood Kit AI add-on reads.
  The kernel declares four datasets: `projects.projects`, `clients.clients` (the email, phone, birthday, address and notes are sensitive,
  behind `clients.export`; never the trash, the erased or the merged), `branches.branches` and `team.members` (the email is sensitive,
  behind `team.manage`). Projects declares `projects.create` and `projects.update`, through the Actions its API calls.
  `php artisan data:verify` runs in the deploy script, after `platform:verify`: it fails on a dataset or an action that cannot work,
  and on a table a dataset reads that lacks forced row-level security. See [Data](docs/packages/data.md),
  [Add a dataset](docs/guides/add-a-dataset.md) and [Add an action](docs/guides/add-an-action.md).
- `php artisan kit:make-module` now writes the module's dataset, its create and update actions and the declaration tests of both, and an
  isolation test that proves its records never cross a workspace, so `data:verify` and the kit's checks cover a module of your own
  from its first commit. See [Build a module](docs/guides/build-a-module.md).

### Changed

- The admin's waitlist and invitations are searched with `POST /platform/waitlist/search` and `POST /platform/invitations/search`,
  with the text in the body, so an email never sits in an address, a browser history or an access log. `GET /platform/waitlist`
  and `GET /platform/invitations` refuse `search` (422) and take `entry` (one row, by id). The bell's waitlist notice and the admin's
  palette open a row with `?entry=<id>`. If you call these endpoints with `?search=`, move the text to the body.
- The waitlist notice no longer copies a person's name and email into `platform_notices`: it keeps the entry's id and reads them when
  the notice is read, so a removed entry shows a neutral line. A new `resolver` on `PlatformNoticeType` (`ResolvesNoticeData`) lets a
  module's notice do the same. Notices raised before this change keep the old data until `platform:prune-notices` removes them.
- The platform read role gets `log_parameter_max_length = 0` (`deploy/postgres-init/01-roles.sh`), so Postgres' log keeps its
  statements and drops the values bound to them, such as what the admin typed in the search.
- The Meilisearch profile of `deploy/compose.yml` stops at once, naming `MEILISEARCH_KEY`, when the key is empty.
- `kit:activate` reads the kit's Polar organization id from `Support\License\KitLicense`, the one place it lives, and an empty
  `KIT_POLAR_ORGANIZATION_ID` no longer overrides it.
- `php artisan platform:setup` now only warns when an email in `PLATFORM_BOOTSTRAP_ADMINS` has no account yet, and exits
  successfully, so the first deploy of a new install goes on. An empty list or a value that is not an email still fails.
- A menu entry's `featureFlag` now means a platform flag: the sidebar and the search palette leave out an entry whose flag is
  off for the workspace. No kernel entry names one, so nothing changes for them.
- The plan editor shows its texts in a tab for each language instead of a column for each, and a tab with unsaved changes shows how
  many.
- Inviting someone by email from the admin says so with a toast, as inviting from the waitlist does.
- `app.vue` no longer hands `ModoProvider` a `theme`, which saved every mode as the visitor's own choice; core's `ModoThemeSync` tells it the
  mode instead. The page's `<head>` script is one script that reads the platform's default from `<html data-default-color-mode>`.
- `ColorModePicker` and `RadiusPicker` moved from the settings layer to core, and their messages from `settings.appearance.*` and
  `settings.tooltips.*` to `core.appearance.*` and `core.tooltips.*`. If you edited those messages, move your edit.
- The translation tests that listed `['en', 'es']` (the registry labels, the settings groups, the search sources, the
  dashboard widgets, the plans' fixtures and the API's lists of languages) read `support.locales`, so a language added with
  `kit:add-locale` is covered without editing them.
- [Add a locale](docs/guides/add-a-locale.md) is rewritten around the command.
- `RunSearch` shares its checks of a finder's answer with the admin's search (`CheckedHits`, `SourceRound`); `UnsafeHitRoute` now names
  the area it expected (`/dashboard/` or `/platform/`). Nothing changes in what the dashboard's search answers.

### Fixed

- The Auth documentation no longer promises a cursor read (`PageCursor::read()`) for the members list. It pages by number, as its
  code does.
- `kit:make-block` writes the block's words for every language of `support.locales`, not only English and Spanish, so a block
  made after `kit:add-locale` passes the contract test.
- The sign-up verification email picked its "SIGN UP" badge with `$locale === 'es'`, so a third language always got the
  English one. The badge is now a message, `signup::mail.verification.badge`, in every language.

### Upgrading

- If your app already has anything named `projects` (a `projects` table, `projects.*` permissions, `/api/v1/projects` routes or a
  `/dashboard/projects` page), follow [Remove the Projects module](docs/guides/remove-the-projects-module.md) BEFORE
  `composer update` and `php artisan migrate`. Otherwise the new migration and routes clash with yours.
- After you merge this version, run `composer update` in `backend/` (new packages, `Projects` and `Data`; Platform now requires Search;
  Composer also reads the new `composer.json` of the packages) and `pnpm install` at the root (a new layer). Then run
  `php artisan migrate` (the `projects` table, the settings table that holds the color mode and the corner style, the admin's notices
  table, the trigram indexes for the admin's search and the table of the flag exceptions) and `php artisan rbac:sync` (the two
  permissions of Projects). Nobody sees Projects until the admin turns `projects.enabled` on, on the admin host's Flags page. To keep
  the kit without the example, follow [Remove the Projects module](docs/guides/remove-the-projects-module.md).
- If you set `log_statement` on a platform read role of your own, add `ALTER ROLE <role> SET log_parameter_max_length = 0;` as the
  database superuser (see [Production](docs/configuration/production.md)), and move any caller of `GET /platform/waitlist?search=` or
  `GET /platform/invitations?search=` to the new `POST .../search`. Remove `KIT_POLAR_ORGANIZATION_ID=` from your `.env` if it is
  empty.
- `php artisan i18n:check` is now part of `composer check`. Run it once and fill any gaps in your own translations (a missing
  key, an empty message, a placeholder that differs from English), or your CI fails on the next push.
- A menu entry's `featureFlag` now means a platform flag (`<module>.enabled` on the admin's Flags page). If an entry of yours used
  `featureFlag` for something else, drop it, or the entry disappears for everyone until that flag is on.
- If you run your own deploy, add `php artisan data:verify` after `platform:verify`, as the "Every deploy" list of the
  [production checklist](docs/configuration/production.md) has it. A package of yours that declares datasets or actions needs
  `"mood-kit/data": "@dev"` in its `composer.json`.
- `data:verify` runs on deploy and fails it on a dataset or an action that cannot work. It checks the kernel's own datasets too
  (branches, clients, projects, team): if you changed a kernel table, for example by dropping a column a dataset reads, adjust that
  dataset, or the deploy stops.
- `RoutesAreClassifiedTest` fails on more than a route with no class. A module of your own that has a route in the `workspace` group
  with no `permission:` guard, or a route outside every signed-in group, must declare it in a `RouteDeclarations` class tagged
  `routes.declarations`. A route with no name fails, and so does a name that two routes share (a declaration is by name). A route
  whose permission is checked somewhere else (in a form request's `authorize()` or with a Gate, with no `RequirePermission`
  middleware) counts as a route with no guard: declare it as an `OpenRoute` or give it the `permission:` middleware. See
  [Declare open and public routes](docs/guides/declare-open-and-public-routes.md).

- Activate the kit once per project with the license key from your Polar purchase: `php artisan kit:activate --project="My project"`
  (see [Getting started](docs/getting-started.md)). Nothing in the kit stops working without it.

## [0.11.0] - 2026-11-20

The public page: every workspace gets a page at the root of its address, built from blocks, edited by its owner and controlled by
the platform. The page's package is described in [PublicPage](docs/packages/public-page.md).

### Added

- A public page at the root of each workspace (`<slug>.<root domain>/`), in the new `PublicPage` backend package and the
  `public-page` frontend layer. A workspace with nothing published still shows the way in: logo, name, tagline, "Client portal"
  and "Sign in".
- Six blocks: text, image with text, frequent questions, gallery, contact (with links in the style of link-in-bio pages and
  WhatsApp numbers) and branches (a map of the points, today's hours in each branch's time zone, phone numbers). Gallery,
  branches, contact and frequent questions take an optional title.
- The page is built for visitors: texts by language, Markdown drawn without HTML, only safe links, the title, description,
  canonical address, social image and JSON-LD of the page, and `GET /public-page` cached for a minute.
- The owner's editor at `/dashboard/public-page`: add, hide, duplicate, delete and reorder blocks (by pointer or keyboard), a
  form for each block with a tab for each language, a live preview in a frame (desktop and phone widths) that scrolls to the block
  being edited, thumbnails in "Add a block", and a draft that saves itself.
- Publishing and discarding: the draft is saved against a version, so two people editing at once get a conflict instead of
  overwriting each other. Publishing says which languages are missing, and publish, discard and show or hide are audited.
- Images for blocks, uploaded through the API or, with `PUBLIC_PAGE_MEDIA_PRESIGN=true`, straight to the bucket. A new command,
  `public-page:prune-media`, deletes every night the images no page names, a day after their upload.
- The platform admin's catalog at `/platform/public-page`: turn each block on or off for all workspaces, tie a block (or the
  page) to a plan feature, and choose whether the "Made with" credit shows. The kit's six blocks are on by default; a block from
  another package starts off. Saves are checked against versions and written to the platform's audit trail.
- A per-workspace switch for the super admin: turn a workspace's page off with a reason, on that workspace's page in the admin
  panel. The owner's editor says the page is off and why. Both the workspace's trail and the platform's trail record it.
- `php artisan kit:make-block <Name> --package=<Package>` writes a block of your own: the class, its words in English and Spanish,
  its Pest test, the tag in the package's provider, and the component with its Vitest test. The step by step is in
  [Add a block to the public page](docs/guides/add-a-public-page-block.md).
- New permissions `public_page.view` and `public_page.manage`, and a "Public page" entry in the Administration menu. Owner and
  Manager have them by template.
- Extension points in core: the `kit:workspace:home` hook (what a workspace's root draws), `kit:platform:workspace-sections`
  (a package adds a section to a workspace's page in the admin panel), and a contract for a package's entries in the platform's
  trail. A page can now frame its own origin, which the editor's preview uses.
- The demo workspace publishes a page with every block and pictures, and its three branches have a point near Tijuana and a
  week of opening hours.
- `GET /tenant` says whether the client portal is open.
- A menu icon, `globe-alt`.

### Changed

- The root of a workspace draws its published page when there is one. Before, it showed only the way in.
- Crawlers can read a workspace's root and its `/_nuxt/` assets.
- The workspace page's header folds into one row, with a menu on a phone.
- A section outside the settings page that is submitted unchanged no longer sends a request.

### Fixed

- A module's section of a workspace's page in the admin panel that throws no longer takes the other sections with it.
- Several editor details found in testing: a late save never overwrites a newer draft, a stale save never marks a reloaded draft as
  failed, adding or duplicating a block never reuses an id, a drag ends on Escape, and buttons that repeat have their own labels.
- The public page's language cookie, when malformed, counts as none.

### Upgrading

Run these after you merge `v0.11.0`:

```bash
pnpm install
cd backend
composer install
php artisan migrate
php artisan rbac:sync
```

- `composer install` picks up the new `mood-kit/public-page` package. `php artisan migrate` runs four migrations: the pages, their
  images, the admin's catalog tables and the platform's per-workspace switch.
- `php artisan rbac:sync` gives the new permissions to the workspaces that already exist. Without it, no one in an existing
  workspace sees the "Public page" menu entry.
- New env variable in `.env.example`: `PUBLIC_PAGE_MEDIA_PRESIGN` (default `false`). Set it to `true` only after the bucket has CORS,
  as for the logo; see [Storage](docs/configuration/storage.md).
- New scheduled command: `public-page:prune-media`, daily at 04:10 UTC. Nothing to do if your scheduler already runs
  `php artisan schedule:run`; see [Queues and the scheduler](docs/configuration/queues-and-scheduler.md).
- The package and its layer are optional. Remove `backend/packages/PublicPage` and `frontend/layers/public-page` and the root
  of a workspace shows core's way in again.

## [0.10.1] - 2026-11-20

### Fixed

- A form in a section outside the settings page no longer sends an empty `PATCH` when you press Enter with no changes.

## [0.10.0] - 2026-11-20

A redesign of the public screens and a landing for the root domain.

### Added

- A landing page on the root domain, in the new `marketing` layer: hero, logos, features, prices, questions and a closing call,
  with a site header and footer. Its sections, order and links live in one config file. The prices come from the plan catalog.
  How to change it is in [Edit the landing](docs/guides/edit-the-landing.md).
- `GET /plans`: a public, read-only list of the plans for sale, from the same catalog the platform admin edits. It is limited per
  address (`plans.public_reads_per_minute`, 600) and cached for 60 seconds. See [Plans](docs/packages/plans.md).
- Split sign-in and signup screens with a drawing of the product in the primary color, a logo slot, and the language switcher in
  the corner. The client portal's sign-in is split too, with a sample of what a client finds.
- Core components for the public screens: `MessageShell` (a screen that only says something, such as verify email or a dead
  link), `PublicPageShell` (a simple page outside the dashboard, used by the portal's account and the preference center), `TextLink`
  for links inside a sentence, and shared sample cards for the showcases.
- Terms and privacy as two documents with an index and a switch between them.

### Changed

- The waitlist is the landing's closing section, and a deactivated member lands on the sign-in page with a notice instead of a
  page of its own.
- The client portal, when closed, is shown as a message. A workspace that does not exist gets a 404 in its own brand, and the
  public pages have an `h1`.
- The kit's date fields in clients take a placeholder in the member's language.
- The public chrome has no shadows. `AuthShell` no longer has a centered card mode.

### Fixed

- The brand plugin leaves a missing file a plain 404 and reads the failed address from the error correctly.

### Upgrading

- Run `pnpm install`: the `marketing` layer is a new workspace package.
- No migrations and no new env variables. `plans.public_reads_per_minute` is a new config key with a default; change it in
  `backend/config/plans.php` only if your frontend server asks `GET /plans` from one address more than 600 times a minute.
- If you edited `AuthShell`, the login or signup pages or the old landing, merge with care: those files changed.

## [0.9.0] - 2026-11-19

The first release with the real kit. The earlier tags (`v0.0.1`, `v0.0.2`) held only the scaffolding. This is an overview of what
0.9.0 contains, not a list of its changes.

### Added

- Multi-tenancy: workspaces on subdomains, a tenant middleware, Postgres row-level security and tenant-aware queues. See
  [Tenancy](docs/packages/tenancy.md) and [Multi-tenancy](docs/concepts/multi-tenancy.md).
- Sign-in: login, password reset, switching between workspaces, captcha and `GET /me`. See [Auth](docs/packages/auth.md).
- Roles and permissions: permissions declared in code, roles per workspace, role templates and the menu each person sees. See
  [Rbac](docs/packages/rbac.md) and [Add a permission and a menu entry](docs/guides/add-a-permission-and-menu-entry.md).
- An append-only audit trail. See [Audit](docs/packages/audit.md).
- Signup: create a workspace from the root domain, with a waitlist and invitations. See [Signup](docs/packages/signup.md) and
  [Control who signs up](docs/guides/control-who-signs-up.md).
- Settings: a workspace's identity, localization, brand and logo, its history and each member's theme. See
  [Settings](docs/packages/settings.md).
- Plans and quotas: plans, subscriptions, limits and feature flags. See [Plans](docs/packages/plans.md) and
  [Add a quota or a feature flag](docs/guides/add-a-quota-or-feature.md).
- Billing through Stripe: the pricing grid, checkout, the webhook and the Customer Portal. See
  [Billing](docs/packages/billing.md) and [Stripe](docs/configuration/stripe.md).
- Notifications: event types, templates, deliveries, bounces and an in-app inbox with live updates. See
  [Notifications](docs/packages/notifications.md) and [Send a notification](docs/guides/send-a-notification.md).
- Onboarding: the steps of a new workspace, a wizard, a checklist and workspace templates. See
  [Onboarding](docs/packages/onboarding.md).
- Team: a workspace's people, their invitations, working hours and skills. See [Team](docs/packages/team.md).
- Branches: places on the map, opening hours and the people of each. See [Branches](docs/packages/branches.md) and
  [Scope data by branch](docs/guides/scope-data-by-branch.md).
- Clients and the client portal: tags, duplicates and merging, activity, CSV import and export, and privacy rights. See
  [Clients](docs/packages/clients.md) and [Add a portal section](docs/guides/add-a-portal-section.md).
- Geocoding: addresses and places for the location picker, through the provider you configure. See
  [Geocoding](docs/packages/geocoding.md) and [Maps and geocoding](docs/configuration/maps.md).
- Global search (`Cmd+K`), with sources each package declares. See [Search](docs/packages/search.md).
- The dashboard's home: cards that each package declares. See [Dashboard](docs/packages/dashboard.md) and
  [Add a dashboard widget](docs/guides/add-a-dashboard-widget.md).
- The platform admin on its own host: super admins, workspaces across tenants, the waitlist, flags and the plan catalog. See
  [Platform](docs/packages/platform.md) and [The admin host](docs/configuration/admin-host.md).
- Support: the response envelope, the error contract, request locale and secret scrubbing for Sentry. See
  [Support](docs/packages/support.md) and [Errors and the API](docs/concepts/errors-and-api.md).
- Guides for extending each part, starting with [Build a module: the checklist](docs/guides/build-a-module.md).
