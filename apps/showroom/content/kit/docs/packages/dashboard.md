# Dashboard

The home of the dashboard: a card for each thing a person may want to know at a glance. Dashboard keeps one table, `dashboard_layouts` (the
layouts of the home), and knows nothing of members, branches or clients. It holds a registry of **widgets**: each package declares its own, with the
permission and the plan feature it needs, and Dashboard gathers the ones a person may see.

Dashboard depends on Support, Tenancy, and the contracts of Auth, Rbac and Plans, and on Rbac's `MemberRoles` and
`WorkspaceRoles` (whose role a person holds, and the roles to arrange). No package depends on Dashboard except
through its contracts: a package that adds a widget implements `MoodKit\Dashboard\Contracts\*`, and Dashboard never names it.
Plans cannot register widgets (Dashboard depends on Plans), so the widget of the plan's usage belongs to Dashboard.

## Widgets

A widget is one card of the home. A package declares its widgets with a `DashboardWidgetProvider`, bound and tagged
`dashboard.widgets` from its service provider:

```php
$this->app->tag([NotesDashboardProvider::class], 'dashboard.widgets');
```

| Contract | What it is |
| -------- | ---------- |
| `MoodKit\Dashboard\Contracts\DashboardWidgetProvider` | `dashboardWidgets()`: the list of `DashboardWidget` the package declares |
| `MoodKit\Dashboard\Contracts\DashboardWidget` | one widget, field by field below |
| `MoodKit\Dashboard\Contracts\WidgetData` | `for($tenantId, $userId)`: the data of the widget, a JSON object with camelCase keys, or `null` when there is nothing to show now (the widget is left out) |

A `DashboardWidget` has:

