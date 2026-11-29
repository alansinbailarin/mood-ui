# Add a dashboard widget

This guide puts a card of a module of your own on the dashboard's home: a few figures, for the people who may see them. The
example is the bookings of a `Booking` package: how many are coming up in the next 7 days. How the home works is in
[Dashboard](../packages/dashboard.md).

## Before you start

- You have a backend package, here `backend/packages/Booking` with the namespace `MoodKit\Booking\` and a
  `BookingServiceProvider` that loads its translations under `booking`. To create one, follow "Packages" in `AGENTS.md`.
- Its records already have a list: a class, here `BookingSearch`, that builds the list's query for a person, with the
  list's permission (`booking.view`) on the route. The widget reuses that query; if your module has no list yet, write it
  first.
- Its composer.json requires `"mood-kit/dashboard": "@dev"` (and `"mood-kit/search": "@dev"`, for `RequestingPerson`). Your
  package reaches Dashboard only through `MoodKit\Dashboard\Contracts\*`, as Team, Branches and Clients do.

## 1. The data

A widget's data is a class that implements `MoodKit\Dashboard\Contracts\WidgetData`. It works out its figures with **its
list's own query**: the list already knows who may see what (its visibility, the branch, the trash), and a second query
written for the home could count what the list hides. Count the list's query, never page it.

If the list reads the branch bar (or anything else) from the current request instead of from `$userId`, ask
`RequestingPerson::mustBe($tenantId, $userId)` first in `for()`: a widget worked out for no one, or for someone else, then
throws instead of counting the whole workspace. Dashboard only calls a widget from its route, so this holds; a job or a
command that called it would not.

```php
<?php

declare(strict_types=1);

namespace MoodKit\Booking\Widgets;

use Closure;
use Illuminate\Database\Eloquent\Builder;
use MoodKit\Booking\Dto\BookingQuery;
use MoodKit\Booking\Models\Booking;
use MoodKit\Booking\Records\BookingSearch;
use MoodKit\Dashboard\Contracts\WidgetData;
use MoodKit\Search\Contracts\RequestingPerson;

/**
 * booking.upcoming: the bookings the list would show the person with no filter (the branch of the top bar, never the trash),
 * and of those the ones that start in the next 7 days. Days in UTC, never the workspace's "today", which would need its time
 * zone. The list reads the branch bar from the current request, so the widget answers only for the person signed in
 * (RequestingPerson).
 */
final readonly class UpcomingBookingsWidget implements WidgetData
{
    private const int NEXT_DAYS = 7;

    public function __construct(private BookingSearch $search, private RequestingPerson $requester) {}

    public function for(string $tenantId, string $userId): array
    {
        $this->requester->mustBe($tenantId, $userId);

        // The list's query is ordered; Postgres refuses an order in a count.
        /** @var Closure(): Builder<Booking> $bookings */
        $bookings = fn (): Builder => $this->search->query($tenantId, $userId, new BookingQuery)->reorder();

        return [
            'total' => $bookings()->count(),
            'upcoming' => $bookings()->whereBetween('bookings.starts_at', [now()->utc(), now()->utc()->addDays(self::NEXT_DAYS)])->count(),
            'upcomingDays' => self::NEXT_DAYS,
        ];
    }
}
```

- The answer is a JSON object with camelCase keys: a few values, never a list of people, and nothing a person with this
  permission may not know. A count of a list that follows the branch counts only what the person sees, so it never hints at
  a hidden record.
- Answer `null` when there is nothing to show for this person now (a figure only some people with the permission may read,
  and this person is not one of them): the card is left out. A widget that fails does not fail the home; do not catch the
  failure. Dashboard reports it as `WidgetFailed`, without its message (which, for a database error, holds the values of
  the query), and draws the card with a notice.
- Keep it cheap: the home loads on every visit, and each widget is worked out one after the other.
- Never write a figure, a name or an address to a log, an audit entry or an exception of your own.

## 2. The widget

Declare it with a `DashboardWidgetProvider`, in `backend/packages/Booking/src/BookingDashboardProvider.php`:

```php
<?php

declare(strict_types=1);

