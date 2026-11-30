# Frontend

The Nuxt 4 app in `frontend/`, built on [mood-ui](https://mood-ui.com). This page covers what a layer may
use, how to call the API, how layers share the session, the design rules and i18n. The layers of each
package are documented with it: [Tenancy](packages/tenancy.md#the-tenancy-layer),
[Auth](packages/auth.md#the-auth-layer), [Rbac](packages/rbac.md#the-dashboard-layer),
[Signup](packages/signup.md#the-signup-layer), [Settings](packages/settings.md#the-settings-layer),
[Plans](packages/plans.md#the-plans-layer), [Notifications](packages/notifications.md#the-notifications-layer),
[Team](packages/team.md#the-team-layer) (the team, a member's page and `/join`),
[Branches](packages/branches.md#the-branches-layer) (the branches, a branch's page with its map, hours and people),
[Clients](packages/clients.md#the-clients-layer) (the clients, their tags, imports and exports),
[Search](packages/search.md#the-search-layer) (the palette in the top bar, `Cmd+K`, and a sheet on a phone) and
[Platform](packages/platform.md#the-platform-layer) (the admin's panel on its own host).

## Commands

From the repo root:

| Command | Does |
| ------- | ---- |
| `pnpm --filter ./frontend dev` | dev server on http://localhost:3000 |
| `pnpm --filter ./frontend build` | production build in `frontend/.output` |
| `pnpm --filter ./frontend lint` | `nuxt prepare`, then ESLint. `lint:fix` applies fixes. |
| `pnpm --filter ./frontend typecheck` | `nuxt typecheck` |
| `pnpm --filter ./frontend test` | Vitest |
| `pnpm --filter ./frontend check` | lint, typecheck, Vitest with coverage, build, Playwright |

`build`, `dev`, `generate` and `preview` pass `--dotenv ../.env`, so Nuxt reads the root `.env`. Always lint
through `lint` or `lint:fix`: they run `nuxt prepare` first, and the cross-layer rule fails without the type
files it writes to `.nuxt/`. The repo root has no ESLint installed; the frontend's own binary, run from the
root, finds `frontend/eslint.config.mjs` and works, but skips that `nuxt prepare` step.

## Runtime settings

All are public runtime config, so an environment variable overrides them when the built server starts.

| Env | Default | Read by |
| --- | ------- | ------- |
| `NUXT_PUBLIC_API_BASE_URL` | `http://localhost:8000/api/v1` | `useApi`. Must end in `/api/v1`. |
| `NUXT_PUBLIC_TENANCY_ROOT_DOMAIN` | `localhost` | `useRootDomain()` (core), which every layer reads it through. Must equal the backend's `TENANCY_ROOT_DOMAIN`. |
| `NUXT_PUBLIC_TURNSTILE_SITE_KEY` | empty | `useCaptcha`. Empty shows no captcha widget. |
| `NUXT_PUBLIC_PLATFORM_NAME` | `Mood Kit` | `usePlatformName()`: headers, footers, page titles, until the platform's brand (`GET /platform/public`) names it |
| `NUXT_PUBLIC_PLATFORM_HOST` | `admin.localhost` | `usePlatformHost()` (core): the admin's host, where the platform layer serves its panel and nothing else, and which the tenancy layer never takes for a workspace. Keep it like the backend's `PLATFORM_HOST` ([The admin host](configuration/admin-host.md)). |
| `NUXT_PUBLIC_SIGNUP_TERMS_URL` | `/terms` | the signup form's terms link |
| `NUXT_PUBLIC_SIGNUP_PRIVACY_URL` | `/privacy` | the signup form's privacy link |
| `NUXT_PUBLIC_MAP_STYLE_URL`, `NUXT_PUBLIC_MAP_TILES_URL`, `NUXT_PUBLIC_MAP_ATTRIBUTION` | empty; OpenStreetMap's tiles; `© OpenStreetMap contributors` | `runtimeConfig.public.map`: the location picker's map (core's `mapStyle()`). See [Maps](configuration/maps.md#the-map). |
| `NUXT_PUBLIC_TOURS_AUTO_START` | `true` | `runtimeConfig.public.tours.autoStart`: whether a page's guided tour starts by itself the first time (core's `KitTour`). `false` keeps the tours for "Tour of this page" only. See [Add a guided tour](guides/add-a-tour.md). |

Four more are server-only: `NUXT_SECURITY_ASSETS_URL` and `NUXT_SECURITY_ASSETS_UPLOAD_URL`, the bucket's addresses,
`NUXT_SECURITY_REALTIME_URL`, Reverb's websocket (see [Realtime](configuration/realtime.md)), which the Content
Security Policy allows (`connect-src`), and `NUXT_SECURITY_MAP_ORIGINS`, more origins the map's style loads from. The
map's style and tile origins go in `contentSecurityPolicy()` through `mapOriginsOf()` (`connect-src` and `img-src`, never
on the admin's host). The security headers are listed in
[Production](configuration/production.md#security-headers). The pages of a workspace may frame their own origin (`frame-src 'self'`),
and only a route whose rule sends `X-Frame-Options: SAMEORIGIN` can be framed, by its own origin alone (`frame-ancestors 'self'`): today
that is the public page's preview. The admin's host frames nothing of its own.

`robots.txt` and `sitemap.xml` build their addresses from `NUXT_PUBLIC_TENANCY_ROOT_DOMAIN` and the scheme
and port of the request, so the frontend has no site URL setting of its own. A workspace's host lets crawlers read
its root and its published pages (`Allow: /$`, `Allow: /<slug>$` for each page, `Allow: /_nuxt/` for its scripts and styles,
`Disallow: /`) and lists them in its `sitemap.xml`; a workspace that publishes nothing allows its root alone and has no sitemap. The
pages come from the Nitro hook `kit:workspace:pages` below, and a path that is not `/` or `/<slug>` is dropped. On the admin's host `robots.txt` is
`Disallow: /` and there is no sitemap, and every page it renders carries `X-Robots-Tag: noindex, nofollow` and a narrower
Content Security Policy (see [Production](configuration/production.md#security-headers)).

## Layers

Each layer is a directory in `frontend/layers/<name>` with a `nuxt.config.ts`, a `package.json`, its source
in `app/` and its tests in `tests/*.test.ts`. Nuxt reads these folders of `app/`: `components/`,
`composables/`, `utils/` and `stores/` (auto-imported), `pages/`, `layouts/` (core has `auth` and `site`, dashboard has `dashboard`, onboarding has `onboarding`, platform has `platform`), `middleware/` (route middleware; a `.global` one runs on every page), and `plugins/` (run at
start-up, where a layer listens to the `kit:*` hooks). `services/` (the API calls) and `types/` (TypeScript
types) are the kit's own conventions, imported by path.

Import rules, enforced by ESLint:

- A layer imports from itself and from `core`, never from another layer or from `frontend/app`.
- `core` imports from no layer.
- Auto-imported components, composables, stores and utils are used only from your own layer or `core`
  (`mood-kit/no-cross-layer-auto-import`).

A layer whose folder has a dash keeps its messages under the folder's name with underscores (`public-page` becomes
`public_page`).

When two layers define the same file or auto-imported name, one silently wins (the app first, then layers
in reverse alphabetical order), so keep names unique across layers.

To add a layer, copy the `nuxt.config.ts` and `package.json` of `layers/core`, rename the package, run
`pnpm install` at the repo root and commit the new `frontend/layers/<name>: {}` entry in `pnpm-lock.yaml`. A
layer that imports `vue-router` lists it in its own `package.json`, with the version Nuxt uses.

### Custom hosts

A workspace can be served at its own domain (see [Custom domains](configuration/custom-domains.md)); the `domains` layer
([Domains](packages/domains.md#the-frontend-layer)) makes that work and no other layer knows about it. A Nitro middleware asks the
backend which workspace a host that is neither the root domain, a subdomain nor the admin's is (`GET /domains/lookup`), writes it on
the event for `robots.txt` and the sitemap, and answers an alias 301 to its primary. A plugin fills `useCustomHostState()` before the
tenancy layer reads the host, so the rest of the app sees a workspace host. The subdomain of a workspace that has a primary host
answers 301 for its public routes on the server, and moves its panel in the browser, through a handoff when someone is signed in.
Build every address of a workspace with `workspaceUrl()` and the primary origin, never by hand.

## Calling the API

Only code in a `services/` folder calls the API, and a view uses a service only inline inside one of the
managed composables of `core`. ESLint (`mood-kit/no-unmanaged-service-call`) reports `$fetch`, `useApi`,
`useFetch` and `useLazyFetch` anywhere else, and any reference to a service outside those composables.

```ts
// layers/billing/app/services/invoices.ts
import type { Invoice } from "../types/invoices";

// The base URL already ends in /api/v1.
export function listInvoices() {
  return useApi().request<Invoice[]>("/invoices");
}

export function sendInvoice(id: string) {
  return useApi().request<Invoice>(`/invoices/${id}/send`, { method: "POST", retry: false });
}
```

```vue
<!-- layers/billing/app/pages/dashboard/invoices/index.vue -->
<script setup lang="ts">
import { listInvoices, sendInvoice } from "../../../services/invoices";

definePageMeta({ layout: "dashboard", auth: "required", permission: "invoices.view" });

const { t } = useI18n();
const { data, status, error, hasLoaded, execute } = useAsyncState(async () => (await listInvoices()).data);
const send = useAction((id: string) => sendInvoice(id), { successMessage: t("billing.invoices.sent") });
</script>

<template>
  <AsyncBoundary :status="status" :error="error" :loaded="hasLoaded" :empty="data?.length === 0" @retry="execute()">
    <!-- the list, with a button that calls send.run(invoice.id) -->
  </AsyncBoundary>
</template>
```

A file the API sends as it is (a CSV) comes through `useApi().download(path, options)`: it resolves to the `Blob`,
never retries, and allows 120 seconds instead of 15. A refusal still comes as an `ApiRequestError` with its envelope
(read out of the file the error came as). Like any service, call it inside `useAction`; the page then saves the file
with core's `saveBlob(blob, name)`, under a name it chooses (CORS hides `Content-Disposition`).

```ts
export function exportClients(query: Record<string, unknown>) {
  return useApi().download("/clients/export", { query });
}
// in the view: useAction(async () => saveBlob(await exportClients(query), "clients.csv"))
```

| Composable | For |
| ---------- | --- |
| `useAsyncState(fetcher)` | one value: `data`, `status`, `error`, `hasLoaded`, `execute` |
| `useListQuery(fetcher, { pageKey })` | a list paginated by page number (`ApiResponse::paginated`), one page at a time: `page`, `perPage`, `total`, `lastPage`, `goTo`, `next`, `previous`, `setPerPage`, `reload` (the page on screen again) and `reset` (back to page 1, for a change of filter or search). The page is the URL's `?page=2` (`pageKey` names it for a second list on one page), so it survives a reload and the back button. The fetcher gets `{ page, perPage }`, which `pageQuery()` turns into the query. Under it goes core's `ListPagination` |
| `useFormSubmit({ form, submit, onSuccess })` | a vee-validate form: field errors land on inputs, the rest in `formError` |
| `useAction(action, { successMessage, onSuccess, failureMessage, onFailure })` | a one-off action (delete, resend): `successMessage` is its success toast, shown after `onSuccess` (never a `toast.success` of your own), or a function of the result that words it, or returns `null` for a result that is no plain success (the plan editor's save that Stripe did not take warns in `onSuccess` instead); failures become a toast, in the backend's words unless `failureMessage(view)` words that failure itself, or returns `null` for one the screen shows itself (no toast); `onFailure(view)` runs after the toast (load again after a conflict, open the dialog that shows it) |

Rules that keep every failure visible:

- Never `try/catch` inside the callback, and never `catch {}`: the composable shows the failure. Every
  failed request shows a message.
- Show load, error, empty and content states with `<AsyncBoundary>`. Its loading block shows on the first
  load only; a reload keeps the content on screen, marked `aria-busy`. `#loading`, `#error` (with
  `{ error, retry }`) and `#empty` slots replace the defaults.
- Put `<ListPagination :list="list" />` (core) at the foot of a list read with `useListQuery`: mood-ui's `TablePagination` as it comes (range, page size, first, previous, next and last), in the language of mood-ui's provider, shown once the list has rows; on a phone (below `sm`) it keeps one line (range, previous, "Page 1 of 3", next: mood-ui's `hide-edge-buttons` and `hide-page-size`). A page or a size picked goes to the list's `goTo` / `setPerPage`.
- Show form-level errors with `<FormErrorBanner :message="formError">`. Every feedback message of the kit (it, AsyncBoundary's
  error, the notices) is mood-ui's `Banner` in its `subtle` variant with no `radius` and no `full-width`, so it takes the corners
  the app draws; never a `<p>` or a `div` with rounded and tinted classes of its own.
- To veil content that is reloading, put `<LoadingOverlay />` inside a `relative` parent. A mood-ui `Table` shows its
  own loader instead (`:loading="!list.hasLoaded.value || list.isReloading.value"`), and its `AsyncBoundary` takes
  `table-loader`, so the table is drawn from the first load.
- A request cancelled through its `signal` throws `request.aborted`, and the composables stay silent. In code
  of your own, check it with `isAbortedRequest(error)`.
- A request has 15 seconds, retries included; pass `timeout` (milliseconds) to `request()` for a call that
  is slow on purpose.
- `useAsyncState` and `useListQuery` load in the browser only: the server renders them as loading.

**A call of the client portal** passes `session: "portal"` (to `request()` or `download()`): core sends the portal's token
(`usePortalToken()`, which the clients layer writes) and never the member's, not even when the portal has none (the
sign-in calls), and drops an `Authorization` header of the caller's. A browser may hold both sessions on one workspace's
address (a member who is also a client); they never mix. A 401 of such a call goes to `kit:portal:unauthenticated`, never to
`kit:api:unauthenticated`, so a client's expired session never signs the member out. A call without `session` (or with
`"member"`) carries the member's token and never the portal's.

```ts
// layers/clients/app/services/portal.ts
import type { PortalAccount } from "../types/portal";

export function loadPortalAccount() {
  return useApi().request<PortalAccount>("/portal/me", { session: "portal" });
}
```

[Errors and the API](concepts/errors-and-api.md#on-the-frontend) lists the error codes and fallback messages.

## Sharing between layers

Layers share nothing but `core`. What two layers need lives in `core` as state; what one layer needs
another to do is asked through a hook declared in `core` and answered by the layer that owns it.

**State in `core`**, written by the layer that owns each key of `GET /me` (auth, rbac, settings), by tenancy (`GET /tenant`)
and, for the last three, by the settings layer when something is saved:

| Composable | Holds |
| ---------- | ----- |
| `useSession()` | `status` (`idle`, `loading`, `ready`), `name`, `email`, `locale`, `avatarUrl` (the person's photo, null without one), `workspace`, `workspaces`, `roles` |
| `usePermissionsState()` / `usePermissions()` | the permission names from `GET /me`; `can`, `canAny`, `canAll` |
| `useApiToken()` | the login token |
| `usePortalToken()` | the client portal's session token, written by the clients layer; sent only on a call with `session: "portal"` |
| `useTenantSlugState()` | the workspace slug of the host |
| `useCustomHostState()` | the workspace a custom host (`salon.com`) was looked up as, `{ slug, host, origin }`, written by the domains layer before anything reads the host; null on every other host |
| `useWorkspacePrimaryState()` | the current workspace's primary origin (`https://salon.com`) that every address of it is built with: `null` when it has none, `undefined` until the workspace loads (the tenancy layer writes it from `GET /tenant`'s `primaryUrl`) |
| `useSignInMethodsState()` | the ways the workspace of this host offers its team, from `GET /tenant`'s `signIn` (the tenancy layer fills it), `{ key, kind, ...public }[]`; null while only the password is offered, which is the sign-in screen as it always was |
| `useWorkspaceBrand()` (`kit:brand`) | the workspace's `primaryColor` (`#rrggbb`, or `default` for black and white), `logoUrl` and `logoDarkUrl` (its logo for dark backgrounds, or null); null on a screen with no workspace |
| `useWorkspaceLocalization()` (`kit:localization`) | the workspace's `timezone`, `locale` and `currency` from `GET /me`; null signed out |
| `useUserTheme()` (`kit:theme`) | the person's `colorMode` and `radius` from `GET /me`; null until the session says (`DEFAULT_THEME` is what the API answers for someone who never chose) |
| `usePlatformPublic()` (`kit:platform`) | the platform's `name`, `logoUrl`, `logoDarkUrl` (its logo for dark backgrounds, if any), `primaryColor` (`#rrggbb` or `default`), `accessMode` (`open`, `waitlist`, `closed`), `colorMode` (the default color mode: `light`, `dark` or `system`) and `radius` (the corners) from the public `GET /platform/public`, filled by the platform layer on the root domain and the admin's host; null on a workspace's host, or until it loads |
| `usePlatformFlags()` / `usePlatformFlag(slug)` (`kit:platform-flags`) | the platform flags of the workspace from `GET /me` (`platformFlags`), filled by the platform layer and emptied with the session; `usePlatformFlag(slug)` is a computed that is off for a flag the map does not name |
| `useImpersonationState()` (`kit:impersonation`) | who from the platform is acting as the person in this session (`by.name`, `endsAt`), from `GET /me` (`impersonation`); null for a session of their own. Filled by the auth layer, emptied with the session. `useImpersonationGate()` gives `{ blocked, tooltip }` for a control such a session may not use: disable it and show the tooltip, as with `usePlanGate()` |
| `usePlanContext()` (`kit:plan`) | the workspace's plan from `GET /me` (`plan`): `slug`, `name`, `tier`, `status` (`trialing`, `active`, `past_due`, `cancelled`, or null with no subscription), `managedBy`, `trialEndsAt`, `currentPeriodEnd`, the `features` it includes and each quota's `limit` (null: none) and `used` (null until loaded); null until the session says, or with no Plans package |
| `useCurrentBranch()` (`kit:branch`) | the branch the person works at, from `GET /me` (`branch`) and `GET`/`PUT /me/branch`: `inUse` (the workspace has two active branches or more), `mode` (`workspace`: nothing follows a branch; `all`; `branch`; `none`: no branch the person may see), `current` (`{ id, name }`, only in `branch`), `canChooseAll` and the `choices` they may switch to, by name. Filled by the branches layer and emptied with the session; null with no Branches package. `branchKey(state)` is the mode and the branch as one text, and `useBranchReload(reload)` calls `reload` each time it changes (not when the session first says), for a list whose API follows the branch. The frontend never sends the branch: the server reads the person's choice on every request |

The brand comes from the public `GET /tenant` as soon as a workspace's host loads, so its sign-in screens
already wear it (`AuthShell` shows the logo, the submit button takes the color), and from `GET /me` once
someone signs in. Ending the session forgets the theme and the localization; the brand stays, since it is the
workspace's and public. `app.vue` hands ModoProvider the primary palette of the brand (`brandPalette()`) and
the person's radius; core's `user-theme` plugin applies their color mode.

The dashboard's top bar names the workspace: its logo when it has one, then its name from the session (`useSession().workspace`),
cut with an ellipsis when it does not fit, so the bar keeps one line on a phone. Saving a new name in settings loads the
session again, and the bar follows; after a switch, the other workspace's session names it. The platform's name
(`usePlatformName()`) stands in only where there is no workspace: the platform's brand once the platform layer has
loaded it (`usePlatformPublic()`), else `NUXT_PUBLIC_PLATFORM_NAME`.

`usePlatformHost()` says whether the page is on the admin's host (`isPlatformHost`), its `host` and `label` (`admin`), and
builds an address there (`urlOf('/platform')`), with the page's scheme and port.

`phoneText(phone)` (`phone-text.ts`) writes a phone the API keeps in E.164 to be read: `+526641234567` is
`+52 664 123 4567`, the calling code apart and the rest in groups (a simple rule by length, not a country's own plan).
Anything that is not E.164 comes back as it was. Show a phone with it; a form keeps mood-ui's `PhoneInput`.

A form with `PhoneInput` (`format="e164"`) keeps the field's own value in its draft as it is typed, and gives the field its
flag with `usePhoneCountry(phone, address)`: the number's own calling code (a `+1` number under a Mexican address keeps
`+1`), the address's country while there is no number. `phoneOrNone(phone)` (`phone-country.ts`) turns what an emptied field
gives, its calling code alone (`+52`), into no phone; use it where the body is built and where changes are compared, never
on the field's value while it is typed, or mood-ui empties the field under the person's fingers. `phone-country.ts` holds
the calling codes of mood-ui 0.14.1's `PhoneInput`, which mood-ui does not export: check the list again on every mood-ui
upgrade. Until then, a flag of a calling code the list does not know stays as the person chose it, but its bare calling code
is not taken as no phone.

`brandPalette(color)` derives mood-ui's palette from a `#rrggbb`. For `default` it reads the monochrome
tokens `--brand-mono-50` to `--brand-mono-950` in `main.css`: mood-ui uses shade 600 as the primary on a
light page and 400 on a dark one, so the one palette is black in light mode and white in dark mode, also in a
subtree scoped to light. A screen with no workspace (the root domain: its home, signup, finding a workspace; the
admin's host) takes the platform's color when it chose one (`usePlatformPublic().primaryColor`), and otherwise gets no
palette and keeps mood-ui's own primary. The corners follow the same rule: `useAppRadius()` (what `app.vue` hands `ModoProvider`) is the signed-in person's own, else the
platform's on its own screens (`usePlatformPublic().radius`), else mood-ui's. `usePublicShape()` gives the public screens (the landing, signup and sign in), which draw cards at `large` and buttons at `full`, the platform's chosen corners instead, once one is chosen (`radius` is null until then). The platform's default color mode is applied by
the platform layer's `platform-appearance` plugin only when the visitor has saved no mode of their own in that browser. `app.vue` gives `ModoProvider` no `theme`, since the provider saves any it is given as the visitor's choice: core's `ModoThemeSync` tells it the mode instead. Core's
`ColorModePicker` and `RadiusPicker` are the cards both the profile's appearance page and the admin's settings use.
`useBrandPalette()` is what `app.vue` uses. The default brand's palette is a constant (`MONOCHROME_PALETTE`, equal to
`main.css`'s tokens, which a test keeps in step), so it is the same on the server and in the browser.

**The brand is rendered on the server.** `useBrandTokensHead()` (called by `app.vue` and `error.vue`) puts one
`<style>` in `<head>` with `brandTokensCss(color)`: the workspace's color, else the platform's on a screen with no workspace.
It writes `--primary`, `--primary-hover`, `--primary-active`, `--primary-subtle`, `--primary-foreground` and
`--modo-primary-*`, with the same values ModoProvider writes later (a test mounts ModoProvider and compares), so nothing
jumps when the page hydrates. The selector is `:root:root, :root [data-modo-theme]`, which outweighs mood-ui's own `.dark` and
scoped `[data-modo-theme]` blocks wherever the stylesheet falls. Only `#rrggbb` or `default` reach it: anything else gives no
CSS. The inline style is allowed by the Content Security Policy (`style-src 'unsafe-inline'`), unchanged. Only pages the
server renders carry it (a workspace's public page and home, the landing, the error page). The pages with `browserOnlyRule()`
(sign-in, signup, dashboards, admin) are drawn in the browser and the server sends an empty shell, so the head tag would only
come after the app loaded its data (a flash of mood-ui's blue). Core's `brand-shell` Nitro plugin (`render:html`) therefore
adds the same `<style>` (`data-brand-shell`, same `brandTokensCss()` output and selector) to the head of those shells, for the
host of the request. It asks two hooks: `kit:brand:workspace` (tenancy answers on a workspace's host, from the public
`GET /tenant`) and, when the host is no workspace's, `kit:brand:platform` (platform answers, from `GET /platform/public`). Each
wait is 1.5 seconds with no retry; an unknown host, a failure or a slow API leaves the shell without the style and the page
loads as before. Nothing but the validated color reaches the HTML. The answer is cached per host for 30 seconds (5 when nothing
was found; at most 500 hosts), so a color the owner just changed shows in the first paint of a shell after that long at worst:
the browser applies the fresh one once it has loaded. `NUXT_BRAND_SHELL_TTL_MS` sets the 30 seconds (0: no cache).

The `--brand-mono-*` scale is not monotonic (400 is the lightest, 200 is darker than 300, 900 equals 600): it is built
for mood-ui's per-mode shades, not to run light to dark. On a workspace on the default brand, a fixed `tenant-<shade>`
utility does not give the shade its number suggests; use mood-ui's semantic tokens (`bg-primary`,
`text-primary-foreground`, `bg-primary-subtle`) for anything that follows the brand.

**A public demo** (`DEMO_MODE`, [Run a public demo](guides/run-a-public-demo.md)) is core's `useDemo()` state, null on a real
install: the tenancy layer fills it from `GET /tenant` and the platform layer from `GET /platform/public`. Core's `DemoBanner` (the
reset's hour, in the dashboard's banners and above the admin's pages) and `DemoCredentials` (the shared account on the sign-in
screens, with a button that fills the form) draw from it and render nothing otherwise. The password is the API's, never in the frontend.

**Hooks**, declared in `layers/core/app/composables/` next to what they serve: `useSession.ts` (`kit:auth:*`,
`kit:session:me`),
`useApi.ts` (`kit:api:unauthenticated`, `kit:portal:unauthenticated`), `useSettingsSections.ts` (`kit:settings:sections`),
`useProfileMenuLinks.ts` (`kit:profile-menu:links`), `useProfileSections.ts` (`kit:profile:sections`),
`usePlanContext.ts` (`kit:plan:load-usage`), `useDashboardBanners.ts` (`kit:dashboard:banners`), `useDashboardFloating.ts` (`kit:dashboard:floating`),
`useClientTabs.ts` (`kit:clients:tabs`), `usePortalSections.ts` (`kit:portal:sections`),
`useSubscriptionSections.ts` (`kit:subscription:sections`: a layer pushes `{ id, order, component }` for a section of
the Subscription page, drawn under the plan's summary; the billing layer's plans and payments) and
`useOnboardingSteps.ts` (`kit:onboarding:steps`), `useTopbarItems.ts` (`kit:topbar:items`), `usePlatformTopbarItems.ts` (`kit:platform:topbar:items`),
`useSidebarTopItems.ts` (`kit:sidebar:top`), `useSearchShortcuts.ts` (`kit:search:shortcuts`), `useSearchCommands.ts` (`kit:search:commands`), `useTourRegistry.ts` (`kit:tours`),
`useTeamMemberSections.ts` (`kit:team:member-sections`), `useRecordRelated.ts` (`kit:record:related`), `usePlatformWorkspaceSections.ts` (`kit:platform:workspace-sections`), `usePlatformOverviewSections.ts` (`kit:platform:overview-sections`), `useDashboardWidgets.ts` (`kit:dashboard:widgets`), `useTopbarActions.ts` (`kit:topbar:actions`) and `useMapAdapter.ts` (`kit:map:adapter`) and `useWorkspaceHome.ts` (`kit:workspace:home`), and the Nitro hooks of `server/` (`kit:workspace:pages`, `kit:csp:frames`):

| Hook | Called by | Meaning |
| ---- | --------- | ------- |
| `kit:api:unauthenticated` | `useApi`, on any 401 in the browser of a member's call | the auth layer ends the session only when the code is `auth.unauthenticated` and the request carried the session's own token (`{ token }`, second argument) |
| `kit:portal:unauthenticated` | `useApi`, on any 401 in the browser of a call with `session: "portal"` | the client's portal session is over: the clients layer sends the client back to sign in. The member's session is left alone. |
| `kit:session:me` | the auth layer, with the whole of `GET /me` | each layer reads the keys its package adds to `/me` into the state it owns in core. Runs before the session is `ready`. |
| `kit:auth:logout` | the auth layer | a session ended (logout, expired token, password reset, a handoff replacing it). Clear what your store keeps for the user here. |
| `kit:auth:sign-out` | any layer | ask auth to sign out |
| `kit:auth:switch-workspace` | any layer, with a slug | ask auth to open another workspace, signed in |
| `kit:auth:save-locale` | `useChangeLocale` | ask auth to save the language on the user |
| `kit:auth:refresh-session` | any layer | what the person may do may have changed; ask auth to reload the session |
| `kit:settings:sections` | the settings page, with an array | each layer pushes `{ group, component }` for the settings group it edits (`collectSettingsSections()` gathers them) |
| `kit:profile-menu:links` | the profile menu, with an array | each layer pushes `{ id, label, icon, to }` for a page of the person's own (`label` is an i18n key; `collectProfileMenuLinks()` gathers them). The auth layer adds "My profile". |
| `kit:sign-in:methods` | the sign-in screen's chooser, with an array | a layer pushes `{ kind, order, place, component }` for the way of signing in of a `kind` (`place`: `above` the email, `email` beside "Continue with password", `below` the form); the component gets `methods` (the offered ones of its kind) and, at `email`, `email` and `valid`. `collectSignInMethodEntries()` gathers them by order. The auth layer registers the code by email. |
| `kit:two-factor:factors` | the second step (`/auth/continue` and the admin's sign-in), with an array | a layer pushes `{ factor, order, component }` for a second factor beyond the code and the recovery code (a passkey); the component gets `step` and `origin` (`"workspace"` or `"platform"`) and emits `answered(answer)`; `collectTwoFactorFactors()` returns them by order. |
| `kit:sign-in:steps` | `/auth/continue`, with an array | a layer pushes `{ kind, component }` for a step a sign-in must pass before its session (two-factor); `findSignInStep(kind)` returns the first. |
| `kit:security:sections` | My profile, Security, with an array | a layer pushes `{ id, order, component }` for a section of that page, after the password card; `collectSecuritySections()` gathers them. |
| `kit:profile:sections` | My profile, with an array | a layer pushes `{ id, order, component }` for a section of My profile; the page draws them after its own cards, by order (then id). `collectProfileSections()` gathers them. |
| `kit:plan:load-usage` | `usePlanGate`, once, for a gate on a limited quota whose use is not known | the plans layer loads what the workspace uses of each quota into `usePlanContext()`; a failure is thrown to the caller |
| `kit:dashboard:banners` | the dashboard layout, with an array, when it mounts | a layer pushes `{ id, order, component }` for a banner above every dashboard page (the plans layer's past-due notice, the onboarding layer's checklist); each draws itself only when it has something to say. `collectDashboardBanners()` gathers them, by order (then id). |
| `kit:dashboard:floating` | the dashboard layout, with an array, when it mounts | a layer pushes `{ id, order, component }` for something that floats over every dashboard page (a chat button, a help widget). It is drawn after the frame, outside the page's scroll, so a fixed button stays at the corner of the window; the component places itself (a `Teleport` to `body`, `fixed`). `collectDashboardFloating()` gathers them, by order (then id). |
| `kit:clients:tabs` | a client's page (the clients layer's), with an array, when it mounts | a layer pushes `{ id, order, labelKey, component }` for a tab of the page; the clients layer's own are Profile (10) and Activity (20), a module's from 50 (a client's appointments). The component gets the prop `clientId` (string); `labelKey` is a message key of the layer that brings it; `readOnly: true` marks a tab with nothing to save (the Activity), on which the page shows no action bar. `collectClientTabs()` gathers them, by order (then id). |
| `kit:portal:sections` | the client portal's account page (the clients layer's), with an array | a layer pushes `{ id, order, component }` for a section of the portal, its `id` the section's key as `GET /portal/me` lists it (`spa.visits`). The page draws only the sections the API listed for the client, in the API's order, each under the API's label; the component gets no props. `collectPortalSections()` gathers them, by order (then id). See [Add a portal section](guides/add-a-portal-section.md#3-draw-it). |
| `kit:subscription:sections` | the Subscription page, with an array, when it mounts | a layer pushes `{ id, order, component }` for a section drawn under the plan's summary (the billing layer's plans and payments, see [Billing](packages/billing.md#the-billing-layer)). `collectSubscriptionSections()` gathers them, by order (then id). |
| `kit:topbar:items` | the dashboard's top bar, with an array, when it mounts | a layer pushes `{ id, order, component }` for something of the dashboard's top bar, before the profile menu (the search at order 5, the dashboard's Create menu at 8, the notifications layer's bell at 10). `collectTopbarItems()` gathers them, by order (then id). |
| `kit:platform:topbar:items` | the admin's top bar (the platform layer's), with an array, when it mounts | a layer pushes `{ id, order, component }` for something of the admin's top bar, before Sign out (the search layer's palette at order 5, the notifications layer's bell at 10). `collectPlatformTopbarItems()` gathers them, by order (then id). The dashboard's `kit:topbar:items` is never drawn there, nor this one in the dashboard. |
| `kit:topbar:actions` | the top bar's Create menu, with an array, when it mounts | a layer pushes `{ id, order, labelKey, icon, to, permission, quota?, offWhileImpersonating? }` for something people may create from the top bar (`labelKey` a message key of the layer, `icon` a component, `to` a path of the app). `collectTopbarActions()` gathers them by order (then id) and keeps only those whose `permission` the person has (`collectTopbarActions({ everyone: true })` keeps all of them, for a role's dashboard, where each member sees only the ones they may use); the page itself still checks the plan. `quota` names the plan quota the action uses (`members`, `branches`, `clients`): while it is full the menu shows the action disabled, with the plan's tooltip (core's `usePlanGate`). `offWhileImpersonating: true` (every create) leaves it out while a super admin acts as the person, since the API refuses it; with none left the menu is not drawn. |
| `kit:dashboard:widgets` | the dashboard's home, with an array, when it mounts | a layer pushes `{ key, component }` for a widget of the home, `key` being the widget's key as `GET /dashboard` lists it (`clients.recent`). The component gets the prop `widget` (`DashboardWidgetView`: `key`, `label`, `size`, `data`, `failed`, and `id`, `w`, `h` of its layout item) and, if it declares them, `width` and `height` and draws in core's `DashboardWidgetCard`. An entry may add, all optional, what the widget's other views keep of its card (the line, area, bars, donut and list, drawn from the series without the component): `icon`, `to` with `linkTooltip` (the link to its page), `note(data)` (the line under the figure) and `caption(data)` (what the series counts, "Joined in the last 30 days"), each answering in the person's language or null; an entry without them draws those views with the label and the figure. `collectDashboardWidgets()` gathers the components by key and `collectDashboardWidgetEntries()` the entries, the first of a key winning. |
| `kit:search:shortcuts` | the search palette, with an array, as it opens | a layer pushes `{ id, label, icon, to }` for a page the palette offers under "Pages" (`label` already translated, `icon` a Heroicons outline name as the menu's, `to` a path of the app). The dashboard layer answers with the menu entries it already loaded, with no request of its own, and the platform layer with the admin's, for the admin's palette. `collectSearchShortcuts()` gathers them in the order pushed, each id once. |
| `kit:menu:reload` | the dashboard, with no argument | a layer says that what the menu lists depends on changed (the public page editor, when the page gains or loses its contact form: the inbox is in the menu only with one); the dashboard asks `GET /menu` again if it had loaded it and someone is signed in. |
| `kit:search:commands` | the search palette, with an array, as it opens | a layer pushes `{ id, label, icon, keywords?, order?, when?, run }` for an action the palette offers under "Actions" (`label` an i18n key, `icon` as the shortcuts', `keywords` words in every language that also find it, `order` smallest first and 100 when absent, `when()` asked at every draw so a command can come and go with the page, `run()` called after the palette closed). A command shows once two characters of its label or keywords are typed, never with the field empty, so the idle palette stays the pages. `collectSearchCommands()` gathers them ordered, each id once. Core's `KitTour` registers "Tour of this page" while its layout is mounted, offered when `useTour().available` has a tour for the page, in the workspace's palette and the admin's. |
| `kit:tours` | core's `KitTour`, with an array, when a layout mounts it | a layer pushes `defineTour({ id, version, scope, route, steps })` for a guided tour of one of its pages; a later one of the same id replaces the earlier. `collectTours()` gathers them, valid and each id once. See [Add a guided tour](guides/add-a-tour.md). |
| `kit:tour:steps` | `collectTours()`, with an array, right after `kit:tours` | a layer pushes `defineTourSteps({ tour, after?, steps })` to add steps to a tour it does not own (an add-on's launcher on the home's tour): after the step with id `after`, or at the end. Same rules as any step; the tour's version does not change; a tour no layer registers is ignored with a warning in development. See [Add a step to another tour](guides/add-a-tour.md#add-a-step-to-another-tour). |
| `kit:sidebar:top` | the dashboard's sidebar, with an array, when it mounts | a layer pushes `{ id, order, component }` for something at the top of the dashboard's sidebar, above the menu, in the mobile drawer too (the branches layer's switcher). The component gets one prop, `collapsed` (the sidebar shows icons only), and draws an icon with its tooltip then. An entry may add `shown`, read reactively, saying whether it has anything to show now: the sidebar draws its header (where mood-ui centres the collapse toggle) only for what shows. `collectSidebarTopItems()` gathers them, by order (then id); core's `MenuSidebar` draws them in mood-ui's `Sidebar` header. |
| `kit:team:member-sections` | a member's page of the team (the team layer's), with an array, when it mounts | a layer pushes `{ id, order, component }` for a section of a member's page; Team's working hours (10) and skills (20) come first, a module's from 50. The component gets the props `memberId` (string) and `editable` (boolean: the person may change it) and saves with the page's action bar through `useSaverEntry()`, its fields in the page's change set. `collectTeamMemberSections()` gathers them, by order (then id). See [Team](packages/team.md#a-members-page). |
| `kit:record:related` | a record's page (Clients, Team, Branches and every generated module's), through core's `RecordRelatedPanels`, when it mounts | a layer pushes `{ id, order, target, component }` for a panel under the detail of a record of that relation target (`target` is its key in `relation.targets`, for example `clients`); the component gets `recordId` and `target`, draws itself only when it has something to say (its permission, its platform flag) and lists the records that point at the one open. A module made with relation fields pushes its own from 50. `collectRecordRelated(target)` gathers them, by order (then id). The three kit pages carry one line of markup (`<RecordRelatedPanels target="clients" :record-id="id" />`) and draw nothing while no layer pushes a panel. See [Build a module](guides/build-a-module.md). |
| `kit:platform:workspace-sections` | a workspace's page in the admin's panel (the platform layer's), with an array, when it mounts | a layer pushes `{ id, order, component }` for a section drawn in the Summary tab, under the platform's own cards; the component gets the props `workspaceId` and `workspaceName`, loads what it shows through the module's own routes under `/platform/workspaces/{id}/...`, and emits `changed` after a change, so the page reads the workspace and its activity again. A module's go from 50. `collectPlatformWorkspaceSections()` gathers them, by order (then id), and leaves out a handler that throws, so one module cannot take the others' sections away; a section that throws while it draws shows nothing and the rest stay. The public-page layer's switch is one. |
| `kit:platform:overview-sections` | the admin's overview (`/platform`, the platform layer's), with an array, when it mounts | a layer pushes `{ id, order, component }` for a section drawn after the platform's own tiles (a module's from order 50); the component takes no props, loads what it shows through the module's own routes and draws nothing when it has nothing to say. `collectPlatformOverviewSections()` gathers them, by order (then id); a handler that throws is reported and left out. The domains layer's card of domains with problems is one. |
| `kit:workspace:home` | the root of a workspace's host (`resolveWorkspaceHome()`), with `{ component: null }` | a layer sets `choice.component` to the component that draws the root; it gets `name`, `portalOpen` and `signedIn`, and `slug` on a page of the site (`/<slug>`, drawn by the app's `pages/[slug].vue` through the same hook; no slug is the home page). With none, core's `WorkspaceGateway`, and `/<slug>` answers 404. The public-page layer answers it. |
| `kit:workspace:pages` (a Nitro hook, in `server/plugins/`) | tenancy's `robots.txt` and `sitemap.xml` of a workspace's host, with `{ slug, pages: [] }` | a server plugin pushes `{ path, updatedAt }` for each page the workspace publishes (`path` is `/` or `/<slug>`); with no answer the root is all there is. The public-page layer answers it with `GET /public-page/pages` (3 seconds, no retry). |
| `kit:csp:frames` (a Nitro hook, called from core's security headers) | each page's Content Security Policy, with `{ event, platform, sources: [] }` | a server plugin pushes the `https://` origins that page may frame besides its own (no path, no wildcard; anything else is dropped); core adds them to `frame-src`, which stays `'self'` for the editor's preview. It is never asked on the admin's host (`platform` is true there and the answer is empty). The public-page layer answers it on a workspace's host with the two video players (`https://www.youtube-nocookie.com`, `https://player.vimeo.com`) so a section's video can load them once played. |
| `kit:map:adapter` | the location picker's map (`resolveMapAdapter()`), with `{ factory: null }`, when a map mounts | a layer sets `choice.factory` to a `MapAdapterFactory` of another library (Google Maps JS, Leaflet); MapLibre (`createMapLibreAdapter`) otherwise. See [Maps](configuration/maps.md#another-map-library). |
| `kit:onboarding:steps` | the setup wizard, with an array, when it mounts | a layer pushes `{ step, component }`: the screen of an onboarding step it brings (the settings layer's for the kernel's two). `collectOnboardingSteps()` gathers them; a step with none shows that it cannot be done there. |

The banners, the sections of the Subscription page, those of My profile and those of a member's page are ordered by core's `orderedEntries()` (by
`order`, then `id`).

The public page's `PublicBlockComposed` lays its columns out with container queries (`container-type: inline-size`, and `@container composed` rules at 600 and
900 px of the block's own width) and not with the window's breakpoints. A section is drawn in four places of different widths (a page, the editor's preview
frame, a thumbnail scaled by a transform and the admin's preview of a phone), and a window breakpoint would have shown the same section
differently in each; a container query answers to the width the block really has.

More helpers of core:

| Name | Does |
| ---- | ---- |
| `waitForSession()` | resolves once the session is no longer `loading` (ready, or idle after a failed load); at once when nothing is loading. A guard that needs the session awaits it. |
| `useImportFlow(config)`, `useImportSteps()` | a CSV import as its pages follow it: the upload and what the browser keeps of it (its guess, its first rows, the preview's errors, never in the API), the preview, the run and the reads that follow it while it works. The layer makes the four calls (`load`, `poll`, `preview`, `run`) over its own services, as the lint wants, and the flow adds what is done after a failure and a success. Clients' import and the generated modules' use it |
| `useExportFlow(config)`, `useFollowedRun` | a queued export as its page follows it: read every 2 seconds while it is queued or running, and no more once it is ready or failed. `useFollowedRun` is the follower both flows share |
| `useTransferExport(config)` | starts an export of a list and says what came: a file, saved at once under the name given, or a job in the queue, whose page the person goes to. `TransferExportButton` is its button (visible columns or all) |
| `useRequestState(initialStatus)` | the status, error and `hasLoaded` of a repeatable request, keeping only the latest run's result; `useAsyncState` and `useListQuery` are built on it |
| `useChangeLocale()` | an action that switches the language at once and asks auth to save it on the user (`kit:auth:save-locale`); a failure to save is toasted |
| `useDebouncedValue(source, ms)` | `source`, once it has kept still for `ms`: a search asks the API when the person stops typing (300 ms in the admin's lists and the team's members), not on every key; a wait is forgotten when the scope ends |
| `useLocaleOptions()` | the app's languages as a select's options, each under its own name (`English`, `Español`): what a language switcher offers (core's `LocaleSwitcher`, the client portal's top bar) |
| `usePhoneCountry(phone, address)` | the flag of mood-ui's `PhoneInput` (`v-model:country`): the number's own calling code, the address's country while there is no number; a flag the person chose stays while the number starts with its code, and so does one of a calling code the list does not know |
| `phone-country.ts` | `phoneOrNone(phone)` (an emptied field's bare calling code is no phone), `phoneDial(phone)` (the calling code a number starts with), `phoneDialOf(country)` and `phoneCountry(phone, fallback)`, over mood-ui 0.14.1's calling codes (check them on every mood-ui upgrade) |

Core also holds the pieces every settings section is built with, so a module's layer can add the section of its own
group without copying code: `useSettingsForm()`, `provideSettingsSaver()` (which also provides the page's change set),
`useSaverEntry()` (hands a form of the page to that saver and gives it its own submit: the page's save, or the form's
alone outside such a page; My profile's details use it too), `useDirtySections()`, the `SettingsSection` and
`SettingsSectionSkeleton` components, `getGroup()` and `saveGroup()` (`app/services/settings.ts`) and the group types
(`app/types/settings.ts`). See [Settings](packages/settings.md#the-settings-layer). A section built with
`useSettingsForm()` has changes when its own keys do, so a section that also edits something the group does not hold
(the notifications section's events) tracks those fields under the same group and hands the saver an entry of its own
with `useSaverEntry()`: the section's dot and the review list both, and Save sends each through its own API.

Core also holds what the screen of an onboarding step is built with, so any layer can bring one: `useOnboardingStepForm()`
(the step's form: its starting values from the API, its schema, its send to `POST /onboarding/steps/{step}/complete` when
the wizard's Continue is pressed, field errors on their fields, an error about no field in its banner, a 409
`settings.confirmation_required` confirmed as the settings page does and sent again with `confirm: true`, and `readOnly`
without the step's permission), `useImpactConfirmation()` (the question both ask: mood-ui's confirmation with what the
change affects, Save anyway and Cancel),
`provideOnboardingStepHost()` (what the wizard gives its screens), `completeStep()` (`app/services/onboarding.ts`) and the
types (`app/types/onboarding.ts`). See [Onboarding](packages/onboarding.md#the-onboarding-layer).

Core also holds the editor of a week of hours, for a member's week (Team), a branch's opening hours (Branches) or a
module's: `WeekHoursEditor` (the seven days, Monday first, each open or not with its span in 24 h steps of 15 minutes;
`v-model` takes a new array on each change, `idPrefix` names its ids and test ids (`<prefix>-day-<weekday>`), `offLabel`
is what the page calls a closed day, and `editable` turns it read-only), `useWeekHoursDraft(group, original, labels)` (the
draft of the week on an editing page, made again when `original` changes, with `isDirty`, `valid` (no day ends before
it starts), `reset`, its field in the page's change set and its group marked dirty; the section saves it through
`useSaverEntry()`), and `week-hours.ts` (`WEEKDAY_KEYS`, `weekOf`, `dayProblem`, `sameWeek`, `describeWeek`,
`timeAsDate`, `dateAsTime`) with the `WeekDay` type (`app/types/week.ts`, the API's shape: `weekday` 1 to 7, `enabled`,
`startsAt` and `endsAt` as `HH:mm`). The days' names and the field's messages are `core.week.*`. Team's
`WorkingHoursSection` is the model. A set of ids edited with a `KitSelect` with `multiple` (a member's skills, a branch's people) has its draft in
`useSetDraft(group, original, { title, field, label, nameOf })`: `selected` for the field's `v-model`, `isDirty` (in any
order), `reset`, and its field in the page's change set as added and removed names; the section saves it through
`useSaverEntry()`.

Before an action that cannot be taken back or that changes someone's place (deactivate, remove, delete), a page asks with
core's `ConfirmActionDialog` (`v-model`, `title`, `body`, `action`, `tooltip`, `cancelTooltip`, `busy`, and `confirm`
when the action is chosen): two actions, Cancel and the action in the danger color. Team's members and skills and the
branches' list use it.

Every dialog is core's `KitDialog` (`v-model`, `title`, `description`, `width`, `alert`, and the `body` and `footer`
slots): mood-ui's `Dialog` as it comes, over its dimmed backdrop and growing out of the button that opened it (the last one pressed, a moment ago and still on the page: `useDialogOrigin`; with none, it settles in the centre), with at most two `KitButton`s in its footer. A
question asked from a script is mood-ui's `useConfirm().confirm({ title, description, confirmLabel, cancelLabel, color })`,
which resolves `true` or `false`: core's `ConfirmQueueDialog`, mounted once in `app.vue`, draws it in the same Dialog.

Core also draws maps, for the location picker or a module of yours, through an adapter (`app/types/map.ts`): a
`MapAdapter` draws one map in an element with one pin (`setPin(point | null)`, `flyTo(point)`, `onPinMoved(callback)` for
a drag or a click, `destroy()`), and a `MapAdapterFactory(element, { style, center, interactive })` makes one.
`createMapLibreAdapter` is the kit's: MapLibre GL's CSP build, its code, CSS and worker loaded only when a map is drawn,
the worker served by the frontend (no `blob:` in the Content Security Policy); it shows the world with no point and the
street of one, and never draws HTML from data. `mapStyle(config)` turns `runtimeConfig.public.map` into the style
(the configured vector style, or a raster style of the configured tiles with their attribution). `resolveMapAdapter()`
answers the layer's adapter (`kit:map:adapter`) or MapLibre's. See [Maps](configuration/maps.md).

What a location picker does besides drawing the map is core's too, for any address form:

- `app/services/geocoding.ts`: `searchPlaces(query, country, signal)` and `reversePlace(point, signal)`, the backend's
  `POST /geocoding/search` and `/reverse` (Geocoding), never retried, with the text and the point in the body, never in
  an address. A place (`GeoPlace`) has a `label`, its point and its address split as a form's (`line1`, `line2`, `city`,
  `state`, `postalCode`, `country`).
- `countryLabel(code, locale)` and `countryOptions(codes, locale)` (`intl-names.ts`): a country by its name in the
  screen's language, and the countries the API takes as a select's options, sorted by that name.
- `useLocationPicker({ address, point })`: typing the address (`addressTyped()`, called by the fields' input, never by a
  fill) waits for a 900 ms pause, with a street of three characters and a city, then searches (the form's country as a
  hint) and moves the pin to the first place, leaving the address as typed; moving the pin (`pinMoved(point)`, a drag, a
  click or `locateMe()`, the browser's location on the person's click) keeps the point at once, rounded to 6 decimals,
  and, while `fillFromPin` is on, fills the address from it once the pin rests for 400 ms; `clearPin()` takes it away.
  Each question cancels the one before (an `AbortController`) and a late answer is dropped. A failure never toasts:
  `status` (`idle`, `searching`, `found`, `not_found`, `busy`, `failed`, `location_denied`) says it in the line under the
  map (`core.location.status.*`). A busy provider (429 `geocoding.busy`) is asked nothing more for the seconds the API
  names in `meta.retryAfter` (2 when it names none): whatever the person types or moves meanwhile waits, and goes as one
  question once the time is up, while the line says the search is busy. `addressQuery(address)` and `addressOf(place, country)` turn one into the other.
- `LocationPicker` puts it on screen: `v-model:address` (`AddressValue`: `addressLine1`, `addressLine2`, `city`, `state`,
  `postalCode`, `country`, empty text for a blank field) and `v-model:point` (`MapPoint` or null), with `countries` (the
  ISO codes the API takes), `idPrefix` (the ids and test ids: `<prefix>-addressLine1`, `<prefix>-map`,
  `<prefix>-clear-pin`, `<prefix>-location-status`), `disabled` and `errors` (by field; `latitude` or `longitude` shows in
  the status line). It draws `AddressFields` (the five text fields and the country, searchable, by name), the switch
  "Fill the address from the pin", "Use my location" (when the browser can tell) and "Remove the pin", the map and the
  status line. The map (`LocationMap`) is drawn in the browser only (`ClientOnly`), by the adapter, and says so when it
  cannot load (no WebGL): the address still works. Its element carries `data-map-ready` once it is drawn (`true`) or
  failed (`false`). At rest with a pin already placed, the status line says how to move it
  (`core.location.status.pinned`). See [Maps](configuration/maps.md#use-the-picker-in-a-module).

Run a `kit:auth:*` call inside `useAction`, which toasts a failure:

```ts
const app = useNuxtApp();
const signOut = useAction(() => app.callHook("kit:auth:sign-out"));
```

A module whose package adds keys to `GET /me` reads them in a plugin of its layer; auth reads only `user` and `tenant`,
and hands the rest over untouched. Read the value without trusting its shape:

```ts
// layers/billing/app/plugins/billing-session.ts
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.hook("kit:session:me", (me) => {
    useBillingStore().customerId = typeof me.billingCustomer === "string" ? me.billingCustomer : null;
  });
});
```

The rbac layer (`rbac-session.ts`: permissions and roles), the settings layer (`settings-session.ts`: brand,
localization, theme) and the plans layer (`plans-session.ts`: the plan) are the models. Core's `readWorkspaceBrand()`,
`readUserTheme()`, `readWorkspaceLocalization()` and `readPlanContext()` read a value into core's own states, and
`withUsage()` adds to a plan what GET /me/subscription counted of each quota. When the session ends, `clearSessionState()`
(core, called by auth) empties the session, the permissions, the theme, the localization and the plan before
`kit:auth:logout` runs.

A store of your own that keeps something belonging to the user clears it in a plugin:

```ts
// layers/billing/app/plugins/billing-session.ts
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.hook("kit:auth:logout", () => {
    useInvoicesStore().clear();
  });
});
```

## The home page of the root domain

`frontend/app/pages/index.vue`, at `/`, is the one page that belongs to the Nuxt shell and to no layer. On the root domain
it is the product's landing: the `marketing` layer's `MarketingLanding` in the `site` layout, drawn by the server (prices
included, from the public `GET /plans`), with the platform layer's `WaitlistForm` in its closing section (`#waitlist`)
while the platform lets people in by waitlist. Which sections show and in which order, the site's links, the customer
logos, the FAQ's questions and the contact email are in `frontend/layers/marketing/app/app.config.ts`; the words in that
layer's locale files; the prices only in the plan catalog the admin edits. The main call follows the platform's access mode
(core's `useJoinCall()`): **Create account** to `/signup` while it is `open` (or unknown), **Join the waitlist** to
`/#waitlist` while it is `waitlist`, none while it is `closed`. The old `/waitlist` address redirects to `/#waitlist`. See
[Edit the landing](guides/edit-the-landing.md), which also says how to remove the layer for a landing of your own.

The root domain's `robots.txt` and `sitemap.xml` already list `/`.

## The root of a workspace

On a workspace's host the same page asks core's `kit:workspace:home` hook (`resolveWorkspaceHome()`) what to draw, in the
`auth` layout. The `public-page` layer answers with `PublicPageHome`: the page the workspace published (core's
`WorkspaceHomeHeader`, its blocks, core's `WorkspaceHomeFooter`), loaded by the layer's middleware on the server so the
content is in the HTML search engines read. A site of several pages gets the others at `/<slug>` (`app/pages/[slug].vue`, marked
with `meta.workspacePage`), and `WorkspaceHomeHeader` takes `links` for its menu (text links on the brand's row from `md`, the menu button's
drawer on a phone). The tagline is in `WorkspaceHomeFooter`, under the year and the name. With nothing published, a page turned
off or no layer, the root is core's `WorkspaceGateway`: the logo, the name as the page's only `h1`, **Client portal** while
`GET /tenant` says the portal is open, **Sign in** (or **Go to the dashboard** for whoever is signed in here), and the tagline in
its footer.

A workspace's page is indexable only while it is published; the gateway and a page turned off are `noindex`. See
[Public page](packages/public-page.md#frontend).

## The dashboard's home

The home draws what `GET /dashboard` lists, in the API's order, each widget by the component a layer registered under its
`key` through `kit:dashboard:widgets`. Every component draws inside core's `DashboardWidgetCard` (`widget`, an optional
`to` with its `linkTooltip`, and its figures in the default slot), so every card looks the same: a title, a link to the
page it sums up, and the figures (mood-ui's `Stat`). When the widget's data could not be worked out (`failed`), the card
says so in place of its content. The home is a grid of four columns from `xl`, two from `sm`, one on a phone (`DashboardLayoutGrid`). Each widget takes the
columns (`w`, 1 to 4) and rows (`h`, 1 or 2) of its layout item, which `GET /dashboard` sends with it (`id`, `w`, `h`) and with
the whole `layout`. Its cell is a flex box: a component that draws two cards gets them side by side in a cell of two columns or
more. The grid hands a component its `width` and `height` only when the component declares those props, so a widget written
before them renders as it did; core's `widgetVariant(width)` (`utils/widget-variant.ts`) maps the width to `compact`, `card` or
`roomy`, and `widgetChartClass()` gives a chart's height by variant and rows. The grid also provides the cell's width and height
(`dashboardWidgetSpanKey`), and `DashboardStatCard` with no `variant` of its own draws the variant of that width, so a widget
that only wraps it (the Projects one, and what `kit:make-module` writes) adapts with no code; outside a grid it is the card.

**Customize** arranges the home in place (`useDashboardLayoutEditor`): a dashed frame per widget with its handle (drag with the
pointer, or the arrow keys from the handle: `useGridReorder`) and its menu (sizes it comes in, move before or after, remove), a
side panel to add widgets (`DashboardCatalogDrawer`), and Save and Cancel in the `PageActionBar`, with Restore in its `#start`
slot. Moves, resizes and removals are said in a live region, and a removal moves the focus to the next handle. Unsaved changes
survive a change of branch or language and mark the page dirty (the leave guard). Whoever holds `dashboard.manage_layouts` picks a
role to arrange that role's layout. `DashboardWidgetGrid` and `widgetSpans()` are the grid of v0.12, kept for code that imports
them; the page no longer uses them. A widget the API lists with no component registered is not drawn. `quotaView()` (core's
`utils/quota-tone.ts`) gives a quota's percentage and tone for every screen that shows one (the subscription, the home).
**Views and the period.** The toolbar's period (`DashboardPeriodTabs`: 7 days, 30 days, 90 days, 12 months; `useDashboardPeriod`) loads
the home for it and keeps it as the person's own (`PUT /me/preferences/dashboard.period`). `DashboardWidgetBody` picks what a
cell draws: the widget's registered component for its figure (`number`), or `DashboardSeriesWidget` for any other view, drawn
from `data.series` (a chart never stacked, a list, a donut; money in the workspace's currency by `useWorkspaceLocalization`). Core's
cards show a range of the widget's own as chips (`DashboardWidgetSpan.chips`, drawn by `DashboardWidgetChips`; at one column the
range goes in the card's `aria-label` and `title`). In the editor a widget's menu picks its view, and **Set up** opens the settings
panel (`DashboardWidgetSettings`): the view, the days (a preset or two days) and a live preview (`useWidgetPreview`, 400 ms after
a change; only the latest answer is shown), then Apply or Cancel.

**The widgets of delivery 4.** The dashboard layer draws three: `DashboardQuickActionsWidget` (buttons of the Create actions, from
`useCreateActions`, the composable the Create menu and the widget share, keeping only the latest answer; at one column icons with
their names as tooltips), `DashboardActivityWidget` (who did what to which record, with its link, a compact, card and roomy variant)
and `DashboardPendingWidget` (the items with their counts, or "All caught up"). The branches layer draws `BranchesMapWidget` on core's
points map (`createPointsMap`, MapLibre), with the list beside it. In the editor, **Set up** is routed by widget (`panelFor(widgetKey)`
in `utils/dashboard-widgets.ts`): the custom chart opens the builder, quick actions `DashboardQuickActionsSettings` (a title, "Show
every action", a checkbox and up and down buttons per action; on a role's dashboard it lists every action), any other widget the
settings panel. The catalog offers a `showsUnset` widget in its list to add, with a description of its own.

**The custom chart.** The catalog drawer's "Build one" opens `DashboardCustomBuilder` (a large Drawer with one view: dataset, metric,
grouping, bucket, view, days, filters, title, and a preview 400 ms after the last change). Filters are edited by
`DashboardFilterEditor` (one editor per type: choice, yes/no, branch, number range, date range) and the days by
`DashboardRangeField`. The editor keys its cells by item id, so the same widget may appear more than once.

The widgets themselves are described in [Dashboard](packages/dashboard.md).

## Gating an action by plan

A permission hides; a plan disables with a tooltip. An action the person may not take is hidden (`v-can`); one the
workspace's plan does not allow (a feature it leaves out, a quota that is full) stays on screen, disabled, with a tooltip
that says it is the plan, so the person knows an upgrade would open it. Core's `usePlanGate()` decides from
`usePlanContext()`:

```ts
const { t } = useI18n();
const gate = usePlanGate({ feature: "reports", quota: "members" });
```

```vue
<KitButton
  v-can="'team.invite'"
  :disabled="gate.blocked"
  :tooltip="gate.tooltip ?? t('team.tooltips.invite')"
  :label="t('team.invite')"
  @click="invite()"
/>
```

`gate` is a computed `{ blocked, reason, tooltip, limit }`: `reason` is `feature` or `quota`, and `tooltip` is core's "Not in
your plan" or "Plan limit reached" while it is blocked, null otherwise. The gate takes a getter or a ref too, for a gate
that changes. A gate on a quota with a limit asks the plans layer, once, for what the workspace uses
(`kit:plan:load-usage`); only someone with `subscription.view` loads it, and a failure is toasted. When the gate cannot
tell (no plan yet, a quota with no limit, a use it does not know) it lets the action through: the API refuses anyway, 403
`plans.feature_not_included` or 422 `plans.quota_exceeded` (see [Plans](packages/plans.md#api)), and the screen shows
that message.

A disabled button gets no hover from the browser, so a page's primary action that a plan can close, "New <thing>", is core's `NewRecordButton`
(`to`, `label`, `tooltip`, `blocked`, `blockedTooltip`, `showPlans`, `testid`): off, it sits in a focusable wrapper that carries the
tooltip, and "See plans" stands beside it for whoever may see the subscription. `useRecordGate(quota)` gives the page's New and Import
their `{ blocked, reason, tooltip, showPlans }` (a super admin acting as the person, or the plan's limit); the modules `kit:make-module`
writes with `limit` use both, and Clients uses the button.

A page that knows the use itself passes it as `usage` (`{ used, limit }`), and the gate trusts it and asks the plans
layer for nothing, even before the session says the plan. The team's Invite button does: it reads its places from
`GET /team/seats`, which whoever sees the team may read, so a manager without `subscription.view` still sees the limit.
While the gate blocks for a quota, `limit` is that quota's limit (null otherwise), for a tooltip of the page's own that
names it:

```ts
const seats = useAsyncState(async () => (await getSeats()).data);
const gate = usePlanGate(() => (seats.data.value ? { quota: "members", usage: seats.data.value } : {}));
// "Your plan includes 10 members", and a link to KIT_ROUTES.subscription for whoever has `subscription.view`
const tooltip = computed(() => (gate.value.limit !== null ? t("team.tooltips.plan_members", { count: gate.value.limit }) : gate.value.tooltip));
```

## Pages

| Page meta | Effect |
| --------- | ------ |
| `layout: 'dashboard'` | the signed-in shell: sidebar from `GET /menu`, top bar with the profile menu. It builds the page's breadcrumb (mood-ui's `Breadcrumbs`, with the menu's icons) and hands it to the page's `PageHeader`, which shows it from two levels down. It is core's `AppFrame` (the shell, the scrolling area with the kit's gutter, the banners and the action bar's strip) with the dashboard's top bar and its menu in core's `MenuSidebar` (the menu with its loading and failed states; `menuIcon()` maps the API's icon names, `activeMenuRoute()` picks the active entry). The admin's `platform` layout is the same frame. |
| `layout: 'auth'` | the public-screen layout from `core`: light, fully rounded, no halo, around `<AuthShell>` |
| `layout: 'site'` | the root domain's public site from `core`: `SiteHeader` (fixed, floating), the page, `SiteFooter` |
| `auth: 'required'` | signed-out visitors go to `/login?redirect=...`; the session loads before the page |
| `auth: 'guest'` | signed-in visitors go on to `/dashboard` |
| `permission: 'x.view'` or a list | without all of them, the person goes to `/dashboard` |
| `platformFlag: 'module.enabled'` | while that platform flag is off for the workspace (`GET /me`'s `platformFlags`), the person who opens the page goes to `/dashboard`. A module that ships off by default puts it on every page, beside `permission`; core's `platform-flag.global.ts` waits for the session, as the permission guard does. It hides the page only: the routes keep `platform-flag:<slug>`. Declared in that file. |
| `breadcrumb: 'my.i18n.key'` | the crumb of a dashboard page the menu does not list (`/dashboard/me/profile`), or of a page under a menu entry (`/dashboard/team/:id` is "Member"); without it the crumb comes from the route name, or is "Detail" for an id under a menu entry. Declared in `layers/core/app/types/page-meta.d.ts`. |

A page that depends on who is signed in is rendered in the browser only: the session lives in
`localStorage`, so a server render would draw it for nobody. Give its path core's `browserOnlyRule()` (`ssr: false` and
`X-Robots-Tag: noindex`) in its layer's `nuxt.config.ts`:

```ts
import { browserOnlyRule } from "../core/app/utils/kit-routes";

export default defineNuxtConfig({
  routeRules: { "/billing/**": browserOnlyRule() },
});
```

`/dashboard` and `/dashboard/**` already have it (the dashboard layer's config), so a module's pages under
`pages/dashboard/` need nothing.

An editing page calls core's `useLeaveGuard()`: leaving it for another screen of the app with changes not saved
(`useDirtySections()`) asks first, and closing or reloading the tab gets the browser's own prompt. The settings page
and My profile use it.

A layer never spells out the path of another layer's page: core's `KIT_ROUTES` names the ones that cross
(`dashboard`, `login`, `profile` (My profile), `findWorkspace`, `handoff`, `signup`, `notificationDeliveries`, the delivery log, which a
module opens with `?subjectType=...&subjectId=...` for one record's history, `platform`, the admin's panel, and
`waitlist`, the landing's waitlist section (`/#waitlist`), and `subscription`, where a gate on the plan links whoever may see it), each owned by the layer it belongs to.

A new public screen that asks something uses `layout: 'auth'` and `<AuthShell>` from `core`. With `showcase`
(`"workspace"`, `"signup"`, `"platform"`, `"portal"`) and `side` (`"end"` by default, `"start"` to mirror it) the screen
splits in two from `lg` up: the form on the page, with no card, and on the other side `AuthShowcase`, a sample of the
product drawn with mood-ui's pieces in the primary color (the workspace's on its host), its texts under
`core.showcase.<variant>`. Below `lg` only the form shows. `AuthHeader` puts the brand
(`BrandMark`: the workspace's logo, else the platform's, else a dashed "Your logo here" box) in the top left corner and the
language in the top right one. The sign-in, the password recovery, find-a-workspace, signup and `/join` are the model.

The root domain's site (the landing, `/terms`, `/privacy`) uses `layout: 'site'`: `SiteHeader`, a floating bar fixed near
the top (the brand, the links of `useAppConfig().site.nav`, the language, **Sign in** and the main call of
`useJoinCall()`, which follows the platform's access mode), and `SiteFooter` (the columns and legal links of
`useAppConfig().site.footer`). Core leaves the links empty; the `marketing` layer fills them in its `app.config.ts` (see
[Edit the landing](guides/edit-the-landing.md)). The header is fixed, so a page of the site leaves room at its top.

A public screen that only says something, with one way on at most (a link that no longer works, the email on its way, a
workspace that is not there, a failed page), is `<MessageShell>` from `core`, in the `auth` layout: the same header, then,
centered on the page with no card, an icon in a soft circle of the primary color (`spin` turns it while something is
worked on), an optional status code (`eyebrow`), the title (`title`, the page's `h1`), the message (`message`), what the
screen adds in its default slot (the signup's steps) and its one way on in the `action` slot (one `KitButton` or
`TextLink`), then the copyright. Its body alone is `MessageBlock`. The error page uses it too: inside the `site` layout on
the root domain, and as a `MessageShell` on a workspace's host or the admin's, so a workspace never shows the site's menu. On a workspace's host the error page also wears the workspace's logo and color (tenancy's `tenant-brand` plugin).

Signing in, signing up and accepting an invitation **with a provider** share one component from `core`: `<KitProviderButtons :methods
intent data? next? label-key?>` draws one full-width outline `KitButton` a provider, with its monochrome mark (`<KitProviderIcon icon>`,
`currentColor`: the kit's colors come from tokens; a mark it does not know is a key, and `providerIconComponent(icon)` gives it as a
button's `icon`), starts the round trip (`startProvider(slug, body, signup?)`: `POST /auth/providers/{slug}` or its `/signup`) and goes to
the provider's address; a refusal shows under the buttons. `readProviderMethods(value)` takes the providers out of a list of methods (GET
/tenant's, GET /platform/public's `signIn`), and `<KitOrDivider />` is the "or" between them and the form. The sign-in screen registers its
buttons on `kit:sign-in:methods` (place `above`), the signup page reads `usePlatformPublic().signIn` and the invitation page the
workspace's methods; what a round trip that failed came back with (`#error=<code>`) is read with `takeLinkFragment(["error"])` and
worded by the layer of the page.

A simple page outside the dashboard, for someone who is no member (the client portal's account, the notifications'
preference center), is `<PublicPageShell>` from `core`, in the `auth` layout: the same header (its `brand` and `actions`
slots replace the brand and the language: the portal shows the workspace with no link, its own language select and Sign
out), then a centered column (`max-w-3xl`) with the page anatomy, core's `PublicPageHeader` (the title as the page's one
`h1`; `PageHeader`'s look with the tag chosen) and then outlined `SurfaceCard`s, and the copyright.

None of the public chrome uses a shadow: surfaces are set apart by a hairline border (`border-ink-100`) or mood-ui's
`soft` card, and the site's mobile menu is a flat panel under the bar, not a drawer.

`core` also
provides `FormSubmitButton` (the full-width submit button of the public forms, with `arrow` on the sign-in screens),
`CaptchaWidget` with `useCaptcha()`, `PasswordStrength`, the password and email rules, `useAuthPage`,
the address helpers `workspaceUrl(slug, path, from, rootDomain, origin = null)` (its fifth argument is the workspace's primary origin, `useWorkspacePrimaryState()`: with it the address is `origin + path`, without it the subdomain's) and `rootDomainUrl()`, `useRootDomain()`, the root domain from the settings, and
`takeLinkFragment(names)`, which reads what an emailed link carries in its fragment (`#token=...`: no server, log or
`Referer` sees it), each value given once, and has the router take the fragment off the address at once (the password
reset and the notifications' preference center).

## Page anatomy

Every page of a module in the dashboard is built the same way, top to bottom, on a `flex flex-col gap-6` root:

1. **`PageHeader`** (core): the breadcrumb, the title, the subtitle, and the page's actions at the
   right of the title (see "Actions on a phone" below). It is mood-ui's `PageHeader` as it comes, at its default size: the title is its heading style, an `h2`. Dashboard
   pages are behind login and `noindex`, so they need no level 1 heading for SEO. The kit will switch back to `h1` with a
   one-line change in core's `PageHeader` once mood-ui lets the title tag be chosen;
   the trail comes from the dashboard layout through `usePageBreadcrumb()`, so the page passes only its texts.
2. **Tabs**, when the page has them: mood-ui's `Tabs` with `variant="line"` (the bottom-border indicator; never `pill`
   or `segmented`), right after the header, with the toolbar and the content of each tab in its `#panel-<value>` slot
   (mood-ui's `Tabs` always draws its panels, so it does not go inside the header). The kit has no wrapper for tabs, so
   every `Tabs` sets the variant itself, even though `line` is mood-ui's default, to keep it from changing under a new
   default.
3. **`PageToolbar`** (core), when the page has a search, filters or secondary actions: a layout of three slots,
   `#search` at the left (mood-ui's `SearchInput`), `#filters` and `#actions` at the right. The search takes the room the
   filters leave, up to its own width, and narrows first (down to 12rem) before the filters wrap. On a phone they stack.
   A page with filters does not fill `#filters` by hand: it uses core's `KitListToolbar`, which wraps `PageToolbar` and
   holds the kit's one pattern for them. See [The list toolbar](#the-list-toolbar).
4. **The content**: a table, sections, a form.
5. **`PageActionBar`** (core), on a page that edits something and saves it on demand: the last child of the root,
   always visible for whoever may edit, its actions disabled until something changes. See
   [The action bar](#the-action-bar).

```vue
<!-- layers/billing/app/pages/dashboard/invoices/index.vue -->
<template>
  <div class="flex flex-col gap-6">
    <PageHeader :title="t('billing.invoices.title')" :subtitle="t('billing.invoices.subtitle')">
      <template #actions="{ tooltipPlacement }">
        <KitButton :label="t('billing.invoices.new')" :tooltip="t('billing.tooltips.new')" :tooltip-placement="tooltipPlacement" color="primary" size="small" @click="create()" />
      </template>
    </PageHeader>

    <PageToolbar>
      <template #search>
        <SearchInput v-model="search" :aria-label="t('billing.invoices.search')" :placeholder="t('billing.invoices.searchHint')" full-width />
      </template>
      <template #actions>
        <KitButton :label="t('billing.invoices.export')" :tooltip="t('billing.tooltips.export')" tooltip-placement="top-end" variant="outline" />
      </template>
    </PageToolbar>

    <AsyncBoundary :status="status" :error="error" :loaded="hasLoaded">
      <Table :data="shown" :columns="columns" row-key="id" />
    </AsyncBoundary>
  </div>
</template>
```

The `primary`, `secondary` and `actions` slots of `PageHeader` pass `tooltipPlacement` (`top-end` beside the title, `top-start` under it). A
subtitle with more than text (the role editor's badge) goes in its `#subtitle` slot; pass that slot always, even while
its data loads, since mood-ui's header decides whether it has a subtitle when it mounts. The roles list
(`layers/rbac/app/pages/dashboard/roles/index.vue`) and the role editor (`[id].vue` next to it) are the models.

#### Actions on a phone

`PageHeader` has three slots for actions. `primary` is the one thing the page is for ("New client", "Invite"), `secondary` the other
actions that are not destructive ("Import"), and `actions` what stays in the header at every width (a record's own actions, a
destructive action, a customize button). From `sm` they sit at the right of the title, the secondary ones first.

**Below `sm` the primary and secondary actions become ONE floating button** (`PageFloatingActions`), the same on every page: mood-ui's primary
button, icon only, large, round in the theme's corners (a circle at `full`), at the bottom right, clear of the safe area
(`env(safe-area-inset-bottom)`), with an aria label and a tooltip. A page with exactly one such action gets a button that runs it: a tap
clicks the page's own button (which stays in the page, hidden), the label is that action's and the icon its own (a plus when it has none).
A page with two or more gets a **speed dial**: a tap opens mood-ui's scrim and the actions stacked upward above the button, each a
labelled pill (mood-ui's medium button; the primary one closest to the button in the primary colour, the others outline on the surface
background, which `KitButton` sets through `FLOATING_CONTEXT`), fading in with a small rise 30 ms apart (mood-ui's easing) and out again, while
the plus turns 45 degrees into a close. Escape, a tap on the scrim or choosing an action closes it; focus goes into the list and back to the
button; `prefers-reduced-motion` takes the motion away. An only action that is off (a plan's limit) opens the dial instead, so its reason is
in view. Destructive actions never float: they go in `actions`, which stays in the header. The button hides while a dialog, a sheet or the
menu drawer is open (`aria-modal`), and the frame (`AppFrame`, through `providePageActions`) keeps room under the page for the button's height
alone. A page with neither slot floats nothing, and where no frame shares its state (a test, another layout) the actions stay in the header,
under the title.

```vue
<PageHeader :title="t('clients.title')" :subtitle="t('clients.subtitle')">
  <template v-if="can('clients.import')" #secondary="{ tooltipPlacement }">
    <KitButton :to="'/dashboard/clients/import'" :tooltip="t('clients.tooltips.import')" :tooltip-placement="tooltipPlacement" :label="t('clients.import_button')" :icon="ArrowUpTrayIcon" variant="outline" size="small" />
  </template>
  <template v-if="can('clients.manage')" #primary="{ tooltipPlacement }">
    <NewRecordButton to="/dashboard/clients/new" testid="clients-new" :label="t('clients.new_button')" :tooltip="t('clients.tooltips.new')" :tooltip-placement="tooltipPlacement" />
  </template>
</PageHeader>
```

Put each action directly in its slot, one `KitButton` (or one component that draws one) each, not inside a wrapper `div`: the button counts them.

### Table row actions

Every table of the kit draws its rows like Clients: the actions column is a normal column, **never pinned** (no `pinned` on a column, no
sticky cell, so a narrow window scrolls the table with its actions), and every row action is an icon-only outline `KitButton`
(`icon`, `aria-label`, a tooltip of two to five words; a destructive one in the `danger` colour). No row button shows words.
`core/tests/toolbarStandard.test.ts` reads every layer and every `kit:make-module` stub and fails on a pinned column or a row button with a
label, so a new module cannot slip back.

### The list toolbar

Every list that filters uses core's `KitListToolbar` (it wraps `PageToolbar`), so a list with two filters and one with twenty
look alike, and the bar stays on one row at a desktop width. The rule:

- **Always in view:** the search (`#search`, mood-ui's `SearchInput`), the order as a chip (`#sort`, a `KitSelect`) and at
  most two *primary* filters as chips (`#chip-<key>`, a `KitSelect`): the sets of values and the yes-or-no filters, the first
  two that are `primary`. The page's primary action stays in the page header; the toolbar never holds it.
- **Everything else** (ranges of numbers, money and dates, and any further set) goes in one **Filters** button (`Filters · 3`
  when three of them are on), which opens mood-ui's `Popover` (a full-width bottom `Sheet` on a phone). Its fields
  (`#field-<key>="{ draft, set }"`) change a draft; the panel's two actions are **Clear** and **Apply**.
- **A filter is never out of sight:** each one that is on in the panel also shows outside it as a chip with a remove button
  (and a tooltip), under the bar.
- **The bar is one row from `sm` up**, in any language and whatever the chips say: when the search at its least width and the chips would
  not fit beside the order, the Filters button and the actions, the chips move into the Filters panel (a field each, still the same
  control, which applies at once) and the button appears even if no other filter is left for it. The search, the order, the button
  and the actions never wrap or hide.
- **On a phone (below `sm`)** the bar is one row: the search (taking what is left) and ONE icon button (adjustments icon, tooltip "Filters and
  actions", the count of the filters that are on over it). It opens a bottom sheet with, in order: the order ("Sort by", applies at once), each
  chip as a field (applies at once), the panel's fields with Clear and Apply, and then **Actions**: what the page puts in `#actions` (the export, the
  columns). The count includes the order only when the page says `:sort-on` (it differs from the default). A list with no order, chips, filters or
  actions has no button, and what is on still shows as removable chips under the row. The sheet is titled "Filters": it holds the order and every filter, not
  the "more" ones the desktop panel is headed with. Every field in it has the same height, a form's: the order, the chips folded in and the
  panel's own controls (a page puts no `size` on any of them; `consistency.test.ts` fails on one). The page's own header actions are not in this sheet: they float
  (see "Actions on a phone").
- `#actions` holds what sits next to the filters: the column picker (`ColumnPicker` with `useColumnPreference`, the columns
  a person shows in a table, kept in their account under `table.<module>.columns`).

The page passes `filters` (`{ key, label, keys, summary, primary }` for each: the criteria it owns, and the chip's words while
it is on; `rangeSummary()` writes a from-to one), `empty` (the criteria at rest) and `v-model:criteria`; the API's query
parameters are the page's own and do not change. A filter may instead say its `control` and leave out its slot and its `summary`:
`{ kind: "range" }` (two numbers over its two keys), `{ kind: "dates" }` (one `DateRangeField`), `{ kind: "set", values, words }` (a
select of several, each value labelled `<words>.<value>`), `{ kind: "bool" }` (yes or no) or `{ kind: "record", target, many? }` (a record
picker). The toolbar then draws the control (ids `<ids>-<key in kebab case>`, from its `ids` prop) and writes the chip in core's words
(`core.list_toolbar.*`). The filters of a generated module are said this way, one line each. The Clients, Team, Branches, delivery log and admin lists use it, and so do the modules `kit:make-module` writes (the
Projects module, its template, keeps its own toolbar until the stubs move); a new list starts from it. A list with one or two
filters draws only chips, and no "Filters" button while its chips fit the bar.

```vue
<KitListToolbar v-model:criteria="criteria" :filters="filters" :empty="empty">
  <template #search><SearchInput v-model="search" :aria-label="t('billing.invoices.search')" full-width /></template>
  <template #sort><KitSelect v-model="order" :options="orders" :aria-label="t('billing.invoices.order')" /></template>
  <template #chip-status><KitSelect :values="criteria.status" multiple :options="statuses" :aria-label="t('billing.invoices.status')" @update:values="(next) => (criteria = { ...criteria, status: next })" /></template>
  <template #field-amount="{ draft, set }"><!-- two NumberInputs bound to draft.amountFrom and draft.amountTo --></template>
  <template #actions><ColumnPicker :columns="pickerColumns" :model-value="columns.visible.value" :defaults="columns.defaults" :tooltip="t('core.column_picker.tooltips.open')" @update:model-value="columns.set" @reset="columns.reset" /></template>
</KitListToolbar>
```

### A logo for dark backgrounds

A logo with dark parts disappears on a dark page, so a workspace (Settings, Identity) and the platform (the admin's Settings) may each
have a second, optional logo **for dark backgrounds**: `useWorkspaceBrand().logoDarkUrl` and `usePlatformPublic().logoDarkUrl`. Every
place that draws a logo (the public screens' `BrandMark`, the top bars' `WorkspaceMark` and the admin's, the published page's
`WorkspaceHomeBrand`) draws it with core's `ThemedLogo`: one image when there is no dark logo, else both, and plain CSS (`.kit-logo-dark`
in `main.css`) shows the one that suits the theme the logo sits in. The theme is the page's (`.dark` on `<html>`) or its nearest
scoped island's (`data-modo-theme`): the sign-in screens and the landing are an island of light on a dark page, so they keep the
normal logo. Nothing waits for JavaScript, so the server's page never flashes the wrong one. A place that draws a logo takes a
`ThemedLogo`, never a bare `<img>` of `logoUrl`.

### One size and one look for every control of a bar

The search, the selects, the filter button, the export and column buttons of a page's bar are one size and one look on every
page, in the tenant dashboard and the platform admin alike. `PageToolbar` says so to what it holds
(`TOOLBAR_CONTEXT`, `core/app/utils/toolbar-context.ts`): a `KitSelect` or a `KitButton` inside it is mood-ui's medium size (40px,
the size the search has) whatever `size` the page passes, and a `KitSelect` is drawn `filled`, the one of mood-ui's select looks whose
border sits at the search's and the buttons' (its `outline` has a darker border than `Input` and `Button`: see "Known gaps in
mood-ui"). So a page sets no `size` and no `variant` on a bar control, and a new page cannot draw a bar that differs. The fields in
`KitListToolbar`'s panel are form controls: they keep a form's size and look (`ListToolbarFilterPanel` turns the context off).
The same goes for the actions of a table row: an icon `KitButton` with `variant="outline"` and its tooltip, at `size="small"`, in
every table (Clients, Team, Branches, Roles, the admin's lists). `core/tests/toolbarStandard.test.ts` guards both: the controls
of a bar render at the medium size and the `filled` look, and every `#cell-actions` button and `*RowActions.vue` button is an outline.

### The action bar

Every editing page ends in core's `PageActionBar`, and has no Save of its own anywhere else. It is always visible on an
editing page, for whoever may edit, once there is something to edit: while what the page edits first loads, when it fails
to load, and when it does not exist (a role id of another workspace) the page shows its message with no bar under it
(`v-if` on the permission and on the loaded data). It holds only its buttons (no text), and its actions are disabled
until something changes (`dirty`). They sit at the right, each a `KitButton` with its tooltip at `top-end`:

| Button | Look | Emits | Shown | Disabled |
| ------ | ---- | ----- | ----- | -------- |
| Cancel | `ghost` | `cancel`: throw the changes away | always | without changes, or while saving |
| Undo | `outline` | `undo`: step back through the changes | with `undoable`, on a page that can | without changes, while saving, or with `canUndo` false (no step to take back) |
| Review changes | `outline` | opens the review of changes; its Save emits `save` | while the page's change set has changes | while saving |
| Save | primary, the workspace's brand color; `saving` shows its loading state | `save` | always; `saveLabel` rewords it | without changes |

A page may put one action of its own that is not about its changes in the `#start` slot (the home's Restore). It sits at the left
and is not disabled with the bar's buttons.

Below `sm` Cancel, Undo and Review changes are icons (an X, an arrow back, an eye), each with its tooltip and its words as
its aria label, so the bar keeps one line on a phone; Save keeps its words.

It is a full-width strip attached to the bottom, not a card: a line above it, the page's background, no shadow or
rounded corners. The dashboard layout (and the admin's, both on core's `AppFrame`) scrolls the page in an area of its own
and keeps a strip under that area; the bar is teleported into it (`providePageActionBarTarget()` in the frame,
`usePageActionBarTarget()` in the bar), so it runs
from the sidebar's edge to the right edge of the window whether the sidebar is open, collapsed or a drawer on a phone,
stays at the bottom, and never covers the page: never pad a page for it, and never make it `fixed`. Its content has the
page's own width and gutter (`PAGE_GUTTER`, the util the layout pads the page with), so its buttons end at the content's
right edge. Outside the dashboard layout (a test, a layout of your own)
it stays where the page put it, sticky at the bottom. Put it last, straight in the page's `flex flex-col gap-6` root,
never inside `AsyncBoundary` or `Tabs`, and hide it with `v-if` from someone who may only look:

```vue
<!-- layers/billing/app/pages/dashboard/invoices/[id].vue -->
<template>
  <div class="flex flex-col gap-6">
    <PageHeader :title="t('billing.invoice.title')" />

    <AsyncBoundary :status="status" :error="error" :loaded="hasLoaded">
      <InvoiceForm v-model="draft" />
    </AsyncBoundary>

    <PageActionBar v-if="can('invoices.edit')" :dirty="isDirty" :saving="isSubmitting" @save="onSubmit()" @cancel="form.resetForm()" />
  </div>
</template>
```

A page that registers its fields in a change set (below) gets Review changes in the bar too; `dirty` then comes from it.

A page whose every choice is saved the moment it is made has no bar (the kit has none since My profile gained its
details). My profile has one for its details (name, phone, language), through the same `provideSettingsSaver()` as the
settings page; its photo, password, email and sessions are actions of their own. The role
editor passes `undoable`, `canUndo` while its draft has a step to take back, and words Save with the count of changes.
The settings page has one bar for all its sections: `provideSettingsSaver()` (core) collects the sections built with
`useSettingsForm`, and Save sends one PATCH per section with changes, in the page's order, each with its own versions; a
section the API refuses opens and shows why (the field errors on its fields), a confirmation resends that section alone,
and the other sections keep their save. Cancel throws away every section's changes.

The dashboard's scrolling area has `container-type: size`, so a page can size something to the visible part of it
(`100cqh`): the role editor's impact panel is sticky and as tall as its pane, up to that height. The area is then the
containing block of a `fixed` element inside it; every mood-ui overlay (tooltip, menu, dialog, drawer) is teleported to
`<body>`, so none is affected, but do not put a `fixed` element of your own in a page.

### What will be saved: the change set

Every editing page tells the person what will be saved, through core's change set. The page provides it and registers
each field it saves, by group, with its label, the value saved, the value now and a format:

```ts
const changes = provideChangeSet();
const invoice = changes.group("invoice", () => t("billing.invoice.title"));
invoice.field("dueDate", { label: () => t("billing.invoice.dueDate"), original: () => loaded.value?.dueDate, current: dueDate });
invoice.field("tags", { label: () => t("billing.invoice.tags"), original: () => loaded.value?.tags ?? [], current: tags, format: formatAsSet() });
const dirty = invoice.isDirty; // the bar's `dirty`: nothing else keeps a copy
```

| Exposes | What |
| ------- | ---- |
| `isDirty`, `group(id).isDirty` | whether the page, or a group, has changes |
| `isFieldDirty(group, key)`, `isGroupDirty(group)` | the same, for one field or group |
| `dirtyGroups` | the groups with changes, `{ id, label }`, in the page's order (`provideChangeSet({ order })`) |
| `diff` | group → field → `before` and `after` (`{ text, swatch? }`), or a set's `added` and `removed` labels |
| `count` | one per value changed, one per item added or removed |

It keeps no copy of any value: after a save `original` is the new value, after a cancel `current` is the saved one, and
the changes are gone. A field is registered until the component that registered it unmounts (or until the function
`field()` returns is called). The formats, all in core's utils, word a value in the screen's language:

| Format | Shows |
| ------ | ----- |
| `formatAsText(show?)` (the default) | the value, or `show(value)` |
| `formatAsColor(name?, paint?)` | a round swatch and the color's name (its hex upper case without one) |
| `formatAsTimezone()` | `America/Tijuana (UTC-07:00)` |
| `formatAsCurrency()` | `MXN — Mexican Peso` |
| `formatAsLanguage()` | `Spanish`, `Español` |
| `formatAsList(item?)` | a list in its order, joined: `Red, Green, and Blue` |
| `formatAsSet(item?)` | compared as a set; shown as the items added (green, `+`) and removed (red, `−`) |

With a change set, the page's `PageActionBar` offers **Review changes**: core's `KitDialog` (mood-ui's `Dialog`) with every change by group
(the group's name only when the page has more than one), each field's label and its value before (muted) → after
(emphasised), a color as its swatch, a set as added and removed badges, and two actions: Close (nothing happens) and
Save changes (the page's save). A part of the page with changes shows core's `UnsavedDot` (`group`): a warning dot (core's `StatusDot`: round, with a pulse that stops for `prefers-reduced-motion`) named
"Unsaved changes" by its tooltip and aria label. The settings page puts it on the tab of a section with changes; My profile's
cards beside their title. The settings sections register through `useSettingsForm`'s `label` and
`fields`, and the role editor through `useRoleEditor(id, { changes })`. A value that is saved the moment it is chosen
(the logo) is not a field.

A module's form built with vee-validate registers its fields the same way, against the record it loaded:

```vue
<!-- layers/billing/app/pages/dashboard/invoices/[id].vue -->
<script setup lang="ts">
import { getInvoice, updateInvoice } from "../../../services/invoices";

definePageMeta({ layout: "dashboard", auth: "required", permission: "invoices.view" });

const route = useRoute();
const { t } = useI18n();
const { can } = usePermissions();
const invoice = useAsyncState(async () => (await getInvoice(String(route.params.id))).data);
const form = useForm({ initialValues: { reference: "", currency: "USD", tags: [] as string[] } });
const [reference] = form.defineField("reference");
const [currency] = form.defineField("currency");
watch(invoice.data, (loaded) => loaded && form.resetForm({ values: { reference: loaded.reference, currency: loaded.currency, tags: [...loaded.tags] } }));

const changes = provideChangeSet();
const fields = changes.group("invoice", () => t("billing.invoice.title"));
fields.field("reference", { label: () => t("billing.invoice.reference"), original: () => invoice.data.value?.reference ?? "", current: reference });
fields.field("currency", { label: () => t("billing.invoice.currency"), original: () => invoice.data.value?.currency, current: currency, format: formatAsCurrency() });
fields.field("tags", { label: () => t("billing.invoice.tags"), original: () => invoice.data.value?.tags ?? [], current: () => form.values.tags, format: formatAsSet() });

const { onSubmit, isSubmitting, formError } = useFormSubmit({
  form,
  submit: (values) => updateInvoice(String(route.params.id), values),
  onSuccess: () => invoice.execute(),
});
</script>

<template>
  <div class="flex flex-col gap-6">
    <PageHeader :title="t('billing.invoice.title')" />
    <AsyncBoundary :status="invoice.status.value" :error="invoice.error.value" :loaded="invoice.hasLoaded.value">
      <InvoiceForm v-model:reference="reference" v-model:currency="currency" :error="formError" />
    </AsyncBoundary>
    <PageActionBar v-if="can('invoices.edit')" :dirty="changes.isDirty.value" :saving="isSubmitting" @save="onSubmit()" @cancel="form.resetForm()" />
  </div>
</template>
```

## Guided tours

Core's `KitTour` is mounted once by the dashboard's layout (`scope="workspace"`) and the admin's (`scope="platform"`). It gathers the
tours of `kit:tours` (and the steps other layers add to them on `kit:tour:steps`), reads what the person saw (`tours.seen`, through `useTourSeen()`), starts a page's tour by itself
(`useTourAutostart`: 600 ms after the page settles, unseen at its version, never in a support session, never over a dialog, once per page
view, never after a failed read, never with `NUXT_PUBLIC_TOURS_AUTO_START=false`) and runs the one `useTour().start(id)` asks for. A step
points at `data-tour="<tourId>.<anchor>"` or a shared `data-tour="<anchor>"` (`page.header`, `page.actions`, `page.toolbar`,
`page.action-bar`, `nav.search`, `nav.notifications`, `nav.profile`); `PageHeader` names its actions with a `display: contents` wrapper,
which the engine measures by its first child. While a tour runs, an SVG path in mood-ui's scrim (`--modo-scrim-solid`) shades the screen
with the target cut out at the person's corners, plus 8 px (a card pinned over the target's foot takes only the corner it sits on out of the cut, which becomes an L, and the 2 px ring follows the same outline); the shade takes every click, so the target cannot be clicked. The card is
mood-ui's `PopoverPanel` placed with its `usePopover()` (no click-outside, no Esc, no close on scroll: the tour handles those), centred
for a step with no target, and pinned to the bottom with the 16 px gutters below 640 px. Esc skips, the right arrow and Enter go on, the
left arrow goes back; the focus moves into the card (`role="dialog"`, `aria-modal`, labelled by the step's title), stays in it and goes back
where it was; each step is announced (`aria-live="polite"`). `useTour()` gives `available` (the tours of the page shown: the profile
menu's and the admin's menu's "Tour of this page"), `current`, `start(id)` and `resetSeen()`; My profile's "Tours" card and the admin's menu
empty the list. The guide is [Add a guided tour](guides/add-a-tour.md).

## Design rules

- Build screens from mood-ui components (`import { Table, Typography } from "mood-ui"`). ESLint fails
  on a plain `<button>`, `<input>`, `<select>` or `<textarea>` and names the component to use.
- Free text that can run past one line (a description, notes, a message, a body) goes in mood-ui's `Textarea` as it comes,
  never in a one-line `Input`: `:rows="3"`, `:max-length` at the API's limit and `show-counter`, as the template editor's
  body does with eight. When the API takes the text on one line (`PlainName`), bind `:model-value` and pass what is typed
  through core's `joinLines` on `@update:model-value`, so Enter or a pasted paragraph becomes spaces, not a refusal:

  ```vue
  <Textarea
    id="role-editor-description"
    :model-value="description"
    :label="t('rbac.create.description_label')"
    :rows="3"
    :max-length="500"
    show-counter
    full-width
    @update:model-value="(value: string) => (description = joinLines(value))"
  />
  ```
- A field the form cannot do without carries mood-ui's `required` (the asterisk of its label; `KitSelect` and core's
  `AddressFields` and `LocationPicker` pass it on), and a form that does not validate as the person types says which required
  field is missing when Save is pressed, in the field's `errorText`, instead of only keeping Save off (the new branch and
  new client pages do). A field that is optional carries nothing.
- The look of a screen follows the role of what is on it, not the screen. Two checks read the whole kit for it: `core/tests/consistency.test.ts`
  (every template of the layers, the app and the `kit:make-module` stubs) and the Playwright `consistency.spec.ts` (every screen the stubs
  serve, at 375 px). What they hold:

  | Thing | Look |
  | --- | --- |
  | The screen's primary action | `KitButton` solid (`normal`), `primary` (the default of a solid button) |
  | Delete, close, suspend, revoke, turn off, remove | `danger`, outline or solid as the place already does |
  | Everything else | `default`; a link that navigates is `variant="text"` with `to` (`primary`, as `TextLink` is) |
  | The cancel of a dialog | `outline`; ghost is only the page action bar's Cancel |
  | Buttons in a page's header and a dialog | One size, given by `PageHeader` and `KitDialog` (`BUTTON_SIZE_CONTEXT`): a page sets no `size` |
  | A status (active, pending, failed...) | A `Badge` `subtle` `small` with the color of `STATUS_TONES` (core): `statusTone(status)` |
  | A marker ("You", "Default", "Admin") | A `Badge` `subtle` `small`, `primary` |
  | A card's head | `KitCardHeader`: title, unsaved dot, line under it, actions |
  | An empty list, a missing record | `KitEmptyState` (subtle, medium, always an icon) |
  | Open a record | Pencil if the person can edit, eye if they can only look; the arrow out of a square only for a new tab or another host |
  | The home | "Home" in the menu, the breadcrumb and the title; every page's title is its menu label |
  | The user menu | `KitUserMenu`: who they are, account, help, preferences, Sign out (in view); "Your workspaces" (three rows at most, the current one first and checked, then "See all" with a search) only with more than one workspace; the language and the admin's color mode are one row each that opens a `KitChoiceDialog`; it does not scroll |
  | Two danger actions together | The reversible one (suspend, turn off, pause, revoke) `outline` + `danger`; the permanent one (close, delete) `text` + `danger`, last; resume or reopen is the primary button |

  `mood-kit/kit-button`, `mood-kit/kit-badge`, `mood-kit/kit-card-header` and `mood-kit/kit-empty-state` are the ESLint rules behind it.
  A page on a workspace's host wears that workspace's palette (the monochrome one when it has none or is down), never the platform's.
- mood-ui's components are used as they come: their own props, variants, sizes, colors and slots, laid out from
  outside. No forced utilities (`text-2xl!`), no selectors into their internals (`[&_.modo-…]`), no classes that fight
  their sizes, heights, colors or radius, no hand-made replacement of a control mood-ui has. ESLint
  `mood-kit/no-mood-ui-overrides` catches the first two, in `class` and in every `*Class` prop (`cellClass`,
  `wrapperClass`), in a template or in a script's column definitions, and a `SurfaceCard` without `:framed="false"`. Where mood-ui lacks something, use its closest option and
  list the gap below.
- Every button is core's `KitButton`, which wraps mood-ui's `PressButton` (it presses in and springs back) in mood-ui's `MorphTooltip` (core's `KitTooltip`) and requires the tooltip's text;
  an icon-only one also needs `ariaLabel` (ESLint `mood-kit/kit-button`, and `nuxt typecheck` for the tooltip). The
  text is one short line, two to five words and at most 40 characters, under a key with a `tooltips` segment, which a
  core test checks in every locale file (each plural form of a `one | many` message on its own). A button at the right edge takes `tooltipPlacement="top-end"` (`bottom-end`
  in the top bar). A link that stands on its own as an action is a `KitButton` with `to` (and
  `variant="text"` for a quiet one): an `<a>` with the page's address, opened by the router on a plain click, and by the
  browser for another host or `target="_blank"`. A link inside a sentence ("No account? Create one") is core's `TextLink`
  (`to`, `external` for a new tab): text in the primary color, underlined on hover, which keeps the line of the sentence,
  since mood-ui has no link component and a text-variant button has a control's height and padding.
  Its tooltip shows while a mouse rests on it and on keyboard focus, never on a touch (a tap on a phone shows none), and
  closes when the button is pressed and when the route changes, so it never stays over the dialog, drawer or page the
  button opened (`useButtonTooltip`, through mood-ui's controlled `open`).
  The button is the only element a `KitButton` puts in the page (the tooltip is teleported), so a class that lays it out
  in its parent (`ml-auto`, `self-center`) goes on it as `class`.
  A control that is its own element (a swatch, the profile menu's avatar, a choice card) gets core's `KitTooltip` alone
  around it, driven the same way (`:open` from `useButtonTooltip()`, its listeners on the control), so its tooltip never
  stays over the menu or the choice it opened; without `open`, `KitTooltip` opens on hover and focus (a badge, a note).
  A value picker is core's `KitSelect` (mood-ui's `MorphSelect`, `searchable` for a long list, `icon` for a leading glyph,
  `noneLabel` for an option of nothing chosen, first in the list, which shows for `null` and `""` and answers `null`);
  a set of ids is the same `KitSelect` with `multiple` and `v-model:values`. An action menu is mood-ui's `Menu` (`MenuTrigger`, `MenuContent`, `MenuLabel`, `MenuItem`,
  `MenuSeparator`). A switch is mood-ui's `GlassSwitch`. A card is mood-ui's `SurfaceCard` with `framed: false` (a single
  border, never its default inner frame): `<SurfaceCard :framed="false">`, which `mood-kit/no-mood-ui-overrides` requires.
  ESLint `mood-kit/kit-button` keeps mood-ui's `PressButton` inside `KitButton` and its `MorphTooltip` inside
  `KitTooltip`, and the plain `Button` and `Tooltip` out of the kit:

  ```vue
  <KitButton :label="t('billing.send')" :tooltip="t('billing.tooltips.send')" color="primary" @click="send.run()" />
  <KitButton :icon="TrashIcon" :aria-label="t('billing.delete')" :tooltip="t('billing.tooltips.delete')" variant="ghost" />
  <KitButton :to="KIT_ROUTES.login" variant="text" color="primary" size="small" :label="t('billing.sign_in')" :tooltip="t('billing.tooltips.sign_in')" />
  <p>{{ t("billing.no_account") }} <TextLink :to="KIT_ROUTES.signup">{{ t("billing.create_one") }}</TextLink></p>
  ```
- A choice between views or modes (all or unread, monthly or yearly prices, the default color or one of its own) is
  mood-ui's `Tabs` in the `line` variant, with what each shows in its panel (`#panel-<value>`, or `#panel` with `lazy` and
  `:keep-mounted="false"` when every tab shows the same thing for another value), never `Segmented`. A setting's value
  picked in a row of several (a notification's channel: at once, daily summary, off) is not a view: it stays
  `Segmented`.
- A card groups related fields and leaves no large empty area: fields that belong together share one card, laid out in
  columns on a wide screen (the platform's Brand card: name and color at the left, the logo at the right; the workspace's
  Identity section the same), rather than a narrow column with half the card empty, or a card for one field.
- In a table, a row's actions are outline `KitButton`s at its end (icons with their tooltip and aria label), only those its
  state allows, and the name is plain text, never a button or a link that opens the row: Open is an action like the others.
  The branches and the admin's workspaces are the model.
- Colors come from tokens. `mood-kit/no-raw-colors` fails on Tailwind palette classes (`bg-blue-600`,
  `text-white`), hex values, color functions that do not wrap a `var()`, and named colors in inline styles,
  `<style>` blocks and SVG attributes.
- The tokens: mood-ui's semantic classes (`bg-primary`, `text-foreground`, `bg-background`, `bg-muted`),
  `ink-*` for neutrals, `accent-*` for the kit's fixed blue, `danger-50` and `danger-800` for error
  surfaces, and `tenant-*` for the workspace's brand scale. They are defined in
  `frontend/app/assets/css/main.css`.
- Every source file has at most 300 lines, blank lines and comments not counted (ESLint `max-lines`).
- Light and dark mode both ship. mood-ui keeps the choice in `localStorage` (`modo-color-mode`), and a
  script in `<head>` applies it before the first paint.
- Inline `eslint-disable` comments do nothing: ESLint ignores inline config.

## i18n

- `en` is the default and fallback locale; `es` ships too. The URL carries no locale prefix; the choice is
  kept in the `i18n_redirected` cookie, then the browser's language is used.
- Every visible string, page titles included, goes through `t()`. ESLint fails on bare text in a template
  and in attributes such as `label` and `placeholder`; it cannot see strings in scripts or bound literals
  (`:label="'Email'"`).
- A message that counts something (`{count} members`, `{days} days`, `{total} steps`) has its plural forms, one and many,
  in every language where they differ (`"Your plan includes {count} member | Your plan includes {count} members"`), and the
  code passes the number that chooses the form: `t("team.tooltips.plan_members", { count }, count)`. The backend does the
  same with Laravel's `one|many` lines: `trans_choice()` in a mail, and a `DomainError` whose replacements carry an integer
  `count` is rendered in its plural form.
- Maps: core mounts every map through `useMapMount()` and loads MapLibre through `loadMapLibre()`; `LocationMap` is the
  picker's (one pin you move) and `createPointsMap()` draws a pin per point that only shows (the public page's).
- App messages are in `frontend/i18n/locales/<code>.json`; each layer's are in
  `layers/<name>/i18n/locales/<code>.json`, namespaced by layer (`core.*`, `rbac.*`). Every key segment is snake_case
  (`rbac.editor.save_with_count`); a core test fails on any other.
- Missing keys fall back to English at run time; a core test (`locales.test.ts`) fails when a locale file of the app or
  of any layer lacks a key `en.json` has, leaves one blank, or misses a literal key the layer's code asks for.
  `php artisan i18n:check` (part of `composer check`) covers the same files and also fails on a key English does not have,
  a placeholder (`{name}`, `@:key`) that differs from English's and a plural with fewer forms.
- mood-ui's own texts (table pagination, selects, dates, aria labels) follow the active locale through
  `ModoProvider` in `app.vue`. mood-ui ships `en` and `es`.

To add a language, run `php artisan kit:add-locale <code> --name=<Name>` and see [Add a locale](guides/add-a-locale.md).

### The public page's theme

`WorkspaceHomeHeader` and `WorkspaceHomeFooter` take an optional `wide` (a row of `max-w-7xl`), which `PublicPageBody` sets only for a
`wide` theme. `PublicPageSection` draws each block's box and its `data-surface` (`none`, `subtle`, `dark`, `brand`, `image`), and for a
dark, brand or image surface wraps it in a scoped `ModoProvider` whose tone comes from `utils/surface-contrast.ts`. The typeface is put
in the server's `<head>` by `usePageFont` (the family's `@font-face` rules and one `preload`, from `utils/page-fonts.ts`) and the page's
box sets `--font-sans`; the content security policy needs no change, because the files come from the app's own origin (`font-src 'self' data:`).

## The public page's inbox

`/dashboard/public-page/inbox` is one page, `pages/dashboard/public-page-inbox.vue`, with its path set by `definePageMeta` rather than by its file: a file under
`pages/dashboard/public-page/` would make the editor's `public-page.vue` a parent route and force a change to it. Its menu entry (order 86) is the longest match for the path,
so it is the one lit. It follows the kit's anatomy (`PageHeader`, `Tabs` with counts, `PageToolbar` with the search, mood-ui's `Table`, `ListPagination`) and opens a message in a `Drawer`.
`usePublicForms()` says whether a contact form is on a visitor's page (it takes messages) or anywhere else (drawn disabled).

## Known gaps in mood-ui

What mood-ui lacks, which the kit does not patch from outside (it uses the closest option and accepts the
difference):

- `Input` takes no `tabindex`, so the contact form's hidden field is a plain input kept out of reach with `inert` and off the screen.
- Core's `CaptchaWidget` pins Turnstile's light theme, so on a dark section of the public page the widget stays light.
- `ModoProvider` applies its `surfaces` and `palettes` only after mount, so a server-rendered dark, brand or image surface would first
  draw with the page's tokens. `PublicPageSection` sets `--muted-foreground`, `--primary`, `--primary-hover`, `--primary-active`,
  `--primary-subtle` and `--primary-foreground` in its own scoped CSS, from its tone; `surfaceContrast.test.ts` fails if mood-ui renames one.
- `Tabs` (the `line` variant) draws its indicator 1px under the tab list, inside a box that scrolls sideways (`.modo-tabs-scroll`), so
  the box scrolls 1px up and down too and a click may leave it scrolled by that pixel: the labels then sit 1px higher. The capture of the
  tablet's toolbar sets that box's `scrollTop` to 0 before it takes the picture.
- A dialog that grows after it opens (its body swaps for a taller one) keeps the place it settled at for the small one, out of the button that
  opened it, so a tall body opened from a button low on the page runs past the window. The kit opens a body that is much taller (the recovery
  codes of a first passkey) as a dialog of its own, which settles knowing its height.
- mood-ui has no font picker: the editor's Theme tab uses core's `ChoiceCard`, with a sample line drawn in each typeface.
- `TablePagination`, which core's `ListPagination` wraps, has no box to type a page (first, previous, next and last buttons, and "Page 2 of 5"), a fixed English aria label on its page-size select, and writes its range with a hyphen ("26-41 of 41").
- `MorphSelect`'s `outline` field has a darker border (the foreground at 22%) than `Input`'s and `Button`'s (`--input`, `--border`), and
  its sizes (28, 32, 40, 48px) do not match theirs (32, 36, 40, 48px) except at medium and large: the kit's toolbars use medium for every
  control and draw their selects `filled` (border at 10%), the closest to the search's.
- mood-ui has no drag and drop, no resizable divider, no focal point picker and no two-dimensional slider role. The canvas's dragging,
  its dividers and the focal picker (on the page and in the panel) are built from the kit's primitives on mood-ui's components, as
  `useBlockReorder` is; `useAutoScroll` is used as it comes.
- `Sidebar`'s collapse button has a fixed English aria label, so screen readers read it in English in any
  locale.
- mood-ui has no sortable list: the public page editor's block list reorders with a handle of its own, by pointer (mouse, pen or touch) and by the arrow keys, and announces the new position.
- mood-ui has no focal point picker (a photo to click where it must stay in view), no resizable divider between columns and no sortable list
  for elements: the public page's section editor uses two sliders for the focal point, steppers (`NumberInput`) for the widths and up, down and
  move buttons that announce the new place, the same as for the block list above. The drag and resize editor belongs to a later delivery.
- `Chart` always draws the last tick label of its x axis, centred on the end of the plot: it is cut off at the right edge, or lies over the one before. It has no end alignment and no way to leave a tick out that keeps its tooltip title, so the dashboard's series cards pass `x-format` that spells the last label only while the pointer is on the chart (DashboardSeriesWidget).
- `FileInput` has no way to be opened by code, and the editor must open the file chooser when the owner presses "Change image" on the
  page: the canvas's hidden input is opened through its inner `input`, which is not part of mood-ui's API.
- There is no floating toolbar component: the canvas's toolbar is a bordered card positioned by `placeToolbar` over the selected node.
- `Popover` takes a pick in the list of a `Select` inside it (the list is drawn outside the popover) for a click outside, and closes before the pick lands (always, with reduced motion). The dashboard's widget options keep it open when the pointer goes down on a `[role='listbox']` (`DashboardWidgetMenu`).
- `Accordion`'s header has a title only: the role editor puts a permission module's count after its name.
- `Accordion` keeps closed panels in the page, folded.
- `Tabs` has no slot for a tab's label and its `badge` is text: the settings page's unsaved dot is the tab's leading `icon`
  (a decorative component that draws core's `UnsavedDot`), and the tab's `ariaLabel` says "Unsaved changes".
- `FileInput`'s drop area always has its own Browse button; its one-line variant does not fit its hint and Browse in
  its frame, so the logo uploader uses the drop area in both states. It has no slot for the file it holds and no way to open
  the picker from outside, so a logo that is already there is core's `LogoPreview` (centered, with its trash button at the
  top right) over the drop area, which becomes "Replace logo".
- The kit has no per-workspace color mode or corner style: both are the signed-in person's (`useUserTheme`), so the
  onboarding's "Its look" step offers them as the person's own, saved as they are picked, next to the workspace's brand color.
- `SurfaceCardBody` keeps its content's height, so a row of cards cannot put their buttons at the same height on their
  own: the billing layer's `PlanCard` lays the body out as the card's growing column (`flex flex-1 flex-col`).
- `SurfaceCard` has no chosen state: a choice card is a `SurfaceCard` with a `Radio`. Its `as="button"` card is a
  `<button>`, which cannot hold the radio, so the choice card is an `interactive` card that takes the pointer and the radio
  is the control.
- `PageHeader` keeps its actions beside the title at every width: core's `PageHeader` turns the `primary` and `secondary` ones into one floating button
  below `sm`, and moves `actions` to its `hero` slot.
- `PageHeader` decides whether it has a subtitle when it mounts, so a subtitle slot that appears later is not shown.
- `Tabs` always renders its panels after the bar, so it cannot sit inside a header as a bar alone.
- A `MorphSelect` takes the value `""` for nothing chosen and shows its placeholder, so an option whose value is `""`
  never shows as chosen: core's `KitSelect` gives that option with `noneLabel` instead.
- A `Dialog` closes on a pointer down outside its panel, and a `MorphSelect`'s list and a `DateField`'s calendar are
  teleported out of it: a dialog that holds one is `KitDialog` with `:dismissable="false"`, closed by its button and its
  actions only.
- `SearchInput`'s clear button has no tooltip and takes none from outside. After a row is chosen it keeps the focus and
  opens its list again when the field empties: the search palette blurs the field when a row is chosen. Its results are
  drawn in a popover outside its own box, and no part of it can be put inside a dialog or a sheet, and the popover measures the page's
  height, not what the on-screen keyboard leaves. So on a phone the search is a full-height `Sheet` (`SearchSheet`) holding the field
  with no dropdown and `SearchResultList`, the kit's own list with the rows of mood-ui's dropdown (a listbox, arrows and Enter as there),
  padded by the keyboard's height (`useKeyboardInset`).
- `AvatarUpload` calls one `save` listener twice for a photo (it is both its `onSave` prop and its `save` event): My
  profile sends the photo once and answers both calls the same. Its picture's `alt` is fixed Spanish in any locale.
- mood-ui has no text link: a link is its text `PressButton` as an anchor, with a control's height and padding.
- `paletteFromHex` places the chosen color at shade 700, and mood-ui's light primary is shade 600, so a brand color shows
  lighter on buttons than its swatch (teal `#14b8a6` paints buttons `#18ddc7`), and some colors darker (violet `#8b5cf6`
  paints them `#500de8`). The kit uses the palette as mood-ui derives it.
- `ModoProvider` writes the brand tokens (`--primary*`, `--modo-primary-*`) only after it mounts, so the server's HTML has none and the
  first paint, or a visitor with JavaScript off, shows mood-ui's blue until hydration. The kit renders the same tokens in `<head>`
  on the server (`useBrandTokensHead()`); mood-ui does not export `hexToOklchString` or `pickForegroundOklch`, so `brand-css.ts`
  mirrors them, and a test compares its output with what ModoProvider writes: check it again on every mood-ui upgrade.
- `PageHeader` has no prop for the title's heading tag: at its default size the title is always an `h2`, and `as` only
  sets the root `header` tag.
- `PageHeader`'s title is bold, heavier than every other heading, with no prop for its weight.
- A vertical `Stepper` has no space between its steps: the setup wizard lists its steps in the kit's own list.
- `Stepper` names its list with a fixed English aria label ("Stepper"), as signup's screens read it.
- In dark mode, dividers and an unchecked checkbox's border are under 3:1 against the surface.
- `ColorPicker`'s chip has no outline: `#000000` disappears on a dark field.
- mood-ui has no tour (a shade with a cut and a card that walks a page): core's `KitTour` builds one on mood-ui's `usePopover()` and
  `PopoverPanel` as they come, with its scrim token. `PopoverPanel` passes on only its `class` (`inheritAttrs: false`), so the card's
  `role`, `aria-modal` and test id sit on an element inside it.

## Tests

Layer tests are Vitest files in `layers/<name>/tests/`, with coverage enforced per file over the `.ts` files
of each layer's `app/` (and of `shared/`); `.vue` files and type-only files are not measured. Visual tests are
Playwright specs in `frontend/tests/e2e/`, compared against screenshots in light and dark mode. See
[Testing and quality gates](guides/testing.md).
