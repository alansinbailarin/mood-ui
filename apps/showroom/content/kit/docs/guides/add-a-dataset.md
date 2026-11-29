# Add a dataset

This guide declares the records of a module of your own as a dataset: the description of a read view that says which columns it
has and who may read them. The example is the tickets of a `Tickets` package. What a dataset is and what the registry checks is in
[Data](../packages/data.md).

A dataset is a declaration: metadata, with no code that reads a row. The kit checks it (the registry on first use, and
`php artisan data:verify` on every deploy, which stops a deploy on one that cannot work). Declarations are what the paid Mood Kit AI
add-on reads; the kit does not read rows through them.

## Before you start

- You have a backend package, here `backend/packages/Tickets` with the namespace `MoodKit\Tickets\`, a `Ticket` model on a table
  with a `tenant_id` and forced row-level security, and the permission `tickets.view`. To create a package, follow "Packages"
  in `AGENTS.md`.
- Its `composer.json` requires `"mood-kit/data": "@dev"`. Your package reaches Data only through `MoodKit\Data\Contracts\*`.
- If tickets belong to a branch, read [Scope data by branch](scope-data-by-branch.md) first: the dataset follows the same rule.

## 1. The provider

In `backend/packages/Tickets/src/TicketsData.php`:

```php
<?php

declare(strict_types=1);

namespace MoodKit\Tickets;

use MoodKit\Data\Contracts\Datasets\Column;
use MoodKit\Data\Contracts\Datasets\Dataset;
use MoodKit\Data\Contracts\Datasets\Relation;
use MoodKit\Data\Contracts\DatasetProvider;
use MoodKit\Tickets\Data\TicketsScope;
use MoodKit\Tickets\Enums\TicketStatus;
use MoodKit\Tickets\Models\Ticket;

/** What Tickets offers to read: its tickets, by a person who has `tickets.view`. */
final readonly class TicketsData implements DatasetProvider
{
    public function datasets(): array
    {
        return [
            Dataset::make('tickets.tickets')
                ->label('tickets::data.tickets.label')
                ->description('tickets::data.tickets.description')
                ->source(static fn () => Ticket::query())
                ->permission('tickets.view')
                ->scope(TicketsScope::class)
                ->columns([
                    Column::id('id'),
                    Column::string('subject'),
                    Column::enum('status', TicketStatus::class),
                    Column::datetime('created_at'),
                    Column::id('branch_id'),
                    Column::text('notes')->sensitive('tickets.manage'),
                ])
                ->metrics(['count'])
                ->relations([Relation::belongsTo('branch', 'branches.branches', 'branch_id')])
                ->link('/dashboard/tickets/{id}'),
        ];
    }
}
```

- The key is `<package>.<what>` in lowercase and nobody else uses it.
- `source` is a closure that returns an Eloquent query, and it already leaves out what nobody may see: the trash (a model with
  soft deletes does it by itself), a record erased for privacy, a record merged into another. It is the module's place to
  decide that, because only the module knows what its records are.
- Only the columns you list are part of the dataset. Leave out internal columns, ids of other tables that mean nothing alone and
  timestamps of the system. A column reads the column of that name in the source's table; for anything else give an
  expression: `Column::string('name')->expression('users.name')`.
- `->sensitive('tickets.manage')` keeps a column (an email, a phone, notes) from anyone who does not hold that permission.
  `->sensitive()` with no permission keeps it from everyone.
- A `flag('tickets.enabled')` makes the platform flag of the module gate the dataset, and a `feature('tickets_pro')` the plan's
  feature, as they gate the routes.
- `metrics` are `count`, and `sum:<column>`, `avg:<column>`, `min:<column>` or `max:<column>` over a column that is `int`,
  `decimal` or `money`.

### Say which screen opens it

If the module has a list screen, declare it, so a reader can open the list narrowed to what an answer was about:

```php
->screen('/dashboard/tickets', equals: ['status' => 'status'], contains: ['subject' => 'search'])
```

`equals` maps a text or enum column to the URL parameter that filters by that exact value, and `contains` maps a text column to the
parameter of the search box. Declare only what the list page reads: it has to start from `?status=` and `?search=` (see
`useProjectList` in the Projects layer). A module with no list screen, or a screen that reads no parameter, declares the path
alone or nothing.

## 2. The scope

A scope is the module's rule of who sees which row. It only narrows: it adds conditions to the query it is given and never takes any
away. Take the branches the person may see from `BranchAccess` (not from the branch chosen in the top bar: a scope is about
everything the person is allowed to see):

```php
<?php