namespace MoodKit\Booking;

use MoodKit\Booking\Widgets\UpcomingBookingsWidget;
use MoodKit\Dashboard\Contracts\DashboardWidget;
use MoodKit\Dashboard\Contracts\DashboardWidgetProvider;

/** What Booking brings to the dashboard's home: the bookings the person sees, and how many come up soon. */
final readonly class BookingDashboardProvider implements DashboardWidgetProvider
{
    public function dashboardWidgets(): array
    {
        return [new DashboardWidget('booking.upcoming', 'booking::widgets.upcoming', UpcomingBookingsWidget::class, order: 40, permission: 'booking.view')];
    }
}
```

`DashboardWidget($key, $labelKey, $data, $size = 'small', $order = 0, $permission = null, $feature = null, $widths = null, $width = null, $heights = null, $height = null)`:

- `key` is `<package>.<what>` in lowercase letters, digits and `_`, declared once among every widget. The frontend registers
  its component under it.
- `size` is `small`, `medium` or `large`. It sets the sizes the widget comes in when it names none ([Sizes](#sizes)).
- `order` places the card among the others, smallest first: the kernel's are 10 (Team), 20 (Branches), 30 (Clients) and 90
  (the plan's use).
- `permission` is the permission of the list's route, as Rbac names it. Write `null` only for a card every member of the
  workspace may see, on purpose: the route takes no permission of its own, so a widget without it shows to everyone.
- `feature` is the plan feature the workspace needs, when the list's route has a `feature.enabled:` guard; a slug as Plans
  names them (`booking_premium`, no dots).
- `widths`, `width`, `heights` and `height` are its sizes on the home's grid ([Sizes](#sizes)). All four are optional.

The registry refuses a malformed widget on first use (`InvalidRegistry`). `DashboardTranslationsTest` checks that the label
has a line in every language.

Tag the provider in `BookingServiceProvider::register()`:

```php
// Its bookings on the dashboard's home, through Dashboard's registry.
$this->app->tag([BookingDashboardProvider::class], 'dashboard.widgets');
```

And give the card its title, `backend/packages/Booking/lang/en/widgets.php`:

```php
<?php

declare(strict_types=1);

