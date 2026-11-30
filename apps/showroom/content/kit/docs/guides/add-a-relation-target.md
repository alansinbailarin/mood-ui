# Add a relation target

A **relation target** is a kind of record that other modules may point at with a field: `belongsTo(Clients)` or
`belongsToMany(Spares)` in `kit:make-module`. Clients, Team, Branches and every module made with fields are targets already.
This guide makes a module of your own one, so a generated module can relate to it and a picker can search it. The example is a
`Tickets` package. How the fields work is in [Build a module](build-a-module.md#relations).

> A module made with fields declares itself: it writes its own `<Plural>RelationTarget` and the tag. Follow this guide only for
> a package you wrote by hand, or a module made with no fields.

## Before you start

- You have a backend package, here `backend/packages/Tickets`, with its own table, `tickets`, that has `tenant_id`.
- It has a **search source** (guide: [Add a search source](add-a-search-source.md)): the picker lists records through it, so what
  a person may pick is what they may search. It needs a **dataset** too, because the AI reads relations through one (guide:
  [Add a dataset](add-a-dataset.md)).
- Its detail page is a route of the dashboard, such as `/dashboard/tickets/{id}`.

## 1. The key

A module that points at yours keeps a composite foreign key `(tenant_id, id)`, so the database refuses a record of another workspace.
Postgres needs a unique index on exactly those columns. Give your table one in its migration:

```php
$table->unique(['tenant_id', 'id']);
```

A generated module that points at your table also creates `CREATE UNIQUE INDEX IF NOT EXISTS ...` on `(tenant_id, <key>)` in its own
migration, so a table that lacks it still works; adding it yourself keeps the intention in your migration. The key can be another
column than `id` (Team's `memberships` uses `user_id`): say it in `keyColumn()`.

## 2. The class

Implement `MoodKit\Support\Relations\RelationTarget`, as `ClientsRelationTarget` does:

| Method | Answers |
| ------ | ------- |
| `key()`, `module()`, `table()`, `keyColumn()` | `tickets`, `Tickets`, `tickets`, `id`: the registry's key, the name `--fields` writes inside `belongsTo(...)`, the table and the column other tables point at |
| `readPermission()`, `flag()` | `tickets.view` and the platform flag that turns the module on, or `null` |
| `searchSource()`, `dataset()` | the keys of the search source and of the dataset (`tickets.tickets`) |
| `detailPath()` | `/dashboard/tickets/{id}` |
| `lookup($tenantId, $userId, $id)` | one record as that person may see it, or `null`: the same answer for "not there", "not theirs" and "in the trash" |
| `records($tenantId, $userId, $ids)` | those of the ids the person may see, **in one query**, as `RelationRecord` (`id`, `title`, `path`) by id. One that is missing shows as "Not available" |
| `breaksRequiredLinks()` | `false`, unless deleting one of your records fails with an error you do not answer while a required link points at it (Team's removal of a member, `true`): the generator then refuses a required `belongsTo` to it, and an optional one empties. If you answer the refusal yourself (Branches' "in use" 409), say `false` |
| `outgoing()` | the relations your own module declares to others (`RelationLink`), or `[]`. `kit:remove-module` reads them |
| `testWorld()`, `testRecord()`, `testHide()` | below |

The target applies **its own visibility** (a branch, the trash, an erased record) and nothing else. It never checks the permission or
the flag: the module that relates does, through Rbac's and Platform's contracts, which Support may not use. A relation never reads
your tables: a module that points at yours calls `records()` and `lookup()`, never `DB::table('tickets')`.

## 3. The tag

In the package's service provider:

```php
$this->app->tag([TicketsRelationTarget::class], 'relation.targets');
```

The registry checks each target the first time it is used, and a key declared twice or a source that does not exist throws a
mistake in code, not a refusal at the user.

## 4. The tests' world

The generated tests of a module that points at yours need a real record of yours. `testWorld()` is a file under `backend/packages`
that defines the test helpers (`Tickets/tests/Support/tickets-world.php`, which defines `aTicket()`), and `testRecord()` is a PHP
expression that uses `$test` (the Pest test), `$tenant` (a workspace) and `$n` (1, 2, 3), and makes a record and answers its id:

```php
public function testWorld(): string
{
    return 'Tickets/tests/Support/tickets-world.php';
}

public function testRecord(): string
{
    return 'aTicket($test, $tenant, "Linked ticket {$n}")->id';
}
```

Each call must make a different record, names included. `testWorld()` may be `null` when the expression needs no helper file.

`testHide()` is a PHP statement that takes one record out of everyone's sight and leaves its row (it trashes it or deactivates it), using
`$test`, `$tenant`, `$id` and the `DB` facade: the generated tests use it to prove that an edit keeps the links of a set that nobody can
see any more. Answer `null` when your records have no such state.

```php
public function testHide(): string
{
    return 'DB::table(\'tickets\')->where(\'id\', $id)->update([\'deleted_at\' => now()]);';
}
```

## 5. The panel on its page

A module that relates to yours adds a panel to your detail page with the `kit:record:related` hook. Your page only has to host it, with
one line after its sections, inside the loaded part of the page:

```vue
<RecordRelatedPanels v-if="ticket" target="tickets" :record-id="id" />
```

It draws nothing while no layer pushes a panel. See `kit:record:related` in [Frontend](../frontend.md).