| Field | What it is |
| ----- | ---------- |
| `key` | `<package>.<what>` in lowercase letters, digits and `_` (`clients.overview`), unique among every widget; the frontend registers its component under this key |
| `labelKey` | the translation key of the card's title, with a line in every language the kit speaks |
| `data` | the class that works out the data: it implements `WidgetData` and is resolved from the container |
| `size` | `small`, `medium` or `large`; `small` by default. It sets the sizes a widget comes in when it says none of its own (below) |
| `order` | where the card goes among the others, smallest first (0 by default); widgets with the same order go by key |
| `permission` | the permission the person needs for the widget to be shown at all, as Rbac names it (`clients.view`), or `null` for any member |
| `feature` | the plan feature the workspace needs (null: none), a feature slug as Plans names them (`notes_premium`, no dots) |
| `widths` | the columns (1 to 4) a person may give it on the home's grid; null takes its size's (every size: 1, 2, 3 and 4) |
| `width` | the columns it starts at; null takes its size's (`small` and `medium` 2, `large` 4) or, if the widget leaves that out, the first it allows |
| `heights` | the rows (1 or 2) a person may give it; null takes its size's (1 and 2) |
| `height` | the rows it starts at; null takes 1, or the first it allows |
| `configurable` | `true` for a widget whose items hold settings of their own (the custom chart): it may repeat in a layout, never sits in the kit's own, and its data implements `ConfigurableWidgetData` |
| `showsUnset` | the last parameter: a configurable widget that shows something with no settings and reads nothing per item (quick actions); see below. `needsSettings()` is `configurable && ! showsUnset` |
| `flag` | the platform flag that must be on for the workspace (null: the module's own `<package>.enabled` when the platform declares one, else none) |

A widget of a module whose platform flag is off is neither offered in the catalog, nor saved in a layout, nor drawn on the home.
The module's switch is found by convention: the first word of the widget's key is the package, and `<package>.enabled` is its
flag (`projects.enabled` for `projects.overview`), so a module that follows it needs nothing in its widget's declaration. A widget
that gates on another flag names it in `flag`. A layout that holds the widget keeps it while the flag is off and draws it again when
it is on.

`MoodKit\Dashboard\Contracts\ConfigurableWidgetData` is the optional interface next to `WidgetData` for a widget that takes
settings or field filters, with three methods:

- `settingsRules()`: the shape of its own settings, as Laravel rules under `settings` (never `range`, `filters` or `title`: any widget may have a title of its own, see below).
- `filtersFor($tenantId, $userId, $settings)`: the fields an item may be filtered by for that person (`$userId` null checks a role's
  layout as the workspace); it throws `SettingNotAllowed` for what is not there or not allowed.
- `forSettings($tenantId, $userId, $settings, $range, $filters)`: its data for an item, with typed filters applied as bound values.

**`showsUnset`.** A configurable widget with no settings is, by default, a widget that still has to be set up (the custom chart with no
dataset): it is not in the kit's layout and is offered only by "Build one". A widget that has a sensible default with no settings and
reads nothing per item declares `showsUnset: true`: it sits in the kit's layout, is offered in the catalog's list to add, and is
never counted as a custom chart (so it does not take one of the 8). The registry refuses `showsUnset` without `configurable`. Quick
actions is the example: `new DashboardWidget('dashboard.quick_actions', ..., configurable: true, showsUnset: true)`. Existing
declarations keep their meaning (`showsUnset` is false).

A widget's data is asked as the workspace, by someone who has the widget's permission and feature. It should work out its
numbers **with the same rule as its package's own list** (its visibility, the branch, the trash), so the home never shows
what the list hides. Keep it cheap: counts and a few values, never a list of people.

The registry checks every widget on first use and fails loudly (`InvalidRegistry`) on a key that is not
`<package>.<what>` in lowercase, a key declared twice, a size other than the three, or data that does not implement
`WidgetData`. It also refuses widths outside 1 to 4 or heights outside 1 and 2, a value twice or an empty list, and a start
the widget does not allow.

## The kernel's widgets

| Key | Permission | Size (columns, rows) | Order | What it shows |
| --- | ---------- | -------------------- | ----- | ------------- |
| `dashboard.quick_actions` | any member | 1 to 4 columns from 2, 1 row | 5 | the top bar's Create actions the person may use |
| `dashboard.pending` | any member | 1 to 2 columns from 2, 1 or 2 rows from 1 | 6 | what waits for the person |
| `dashboard.activity` | any member | 2 to 4 columns from 2, 1 or 2 rows from 2 | 85 | the newest audit entries the person may open |
| `dashboard.plan_usage` | `subscription.view` | medium | 90 | the plan and its limits |
| `dashboard.custom` | any member | medium, repeatable | 95 | a chart the person builds |

| Key | Package | Permission | Size | Order | Data |
| --- | ------- | ---------- | ---- | ----- | ---- |
| `dashboard.plan_usage` | Dashboard | `subscription.view` | medium | 90 | the plan's name in the language of the request, and for each limit the installed packages register (in their order) its `resource`, `label`, `period`, `limit` (null: none) and `used` |

The plan widget is the workspace's whole: it never follows the branch, and it shows the same limit and use Plans holds
(`ReadsCatalog`, `ReadsPlan` and `ReadsQuotas`; the lower limit while a move to a lower plan waits). It belongs to
Dashboard, not to Plans, because Plans cannot depend on Dashboard (Dashboard asks Plans for the features of a plan). It is
declared by `MoodKit\Dashboard\KernelWidgets`, tagged `dashboard.widgets` from the service provider, after the packages'
counts. Its card is the dashboard layer's `DashboardPlanUsageWidget` (registered for `dashboard.plan_usage` by the layer's
`dashboard-home` plugin): the plan's name, and for each limit what is used with a bar colored by how full it is (core's
`quotaView`), or "used, no limit" when it has none. The clients' widget draws two cards, so it starts at 4 columns.

## Recent activity

`dashboard.activity` shows the newest entries of the audit trail that a person may open: who did what to which record, when, and a
link to it. It never shows what changed (`before`, `after`), an email, or who acted for the person.

- **Which entries.** Those of a kind of record whose dataset the person may read (its permission, platform flag and plan feature); of
  the verbs `created`, `updated`, `restored`, `deactivated` and `reactivated` (the last word of the action); of the branch of the top
  bar and of none; and whose record the person may read now in that dataset, through its source and its scope. A deleted record is
  not in its source, so its entries never show.
- **Kinds.** Every dataset with a link is a kind by itself: its resource type is its model's class name, which is what Clients,
  Projects, Branches and every module of `kit:make-module` write in their audit. When your audit names its records another way,
  declare the kind:

  ```php
  final readonly class NotesActivity implements ActivityProvider
  {
      public function activityKinds(): array
      {
          // The audit writes `Note` with the note's id; its dataset is `notes.notes`; its page is the dataset's link.
          return [new ActivityKind('Note', 'notes.notes')];
      }
  }
  // In the service provider: $this->app->tag([NotesActivity::class], 'dashboard.activity');
  ```

  `key` names the dataset's column the entry's resource id is (`'id'` by default; Team's is `user_id`), `link` its page when the
  dataset's link is not it (`{id}` is the resource id). A declared kind overrides the derived one of the same resource type.
- **Cost.** One read-only transaction, `dashboard.activity.timeout_ms` (1000) and what is left of the home's time: the trail (the
  newest `scan`, 50), one statement per kind found, the names. It shows the first `shown` (10).