return ['upcoming' => 'Bookings'];
```

and `lang/es/widgets.php`, with `'Reservas'`.

### Sizes

On the home's grid (four columns on a wide screen) your widget takes 1 to 4 columns and 1 or 2 rows, and people pick among the
sizes it comes in from its menu while they arrange their home. Say nothing and it follows its `size`: every size comes in 1 to 4
columns and 1 or 2 rows; `small` and `medium` start at 2 columns, `large` at 4, all of them at 1 row. To say otherwise, name them:

    new DashboardWidget('notes.board', 'notes::widgets.board', NotesWidget::class, order: 50, permission: 'notes.view', widths: [2, 4], width: 4)

`width` must be one of `widths` and `height` one of `heights`; the registry refuses a value out of range, repeated, an empty
list, or a start the widget does not allow. A widget that is not on a person's layout is offered in the editor's catalog, at the
size it starts at.

A widget whose component draws two cards (as the clients' does) should start at 2 columns or more: its cell lays the cards side
by side from a tablet up, and one under the other in a cell of one column.

Variants by width are on the frontend: the component receives the width it was given ([The card](#5-the-card)).

## 3. Following the branch

Nothing to do: the widget runs the list's query, so it follows the branch exactly as the list does. A list that keeps the
top bar's branch makes a card that keeps it; a list that shows every branch the person may see makes a card that shows them.
Dashboard never reads the branch itself. If your list does not follow the branch yet and it should, fix the list
([Scope data by branch](scope-data-by-branch.md)); the card follows. What belongs to the whole workspace (the plan's use) is
not scoped on purpose, and says so in its docblock.

## 4. Time

Count periods in UTC: "the last 30 days", "the next 7 days", with `now()->utc()`. A business's "today" or "this week" needs
the workspace's time zone (`ReadsWorkspaceSettings`), and then the bounds must be converted to UTC before they are compared
with a `timestamptz` column (comparing a bound in the branch's zone against UTC columns double-books a Tijuana evening).
When in doubt, take the period in days.

## Views and the period

A widget that follows dates can be drawn as a figure with its trend, a line, an area, bars, a donut or a list, and can follow the
dashboard's period (7, 30 or 90 days, 12 months) or a range of its own. Declare it with the parameters at the end of
`DashboardWidget` (all optional, so a widget written before them means what it meant):

```php
new DashboardWidget(
    key: 'booking.upcoming',
    labelKey: 'booking::dashboard.upcoming',
    data: UpcomingBookingsWidget::class,
    permission: 'booking.view',
    views: [WidgetView::NUMBER, WidgetView::LINE, WidgetView::BAR], // of WidgetView::ALL; never a gauge nor a stacked bar
    view: WidgetView::LINE,                                         // where it starts
    rangeable: true,                                                // it follows the period, or a range of its own
);
```

A rangeable widget's data implements `WidgetDataInRange` next to `WidgetData`: `forRange($tenantId, $userId, WidgetRange $range)`
answers the same object as `for()` and adds `series`. Count with the list's own query as a plain builder (`->toBase()`) and
`Support\Database\BucketCounts::of()`, which takes the range's UTC bounds (`$range->start()` and `$range->end()`, the end left
out) and puts the rows in buckets (a UTC day, ISO week or month, by the range's `bucket`); the period before is counted the same
way, and its figures added up. Build the series with `WidgetSeries::counted()`, giving it the count of
the period before (`$range->previous()`):

```php
public function forRange(string $tenantId, string $userId, WidgetRange $range): array
{
    // BucketCounts puts the range's bounds in the query itself, as UTC instants with their offset: never add them with `where`
    // and a Carbon value, which the database reads in the session's time zone.
    $counted = fn (WidgetRange $in): array => BucketCounts::of(Booking::query()->toBase(), 'bookings.starts_at', $in->start(), $in->end(), $in->bucket);
    $series = WidgetSeries::counted($range, $counted($range), array_sum($counted($range->previous())));

    return ['upcoming' => $series->value, 'series' => $series->toArray()];
}
```

`ClientsWidget` is the complete example (its `for()` keeps the shape v0.12 sent). Things to know:

- A widget with views sends `data.series`: `WidgetSeries::toArray()` for a figure over time, or `WidgetCategories::toArray()` for
  parts of a whole (the donut and the list). One that forgets it is sent `failed`.
- Money goes in the series' `unit: WidgetSeries::MONEY`, in **major units** (12.50, not 1250): the dashboard writes it in the
  workspace's currency. A count is the unit `count`, any other figure `number`.
- The figure (`number`) of a widget with a component is that component; every other view is drawn by the dashboard from
  `data.series`, so a widget with views needs **no new Vue code**. A widget built on `DashboardStatCard` or
  `DashboardWidgetCard` shows its chips (the range of its own) with no code either.
- A widget that does not follow dates leaves `rangeable` false: a range for it is refused (`dashboard.range_not_allowed`).
- Ranges are plain days in UTC, as in the section above; never the workspace's "today".

### Filters

An item's `settings.filters` is a list of at most 8 `{field, op, value}` (`op`: `eq`, `in` or `between`), valid only for fields the
widget declares in `filters`. Declare them and implement `ConfigurableWidgetData`.

## Field filters

Declare what the widget may be filtered by, and apply the filters in `forSettings()` with bound values:

```php
new DashboardWidget(
    key: 'notes.board',
    // ...
    filters: [new WidgetFilter('status', 'enum', 'notes::widgets.filters.status', ['open', 'done'])],
);
```

```php
final class NotesBoardData implements WidgetData, ConfigurableWidgetData
{
    public function settingsRules(): array { return []; }

    public function filtersFor(string $tenantId, ?string $userId, array $settings): array { return []; }

