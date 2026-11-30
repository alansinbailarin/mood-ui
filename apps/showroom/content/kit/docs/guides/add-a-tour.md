# Add a guided tour

A guided tour walks a person through one page: a few cards, each pointing at a part of the page, that say what the place is for and the
one or two things people do there. It starts by itself the first time someone opens the page (once per version of the tour), can be
skipped with Esc or the close button, and comes back from "Tour of this page" in the profile menu. This guide gives a page of your own a
tour. The kit's pages already have theirs: the home, Clients, the public page's editor and inbox, Team, Settings, My profile's Security, and the admin's
overview, workspaces, plans, Sign-in and flags.

## Before you start

- Your page is in the dashboard's layout (`definePageMeta({ layout: "dashboard" })`) or the admin's (`layout: "platform"`): core's
  `KitTour` lives in those two layouts and nowhere else, so a tour never shows on a sign-in, the onboarding wizard or a public page.
- Your layer has i18n files with `en` and `es` (and every language the app has).

## 1. Name the parts of the page

A step points at an element by its `data-tour` attribute. Put it on the element that already carries the part's `data-testid` (or on a
component whose root is one element):

```vue
<KitButton :label="t('booking.export')" ... data-testid="booking-export" data-tour="booking.list.export" />
```

The engine looks for `data-tour="<tourId>.<anchor>"` first, then `data-tour="<anchor>"`, and takes the first element that shows (one
that is hidden, inert or has no size is skipped). So name your page's own parts after the tour (`booking.list.export`), and use the
anchors the kit already puts on every page for the rest:

| Anchor | Where |
| ------ | ----- |
| `page.header` | core's `PageHeader` |
| `page.actions` | the actions of `PageHeader` (New, Import, Customize) |
| `page.toolbar` | core's `PageToolbar`, and so `KitListToolbar` |
| `page.action-bar` | core's `PageActionBar` (the bar that saves) |
| `nav.search`, `nav.notifications`, `nav.profile` | the top bar's search, bell and menu, in the workspace and in the admin |

Frame the smallest thing that the step is about: where the card goes follows the target's size (below it, above it, or pinned to the
bottom of the screen with only the visible part cut out when it is taller than the screen). mood-ui's `Tabs` root holds its panels
too: add `data-tour-frame="tablist"` next to its anchor and the tour frames the line of tabs only.

An attribute changes nothing on screen and no capture.

## 2. Write the tour

A plugin of your layer pushes it on the `kit:tours` hook, with core's `defineTour()`:

```ts
// frontend/layers/booking/app/plugins/booking-tours.ts
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.hook("kit:tours", (tours) => {
    tours.push(
      defineTour({
        id: "booking.list",
        version: 1,
        scope: "workspace",
        route: "dashboard-booking",
        steps: [
          { id: "header", target: "page.header", title: "booking.tours.list.header.title", body: "booking.tours.list.header.body" },
          { id: "toolbar", target: "page.toolbar", title: "booking.tours.list.toolbar.title", body: "booking.tours.list.toolbar.body" },
          { id: "export", target: "export", placement: "bottom-end", title: "booking.tours.list.export.title", body: "booking.tours.list.export.body", when: (ctx) => ctx.can("booking.export") },
        ],
      }),
    );
  });
});
```