## Pending

`dashboard.pending` lists what waits for the person: unread notifications, open invitations (for whoever may invite) and the
onboarding steps left (for whoever may set the workspace up), each with a count and a link of the app, or "All caught up". The
contract is Support's (`MoodKit\Support\Contracts\Pending\PendingSource::pendingFor($tenantId, $userId)` returning `PendingItem`s),
not Dashboard's, because Notifications and Onboarding would otherwise depend on Dashboard and close a cycle. A package tags its
source `dashboard.pending`; the kit's three are `notifications.unread`, `team.invitations` and `onboarding.steps`. One source that
fails is reported without its message and the others still show. A source of a module has an example in
[Add a dashboard widget](../guides/add-a-dashboard-widget.md#something-waiting-for-a-person).

## Quick actions

`dashboard.quick_actions` draws the buttons of the top bar's Create actions (`kit:topbar:actions`) that the person may use, all of
them in the menu's order or, with `settings.actions`, the ids of the person's own, in their order (1 to 12, each matching
`^[a-z][a-z0-9_-]{0,39}(\.[a-z0-9_-]{1,40}){0,3}$`, no repeats). The backend only declares the widget and validates the list; the
browser decides which actions a person may use (permission, plan quota, impersonation, as in the Create menu), and an id it does not
know is dropped, never followed. A role's panel lists every action of the app, since each member sees only the ones they may use.

## Layouts

The home is a grid of four columns on a wide screen (two on a tablet, one on a phone). A **layout** is the ordered list of widgets
on it, each with its width (1 to 4 columns) and height (1 or 2 rows): `{ "id": "<uuid>", "widget": "clients.overview", "w": 4, "h": 1 }`.
There are no coordinates: the grid fills itself strictly in the layout's order, so one layout works on every screen and what you
arrange is where it sits. The grid is never `dense`: a dense flow would fill an empty cell with a later widget, and a widget added
last (or one that has nothing to show the person and is left out of the home) would jump up the page after saving. A layout that mixes
widths may leave a hole (a 3-column widget beside a 2-column one, say); the editor shows the same grid, so it is seen and fixed there.
Keyboard and screen reader order follows the list. A widget that moves glides to its new place (off under reduced motion). A layout
holds at most 24 widgets, each once.

A person's home is, in this order:

1. their own layout, when they saved one;
2. else their role's (a member holds one role per workspace), when someone who holds `dashboard.manage_layouts` saved one;
3. else the kit's: every widget they may see, in the registry's order, at the size it starts at.

What a layout holds is never an error when the home is drawn. A widget that is gone, that the plan or the person may not have,
or that is there twice is skipped, and a size the widget no longer comes in becomes the nearest one it does. A widget installed
after a layout was saved is not added to it: it is offered in the editor's catalog. A role's layout keeps a widget its editor may
not see, since the role's people may; each person's home only ever shows what they may see.

`dashboard_layouts` holds one row per role (`role_id`) or per person (`user_id`), never both, with `items` (`jsonb`) and a
`version`. Row-level security is forced: the workspace's wall, and a restrictive policy by which a personal row is seen and written
by its person alone, while every member reads the rows of roles. A save names the version it loaded (0 for none). An older one
changes nothing and answers 409 `dashboard.layout_changed` with `meta.currentVersion`.

`dashboard.manage_layouts` ("Arrange dashboards") lets a person arrange the layout of any role of the workspace. It is not the
owner's alone, so the owner and the manager get it through their templates. Anyone arranges their own home without it. A super
admin acting as the person may read the home but never save or restore a layout.

## Views and the period

A widget may declare how it is drawn and whether it follows dates, with four parameters that come after the sizes:

| Parameter | Default | Meaning |
| --------- | ------- | ------- |
| `views` | `null` | The views a person may pick, of `WidgetView::ALL`: `number`, `line`, `area`, `bar`, `donut`, `list`. `null`: the widget draws itself with its component, as before. No gauge, no stacked bars. |
| `view` | `null` | The view it starts at; `null`: a line when it has one, else its first. |
| `rangeable` | `false` | It follows the dashboard's period or a range of its own; its data implements `WidgetDataInRange`. |
| `filters` | `[]` | The fields it may be filtered by (`WidgetFilter`). Declared from a later version: the registry refuses any now. |

A widget with views puts its series under `data.series`: `WidgetSeries::toArray()` for a figure over time
(`{value, previous, points: [{at, value}], bucket, unit}`, the unit being `count`, `money` or `number`; money in major units,
as the workspace's currency writes it) or `WidgetCategories::toArray()` for parts of a whole (`{value, categories: [{key, label,
value}], unit}`). A widget with views that forgets it is sent `failed` and reported. The `number` view of a widget with a
component is its component; every other view is drawn by the dashboard from `data.series`. Its `value` is what the series
counts (for a count, the sum of its points: the clients added or the members who joined in the period, never a total), because
the headline of a line is read with the caption of the days it counts ("Added in the last 30 days") and compared with the
period before. The total (the clients visible, the invitations waiting) goes in the widget's own data, and its layer's frontend
entry puts it under the figure (`note`; see [Frontend](../frontend.md), `kit:dashboard:widgets`). A widget with a caption sends
the days it counts as `recentDays` and `recentPreset` (`null` for days of its own), as Clients and Team do.

**The period.** `GET /dashboard`, `GET /dashboard/widgets/{key}` and the preview take `?period=` (`7d`, `30d`, `90d`, `12m`);
without it, the person's `dashboard.period` (a key of Settings' `user_preferences`, written by
`PUT /me/preferences/dashboard.period`), else `30d`. `7d` and `30d` are drawn by day, `90d` by ISO week (from Monday), `12m` by
month. Days are UTC. The answer says which: `period: {preset, from, to, bucket}`. A rangeable widget answers `forRange()` with the
figures of the period and of the one before it (as many days right before; for `12m`, the same twelve months a year back), and the home shows the change as
a trend in percent. Settings' list of periods equals `WidgetRange::PRESETS` (a test keeps them in step).

**An item's settings** (the public format, also for the AI add-on later):

```json
{ "id": "...", "widget": "clients.overview", "w": 4, "h": 1, "view": "bar",
  "settings": { "range": { "preset": "90d" }, "filters": [] } }