    public function forSettings(string $tenantId, string $userId, array $settings, WidgetRange $range, WidgetFilters $filters): ?array
    {
        $query = Note::query();
        foreach ($filters->filters as $filter) {     // each `{name, op, value}`, checked by its declared type
            if ($filter['name'] === 'status') {
                $query->whereIn('notes.status', (array) $filter['value']);   // bound, never a column taken from the filter
            }
        }
        // ...
    }
}
```

The column is always written in your code; a filter only carries a value, already checked by its type.

## A configurable widget

Declare `configurable: true` when each item holds settings of its own. Its own keys have Laravel rules in `settingsRules()`;
`filtersFor()` throws `SettingNotAllowed` for a setting that names what is not there or that the person may not use (the same
answer for both); `settings.title` titles its card. A configurable widget may repeat on a layout (up to 8) and is never in the
kit's own layout. A role's layout is checked with `$userId` null, as the workspace, and drawn per member. The kit's own example is
the custom chart ([Dashboard](../packages/dashboard.md#the-custom-chart)).

## A widget with a default (`showsUnset`)

When a configurable widget shows something with no settings and reads nothing per item, declare `showsUnset: true` next to
`configurable: true`. It then sits in the kit's layout, is offered in the catalog's list to add, and is never counted as a custom
chart. The registry refuses it without `configurable`. The kit's quick actions is the example
([Dashboard](../packages/dashboard.md#the-kernels-widgets)).

## Something waiting for a person

A package adds a line to the home's Pending widget with a `PendingSource` (Support's contract), tagged `dashboard.pending`:

```php
use MoodKit\Support\Contracts\Pending\PendingItem;
use MoodKit\Support\Contracts\Pending\PendingSource;

/** The notes due today of the person, for whoever may see notes. */
final readonly class NotesDue implements PendingSource
{
    public function __construct(private ChecksPermissions $permissions) {}

    public function pendingFor(string $tenantId, string $userId): array
    {
        if (! $this->permissions->allows($tenantId, $userId, 'notes.view')) {
            return [];
        }

        $count = Note::query()->where('tenant_id', $tenantId)->where('owner_id', $userId)->whereDate('due_on', today())->count();

        return $count === 0 ? [] : [new PendingItem('notes.due', __('notes::pending.due'), $count, '/dashboard/notes?due=today')];
    }
}
// $this->app->tag([NotesDue::class], 'dashboard.pending');
```

The rules: filter by permission (and branch), one cheap query, a link of the app only (the item refuses another site), a label in the
language of the request, and tone `warning` for what holds something else up.

## Your records in Recent activity

Nothing to do when your dataset has a link and your audit writes the model's name as its resource type (what `kit:make-module`
does). Otherwise declare an `ActivityProvider` ([Dashboard](../packages/dashboard.md#recent-activity)).

## 5. The card

On the frontend, the widget's component lives in your module's layer and draws in core's `DashboardWidgetCard` (the title,
an optional link to the list, the notice of a failed widget) with mood-ui's `Stat` for each figure. Receive the `widget`
prop (`DashboardWidgetView`: `key`, `label`, `size`, `data`, `failed`, and `id`, `w`, `h` of its layout item) and register the component under the widget's key
from a plugin of the layer:

```ts
export default defineNuxtPlugin(() => {
  useNuxtApp().hook("kit:dashboard:widgets", (widgets) => {
    widgets.push({ key: "booking.upcoming", component: UpcomingBookingsWidget });
  });
});
```

Your component's root needs no grid class: its cell is a flex box that takes the size of its layout item. An `xl:col-span-*`
left on it (as v0.12 wrote) does nothing there.

The grid also hands the component its `width` (1 to 4) and `height` (1 or 2) so it can draw the variant that fits: one column
compact (the figure and its label), two the card as it was, three or four the roomy one. Declare `width` and `height` props
**only if you use them**: the grid passes them only to a component that declares them (object or array form, also through
`extends`; an async component once it has loaded), so a widget that ignores them renders exactly as before and gets no stray
`width` attribute on its root. Core's `widgetVariant(width)` gives `compact`, `card` or `roomy`, and
`widgetChartClass(variant, height)` the height of a chart.

A widget built on core's `DashboardStatCard` needs none of this: the grid provides the cell's width and height
(`dashboardWidgetSpanKey`), and the card, when it is not given a `variant`, draws the one of that width (compact at one
column, roomy at three or four) with no code of yours. Outside the grid it is the card as it always was. Declare the props, or
inject the key, only when you want more than the card does (a chart's height, an `#aside` figure, another layout).