declare(strict_types=1);

namespace MoodKit\Tickets\Data;

use Illuminate\Contracts\Database\Eloquent\Builder;
use MoodKit\Data\Contracts\DatasetScope;
use MoodKit\Data\Contracts\Viewer;
use MoodKit\Tenancy\Contracts\BranchAccess;

/** The tickets a person sees: those of the branches they may see, and those of none. */
final readonly class TicketsScope implements DatasetScope
{
    public function __construct(private BranchAccess $access) {}

    public function narrow(Builder $query, Viewer $viewer): Builder
    {
        $ids = $this->access->visibleTo($viewer->tenantId, $viewer->userId);

        return $ids === null ? $query : $query->where(static fn ($seen) => $seen->whereNull('tickets.branch_id')->orWhereIn('tickets.branch_id', $ids));
    }
}
```

`visibleTo()` is `null` when nothing is narrowed (the person sees every branch, or the workspace does not work by branch) and a
list of ids otherwise, which may be empty. A dataset with no `scope` shows every row of the workspace to whoever holds its
permission: say so on purpose, as the team's does.

## 3. The words

Both languages need the lines, or the registry refuses the dataset. In `lang/en/data.php`:

```php
return [
    'tickets' => [
        'label' => 'Tickets',
        'description' => 'The support tickets of the workspace, one per request, with their status and branch.',
        'columns' => [
            'id' => 'Id', 'subject' => 'Subject', 'status' => 'Status', 'created_at' => 'Created', 'branch_id' => 'Branch', 'notes' => 'Notes',
        ],
    ],
];
```

and the same in `lang/es/data.php`. The description is what anyone who lists the catalog sees, so say what a row is.

## 4. Register it

In `TicketsServiceProvider::register()`:

```php
$this->app->tag([TicketsData::class], 'data.datasets');
```

## 5. Test it

A test of a dataset checks its declaration: the registry has it, it sits behind the permission and the flag you meant, the columns
that may leave it are the ones you listed (a sensitive one names its permission), the source is a query of your model, the scope is a
`DatasetScope`, and both languages have its words:

```php
$dataset = resolve(DatasetCatalog::class)->find('tickets.tickets');

expect($dataset->permission)->toBe('tickets.view')
    ->and($dataset->column('notes')?->sensitivePermission)->toBe('tickets.manage')
    ->and($dataset->column('tenant_id'))->toBeNull();
```

The kernel's four datasets have such tests (`ProjectsDatasetTest`, `ClientsDatasetTest`, `BranchesDatasetTest`, `TeamDatasetTest`):
copy the nearest one. `kit:make-module` writes one for a module it makes.

Then run `php artisan data:verify` on a migrated database. It builds the query of your dataset for no rows, so a column that its table
does not have fails there and not in front of someone, and it checks that the table has forced row-level security.

## Recent activity reads it too

A dataset with a `link` is a kind of activity by itself, under its model's name. The first text column that is not sensitive names its
records there (as in the custom chart). Its scope decides which entries a person sees, so a scope that hides a record hides its
activity too.

## What the custom chart reads from your dataset

The dashboard's "Built by you" widget charts any dataset a person may read, with no code of yours:

- **Metrics.** Every dataset offers `count`, and `sum`, `avg`, `min` and `max` of each `int`, `decimal` and `money` column the person
  may read. The `metrics` you declare are not needed for it.
- **Groupings.** Date and datetime columns (by day, week or month), enum and yes/no columns, and a `belongsTo` to a dataset with a
  string column that is not sensitive.
- **Filters.** Enum, bool, number and date columns, and the branch.
- **Days.** The days count on `created_at`.
- **The branch.** A `belongsTo('...', 'branches.branches', '<column>')` makes the chart follow the top bar's branch.
- **Sensitive.** Mark sensitive what must not be counted by everyone.
- **Words.** An enum's values are read from your layer's `<package>.enum.<column>.<value>`, else `<package>.<column>.<value>` (what
  `kit:make-module` already writes); without them the value is shown made readable.

Every module `kit:make-module` writes appears there by itself. Details: [Dashboard](../packages/dashboard.md#the-custom-chart).