| Key | Meaning |
| --- | ------- |
| `id` | `^[a-z][a-z0-9_.-]{1,63}$`. A later registration of the same id replaces the earlier one, so a layer of yours can rewrite a kit tour. |
| `version` | A whole number from 1. Bump it when the steps change much: everyone who saw an older version sees it again. |
| `scope` | `workspace` (the dashboard) or `platform` (the admin's panel). |
| `route` | The route's name (`dashboard-booking` for `pages/dashboard/booking/index.vue`), or a test: `(route) => route.path.startsWith("/dashboard/booking")`. |
| `steps` | Three to six. Each has an `id`, a `target` (none: a card in the middle of the screen), `title` and `body` (i18n keys), and maybe `placement` (`bottom-start`, the default, `bottom-center`, `bottom-end`, `top-start`, `top-center`, `top-end`; the engine picks the side that fits, see below), `when(ctx)` and `before(ctx)`. |
| `autoStart` | `false` keeps the tour for "Tour of this page" only. |
| `after(ctx)` | Runs when the tour ends, finished or skipped, to put back what a `before` changed. |

`ctx` has `router`, `route`, `can(permission)` (the workspace's), `hasFlag(slug)` (the platform flags of the workspace), `plan`, `isPhone`
and `t`. A step whose `when` is false, or whose target is not on the page after 1.5 seconds, is skipped, and the progress ("2 of 4")
counts only the steps that show; a tour with no step to show does not start. A `before` that fails (or a `when` that throws) skips its
step and nothing else. Use `before` for a part that is behind a tab: switch to it there, and switch back in `after`.
For a step about a part that may not be on the page (a way to sign in the platform did not turn on, a settings tab the person does not
have), give it `when: () => anchorOnPage("<tourId>", "<anchor>")` (core): it asks whether the part is in the page, hidden or not, so
the step is left out at once instead of waiting 1.5 seconds for a target. The settings page shows a tab by its address: a step about one
does `before: (ctx) => showSettingsSection(ctx, "<slug>")` and the tour's `after` is `restoreSettingsSection` (what the settings tour and the
client portal's added step do).

Each registration on `kit:tours` runs on its own: a plugin that throws (or rejects) loses only its own tours, is reported on the
console in development, and never stops the others.

### Where the card goes

The card goes below its target when it fits, else beside it (right, then left, level with its top, inside the content), else above it
when the target is low on the screen (never over the top bar or the page's head), else the page scrolls to bring the target's top under
the top bar. A target too tall for any of that gets the card pinned to the bottom of the screen, and only the corner of the target
under the card is cut away from its light (the rest stays lit, the ring follows it). On a phone the card is always at the bottom. So frame the smallest thing the step is about (the first
widget, not the grid), and let `placement` only choose the alignment.

### Remove or replace a kit tour

A tour is identified by its `id`, and the last registration of an id wins. To **replace** a kit tour (`clients.list`, `dashboard.home`,
`team.list`, `settings.page`, `auth.security`, `public_page.editor`, `public_page.inbox`, `platform.home`, `platform.workspaces`, `platform.plans`, `platform.sign_in`,
`platform.flags`), register your own with the same id from a plugin of your layer: layers load after the kit's, so yours comes later.
To **remove** one, register that id with `autoStart: false` and a `route` that never matches, for instance
`route: () => false`; its steps may be one placeholder step (a tour needs at least one). To keep the tour but not start it by itself,
`autoStart: false` is enough: it stays in "Tour of this page". To remove them all, set `NUXT_PUBLIC_TOURS_AUTO_START=false`.

### Add a step to another tour

An add-on or a layer can add a step to a tour it does not own, for instance the AI add-on's launcher on the home's tour, without
replacing the tour. A plugin of yours pushes it on `kit:tour:steps` with `defineTourSteps()`:

```ts
// frontend/layers/booking/app/plugins/booking-tour-steps.ts
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.hook("kit:tour:steps", (contributions) => {
    contributions.push(
      defineTourSteps({
        tour: "dashboard.home",
        after: "period",
        steps: [
          { id: "booking.launcher", target: "launcher", title: "booking.tours.home.launcher.title", body: "booking.tours.home.launcher.body", when: (ctx) => ctx.can("booking.view") },
        ],
      }),
    );
  });
});
```

| Key | Meaning |
| --- | ------- |
| `tour` | The id of the tour that receives them. A tour no layer registers is ignored, with a warning on the console in development. |
| `after` | The `id` of the step they go after, one of the tour's or one an earlier contribution brought. None, or one the tour does not have: at the end. Two layers after the same step keep the order they registered in. |
| `steps` | Steps like the tour's own (`id`, `target`, `title`, `body`, `placement`, `when`, `before`). Prefix their ids with your layer's name: one that repeats an id of the tour is left out. |

They are steps like any other: a `when` that is false, or a target that is not on the page after 1.5 seconds, skips them, and the
progress counts only the steps that show. Point them at an anchor of your own (`data-tour="dashboard.home.launcher"`, or a shared
`data-tour="launcher"`) as in step 1. The words are keys of your layer, in every language. Keep a tour short: add one or
two steps, not a tour.

Adding steps does not change the tour's `version`, so no one who already saw the tour sees it again by itself: the new steps show on "Tour
of this page" and on a first view. The registration is asked after `kit:tours`, so it does not matter which layer loads first, and a
plugin that throws loses only its own steps. The kit's tours and the output of `kit:make-module` do not change.

## 3. The words

Every `title` and `body` is a key of your layer, in every language: a title of two to five words, a body of one or two short sentences,
no emoji and no dash between words. Say what the place is for and the one or two things people do there; do not list every button.

```json
"tours": {
  "list": {
    "header": { "title": "Your bookings", "body": "Every booking of your workspace, the next ones first." },
    "toolbar": { "title": "Find a booking", "body": "Search by name and narrow the list by day or state." },
    "export": { "title": "Take the list with you", "body": "Export the bookings you see as a CSV file." }
  }
}
```

Core's `registeredTours.test.ts` fails on a tour whose route does not exist, whose words are missing in a language or carry a dash, or
that has fewer than three or more than six steps.

## A module made with kit:make-module

`php artisan kit:make-module Bookings --tour` (or `"tour": true` in a `--from` spec) writes the list page's tour: a plugin
(`app/plugins/<name>-tours.ts`) on the header, the toolbar, New (for whoever manages the module) and a row's actions, its test, and its
words in every language (from the `ui.tour.*` phrases of `backend/packages/Support/resources/module-phrases/<locale>.php`). A module
made without `--tour` is exactly what it was. To add a tour later, write the plugin by hand as in step 2. An app whose own phrase file
(`backend/resources/module-phrases/<locale>.php`) is older than the tour is refused with the lines to copy.

## An add-on

An add-on's layer registers its tours on `kit:tours` like any layer, and its words live in its own locale files.

## What a person saw

What a person finished or skipped is kept on the server as `tours.seen`, `{ "seen": { "booking.list": 1 } }`: among the workspace's
preferences for a member (`/me/preferences/tours.seen`, see [Settings](../packages/settings.md#the-persons-preferences)) and among the
admin's own for a super admin (`/platform/me/preferences/tours.seen`, see [Platform](../packages/platform.md#the-admins-own-preferences)).
A tour starts by itself 600 ms after the page settles, when that list says it is unseen at its version, never in a support session,
never over an open dialog or drawer, and at most once per page view. If the list cannot be read, no tour starts by itself. "Tour of this page"
is offered only when at least one step may show for that person (its `when`). Past 300 tours kept, the ids of no registered tour are
forgotten first and then the rest from A to Z, whatever order the server returns them in. "Show the tours
again" on My profile (the admin: in their menu) empties it. A public demo starts every visitor with an empty list.

`NUXT_PUBLIC_TOURS_AUTO_START=false` keeps every tour for "Tour of this page" only.

## The search palette

Nothing to do: a page's tour also shows in the global search's palette, in the workspace and in the admin, as the command "Tour of this
page" under "Actions" (type `tour`, `recorrido`, `help` or `ayuda`). Like the profile menu's item, it appears only when the page has a
tour with a step this person may see, and it starts the first one. Other layers can add their own commands with `kit:search:commands`
(see `docs/frontend.md`).

## Not yet

A tour that spans several pages, a tour that waits for the person to click the real page, and numbers about tours.