```ts
const props = defineProps<{ widget: DashboardWidgetView; width?: number; height?: number }>();
const variant = computed(() => widgetVariant(props.width));
```

A widget with no component registered is not drawn. The card's anatomy is in [Frontend](../frontend.md); the kernel's
layers (`team`, `branches`, `clients`) are the models.

## 6. A quick action in the top bar

A thing people do often can go in the top bar's **Create** menu. A layer registers it with `kit:topbar:actions`, with the
permission it needs and the page it opens:

```ts
useNuxtApp().hook("kit:topbar:actions", (actions) => {
  actions.push({ id: "booking-new", order: 40, labelKey: "booking.actions.new", icon: CalendarDaysIcon, to: "/dashboard/booking/new", permission: "booking.create", offWhileImpersonating: true });
});
```

`icon` is a component (a heroicon, say), `labelKey` a message key of your layer. The menu is the **+** button in the top
bar, between the search and the bell, an icon alone on a phone too; it shows only the actions the person has the permission
for, and it is not drawn when there are none. Flag `offWhileImpersonating: true` on whatever creates something: the API refuses
it while a super admin acts as the person, so the menu leaves it out then. Give `quota` the plan quota it uses (`members`, `branches`, `clients`, or one of your own) and the menu
shows it disabled, with the plan's tooltip, while that quota is full. The page it opens still checks the plan.

The same entry also appears in the home's Quick actions, with the same quota and impersonation rules. Its `id` is what a person's
`settings.actions` keeps, so do not rename it once published.

## 7. Testing it

Ask `GET /api/v1/dashboard` as the home does, and read your widget by its key. Start from your package's own world (for one
on top of the team, Team's `team-world.php`; Dashboard's `dashboardWorld()` and `widgetsOf()` are in
[Testing](testing.md#writing-tests)):

```php
<?php

declare(strict_types=1);

use MoodKit\Tenancy\Contracts\BranchScope;
use MoodKit\Tenancy\Testing\ActsAsTenant;
use MoodKit\Tenancy\Testing\FakeBranches;

uses(ActsAsTenant::class);

require_once __DIR__.'/../Support/booking-world.php';

beforeEach(function (): void {
    bookingWorld($this);
    // The widget the home answers for that person, in workspace alpha: null when it is not there.
    $this->widget = fn (string $token): ?array => collect(bookingAs($this, $token)->getJson('/api/v1/dashboard')->assertOk()->json('data.widgets'))
        ->firstWhere('key', 'booking.upcoming');
});

it('counts the bookings and the ones coming up', function (): void {
    expect(($this->widget)($this->maxToken))->toMatchArray([
        'label' => 'Bookings', 'size' => 'small', 'data' => ['total' => 3, 'upcoming' => 2, 'upcomingDays' => 7], 'failed' => false,
    ]);
});

it('is left out for someone without the permission, and works nothing out for them', function (): void {
    roleOf($this, $this->alpha, 'member')->revokePermissionTo('booking.view');

    expect(($this->widget)($this->maxToken))->toBeNull();
});

it('follows the branch, as the list does', function (): void {
    FakeBranches::bind(BranchScope::branch($this->playas->id), people: [$this->playas->id => [$this->max->id]]);

    expect(($this->widget)($this->maxToken)['data']['total'])->toBe(1);
});
```

Test what the list hides too: the trash, another workspace, a booking just inside the period and one just outside it (with
`travelTo()`), and the plan's feature if the widget has one. Dashboard's own helpers (`dashboardWorld()`, `withWidgets()`)
install widgets of a test's own; a real widget needs none.

## Check it

1. Sign in to the demo workspace as `owner@demo.test`: the home has a **Bookings** card with its figures and a link to the
   list.
2. As a member without `booking.view`, the card never shows, and the answer of `GET /api/v1/dashboard` holds nothing of
   bookings.
3. `composer check` passes, `DashboardTranslationsTest` included.