```

`range` is `{preset}` or `{from, to}` (plain days, 2000 to 2100, at most 366 days, `to` not before `from`); without it the widget
follows the period, and a range of its own shows as a chip on the widget. `filters` take at most 8 `{field, op, value}` (`op`:
`eq`, `in`, `between`) and only fields the widget declares. A saved item whose view the widget no longer offers is drawn in its
default view; settings that no longer hold are dropped, and the item's id goes to `layout.review` (the answer of the home) so a
person may look again. Drawing a home never fails on what a layout holds.

**Preview.** `POST /dashboard/widgets/preview` with `{item: {widget, view?, settings?}, period?}` works one item out with the
checks of a save, writes nothing, and takes the limiter `dashboard-preview` (`dashboard.previews_per_minute`, 60). The settings
panel of the editor calls it 400 ms after each change.

| Code | Status | Field | When |
| ---- | ------ | ----- | ---- |
| `dashboard.view_not_allowed` | 422 | `items.N.view` | a view the widget does not come in |
| `dashboard.range_not_allowed` | 422 | `items.N.settings.range` | a range for a widget that does not follow dates |
| `dashboard.filter_not_allowed` | 422 | `items.N.settings.filters.M.field` | a field the widget does not declare |
| `validation.item_range` | 422 | `items.N.settings.range` | not a preset nor two valid days |
| `validation.item_range_end` | 422 | `items.N.settings.range.to` | a last day after today (a range saved earlier still draws) |

## The custom chart

"Built by you" (`dashboard.custom`, declared by the kernel's widgets) charts any dataset a person may read. It is **configurable**: a
layout may hold it more than once, each item with its own settings and title, and it is never in the kit's own layout. The editor
builds it ("Add widget", then "Build one").

### Its settings (v1, public)

```json
{
  "id": "6f1c0e8a-2b7d-4c1e-9a55-0f2d3b4c5d6e",
  "widget": "dashboard.custom",
  "w": 2,
  "h": 1,
  "view": "line",
  "settings": {
    "schema": 1,
    "title": "Paid invoices by month",
    "dataset": "invoices.invoices",
    "metric": "sum:amount",
    "groupBy": { "column": "paid_at", "bucket": "month" },
    "range": { "preset": "12m" },
    "filters": [{ "field": "status", "op": "eq", "value": "paid" }]
  }
}
```

| Key | What it holds |
| --- | ------------- |
| `schema` | `1`. A later kit that changes a meaning writes another number and keeps reading `1`. A row whose schema the kit does not know is drawn empty and marked "Check its setup". |
| `title` | 1 to 60 plain characters: the card's title (see "A title for any widget" below). |
| `dataset` | a dataset's key the person may read (`GET /dashboard/datasets`). |
| `metric` | `count`, or `sum`, `avg`, `min` or `max` and `:` and a numeric column the person may read. |
| `groupBy` | absent or `null` (one figure); `{column, bucket?}` for a date or date-time column (`day`, `week`, `month`; absent: the bucket of the days); `{column}` for an enum or yes/no column; `{relation}` for a `belongsTo`. |
| `range` | as any widget's own range; absent: the dashboard's period. The days count on the grouping's date column, else `created_at`, else on nothing (every record). |
| `filters` | as any widget's filters (below), on the dataset's columns. |

Anything that pins a chart from outside the editor (the paid AI add-on, later) writes this format through `PUT /dashboard/layouts/me`,
which checks it as it checks the editor's.

### What it reads, and how

- The dataset's permission, platform flag and plan feature; a sensitive column only with its permission (one marked for nobody,
  never). A dataset or column the person may not use answers as one that is not there.
- The rows are the dataset's `source`, narrowed by its `scope` as the person, its model's global scopes applied, and all of it held
  in one group; then the branch of the top bar when the dataset has a `belongsTo` to `branches.branches` (its rows of that branch and
  those of none); then the filters and the days. Row-level security keeps workspaces apart underneath.
- No SQL is built from a request: column names come from the declaration (`ColumnSql`), a metric's function and a bucket's unit
  from closed lists, and every value is bound. A request names columns only to look them up.
- It reads in one read-only transaction under `dashboard.custom.timeout_ms` (1500) for all its statements; past it the chart is
  drawn as failed and reported as `WidgetFailed`, without the message.
- Grouped by a choice, a yes/no or a link, it shows the eight largest groups; for a count or a sum the rest are "Others".

### Field filters

| Type | Columns | `op` | `value` |
| ---- | ------- | ---- | ------- |
| `enum` | enum | `eq`, `in` | one of its values, or 1 to 20 of them |
| `bool` | bool | `eq` | `true` or `false` |
| `branch` | the local key of a `belongsTo` to `branches.branches` | `eq`, `in` | ids of branches the person may see |
| `number` | int, decimal, money | `between` | `{min?, max?}`, at least one |
| `date` | date, datetime | `between` | `{from?, to?}`, plain days, at least one |

At most 8 per widget, one per field. Errors: `dashboard.filter_not_allowed` (a field not offered, or a branch the person may not see),
`validation.filter_value`, `validation.filter_numbers`, `validation.filter_days`, and Laravel's codes at the value's own path.

### Limits

| Limit | Value |
| ----- | ----- |
| Custom charts in one layout | 8 (`dashboard.too_many_custom`, at that item) |
| One chart's reads | 1.5 s together (`dashboard.custom.timeout_ms`); past it the chart is drawn as failed |
| All the custom charts of one home | 4 s (`dashboard.custom.home_ms`); the charts left are drawn as failed without reading |
| A grouping by a choice, a yes/no or a link | the 8 largest, the rest as "Others" (count and sum) |
| Filters per widget | 8, one per field |

### What a dataset must declare to be chartable

Nothing more than a dataset already declares ([Add a dataset](../guides/add-a-dataset.md#what-the-custom-chart-reads-from-your-dataset)):
a `source`, its columns with their types, a `permission` (and `flag` or `feature`), and a `scope`. Every module `kit:make-module`
writes appears in "Built by you" by itself, with no code.

### Who may read what

- A dataset appears only for whoever holds its permission and passes its platform flag and plan feature.
- A column marked sensitive needs its permission; one marked for nobody is never offered.
- A dataset with a `belongsTo` to `branches.branches` follows the top bar's branch.

## The routes

| Route | Permission | Limiter | What it does |
| ----- | ---------- | ------- | ------------ |
| `GET /api/v1/dashboard` | none; `?role=<id>` needs `dashboard.manage_layouts` | `dashboard` | the home: the widgets with something to show, in the layout's order (each with its `view`), `layout` (`scope`, `roleId`, `source`, `version`, `items`, `review`) and `period`; `?period=` picks the period |
| `GET /api/v1/dashboard/catalog` | none; `?role=` as above | `dashboard` | what may be added: each widget with its `widths`, `width`, `heights`, `height`, `views`, `view`, `rangeable`, `filters`, `configurable` and `showsUnset`; and `roles` for whoever may arrange them (null otherwise) |
| `GET /api/v1/dashboard/datasets` | none | `dashboard` | the datasets, metrics, groupings and filters the person may build a custom chart from |
| `GET /api/v1/dashboard/widgets/{key}` | the widget's | `dashboard` | one widget worked out for the person, as the home sends one; 404 `dashboard.widget_unknown` for one they may not see |
| `POST /api/v1/dashboard/widgets/preview` | none (the widget's permission and feature are checked) | `dashboard-preview` | one unsaved item worked out, with the checks of a save; writes nothing |
| `PUT /api/v1/dashboard/layouts/me` | none (`not-impersonating`) | `dashboard-layouts` | saves the person's layout: `{ items, version }` |
| `DELETE /api/v1/dashboard/layouts/me` | none | `dashboard-layouts` | removes it (Restore): `{ version }` |
| `PUT /api/v1/dashboard/layouts/roles/{role}` | `dashboard.manage_layouts` (`not-impersonating`) | `dashboard-layouts` | saves a role's layout |
| `DELETE /api/v1/dashboard/layouts/roles/{role}` | `dashboard.manage_layouts` | `dashboard-layouts` | removes it |

### A title for any widget

Any widget, configurable or not, may carry its own title in the item's settings: `{ "settings": { "title": "Front desk" } }`. It is
a string of 1 to 60 plain characters, trimmed; an empty or blank one means no title, and an item with none (every layout saved before
titles) shows the widget's own name. The home, the catalog preview and the editor draw the card with it. The editor's Set up panel
has the field for every widget.

`GET /api/v1/dashboard` is the home. Any signed-in member of the workspace may call it (`workspace`); it takes no permission
of its own, since each widget checks its own. It changes nothing, so a super admin acting as the person may load it too.

For each widget, in the registry's order, Dashboard checks the widget's permission and feature first: a widget the person
may not see is never made nor asked, so it runs no query. The others are worked out as the person who asks, and a widget
that answers `null` has nothing to show and is left out:

```json
{
  "data": {
    "widgets": [
      { "key": "team.members", "label": "Team", "size": "small", "data": { "active": 4, "pending": 1 }, "failed": false, "id": "0b5e...", "w": 2, "h": 1 },
      { "key": "notes.board", "label": "Notes", "size": "medium", "data": null, "failed": true, "id": "7c1a...", "w": 4, "h": 2 }
    ],
    "layout": { "scope": "me", "roleId": null, "source": "role", "version": 3, "items": [{ "id": "0b5e...", "widget": "team.members", "w": 2, "h": 1 }] }
  },
  "meta": {},
  "errors": []
}
```

The keys of v0.12 (`key`, `label`, `size`, `data`, `failed`) come first in every widget, with their meaning; the new ones come
after. `label` is the widget's `labelKey` in the language of the request, and `data` is always an object. A widget that fails does
not fail the home: it comes with `failed: true` and `data: null`, so the layer draws its card with a notice, and the others
still show. Dashboard reports the failure as `MoodKit\Dashboard\Errors\WidgetFailed`, with the widget's key, the exception's
class (and its SQLSTATE for a database error) and the file and line where it was thrown; never its message, which for a
database error holds the values of the query, and never the exception itself.

The answers hold what the widgets count for that person (the people of their branch, their clients), so they are kept out of
every cache and referrer (`Cache-Control: no-store, private`, `Referrer-Policy: no-referrer`), the limiter's refusal
included. The named limiter `dashboard` allows `per_minute` loads a minute to each member in each workspace; it counts apart
from every other route. Saves and restores count in `dashboard-layouts`.

### Errors

| Code | Status | When |
| ---- | ------ | ---- |
| `dashboard.widget_unknown` | 422 on `items.N.widget` (404 on the widget route) | a widget that does not exist or that the person may not see |
| `dashboard.widget_repeated` | 422 | a widget twice in one layout |
| `dashboard.size_not_allowed` | 422 on `items.N.w` or `.h` | a size the widget does not come in |
| `dashboard.view_not_allowed`, `dashboard.range_not_allowed`, `dashboard.filter_not_allowed` | 422 | see [Views and the period](#views-and-the-period) |
| `dashboard.settings_not_allowed`, `dashboard.setting_not_allowed` | 422 | an item's own settings that are not a valid shape, or name what is not there or that the person may not use |
| `dashboard.layout_too_large` | 422 | a layout with more items than a layout may hold |
| `dashboard.too_many_custom` | 422 on `items.N` | a ninth custom chart |
| (validation) | 422 on `items.N.settings.actions` or `.actions.M` | quick actions that are empty, more than 12, repeated, or an id that is not of the shape above |
| `validation.filter_value`, `validation.filter_numbers`, `validation.filter_days`, `validation.group_by` | 422 | a filter's value, number bounds or days, or a grouping, that is not valid |
| `dashboard.layout_changed` | 409 | someone saved first; `meta.currentVersion` holds theirs |
| `dashboard.role_not_found` | 404 | a role that is not the workspace's |
| `auth.forbidden` | 403 | a role's layout without `dashboard.manage_layouts` |

## The top bar's Create menu

The dashboard layer puts a **+** button in the top bar (a `kit:topbar:items` entry with order 8, between the search at 5 and
the bell at 10), an icon alone on desktop and on a phone. It opens a menu, **Create**, with what the layers let people create:
each layer pushes `{ id, order, labelKey, icon, to, permission, quota?, offWhileImpersonating? }` into `kit:topbar:actions`, and the menu lists the ones whose
permission the person has, by order. A person who may create nothing does not see the button. The permissions arrive with the
session, so the menu asks again when they change. An item opens the page that creates it, which still checks the plan itself; one whose `quota` is full shows disabled, with the plan's tooltip. While a super admin
acts as the person, what is flagged `offWhileImpersonating` (New branch, New client, Invite: the API refuses them) is left out, and the button with it when nothing is left ([Add a dashboard widget](../guides/add-a-dashboard-widget.md#6-a-quick-action-in-the-top-bar)).

## For a module

- To put a card on the home, implement a `DashboardWidgetProvider` and tag it `dashboard.widgets`, with a `WidgetData` that
  counts with your list's own query ([Add a dashboard widget](../guides/add-a-dashboard-widget.md)).
- To offer something people create often from the top bar, register it with `kit:topbar:actions`.
- Depend only on `MoodKit\Dashboard\Contracts\*`, and add `"mood-kit/dashboard": "@dev"` to your package's composer.json.

## Reference

| Route | Middleware | What it does |
| ----- | ---------- | ------------ |
| `GET /api/v1/dashboard` | `workspace`, no-store, `throttle:dashboard` | the widgets the person may see, with their data and layout |
| `GET /api/v1/dashboard/catalog`, `GET /api/v1/dashboard/datasets`, `GET /api/v1/dashboard/widgets/{key}` | as above | what may be added; the datasets a person may build a chart from; one widget's data |
| `POST /api/v1/dashboard/widgets/preview` | `workspace`, no-store, `throttle:dashboard-preview` | one item worked out, nothing saved |
| `PUT`, `DELETE /api/v1/dashboard/layouts/me` and `/layouts/roles/{role}` | `workspace`, `throttle:dashboard-layouts`; `not-impersonating` on PUT, `dashboard.manage_layouts` on a role's | save or restore a layout |

| Config | Default | What it is |
| ------ | ------- | ---------- |
| `dashboard.per_minute` | `30` | loads of the home per member per minute (the named limiter `dashboard`) |
| `dashboard.layout_writes_per_minute` | `30` | saves and restores of a layout per member per minute (the named limiter `dashboard-layouts`) |
| `dashboard.previews_per_minute` | `60` | previews of a widget's settings per member per minute (the named limiter `dashboard-preview`) |
| `dashboard.custom.timeout_ms` | `1500` | the time the reads of one custom chart may take together (a preview has only this) |
| `dashboard.custom.home_ms` | `4000` | the time all the custom charts of one home share: when it is spent, the charts left are drawn as failed without reading anything |

A layout holds up to 8 custom charts (`LayoutItem::MOST_CONFIGURABLE`): saving a ninth is refused (`dashboard.too_many_custom`, at that item); a stored layout with more draws the first 8 and the rest as failed, with no read.
