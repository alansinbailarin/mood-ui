# Add fields to a module

`kit:make-field` adds fields to a module that `kit:make-module` made. It does what you would do by hand, in the same places, and
shows you the whole diff before it writes anything.

```bash
cd backend
php artisan kit:make-field Invoices "due_on:date?:es=Vence, qty:int:es=Cantidad:default=1"
```

Commit what you have first: the command refuses a module whose files have changes git does not know (see [The diff and the
confirmation](#the-diff-and-the-confirmation)). It works in a development checkout and refuses in production.

## What it does, and what it does not

For each module it takes, in this order:

1. **Reads the module.** A module made with fields carries the **generator mark**, one line `// kit:generated {...}` in its service
   provider, and `// kit:fields:<slot>` anchors in its files (see [The anchors](build-a-module.md#the-anchors)). The mark says what
   the module is (its names, words, title, icon, branch, sections and extras); the fields are read from the module's own files.
2. **Writes a new migration**, `add_<fields>_to_<table>` (for example `add_due_on_and_qty_to_invoices_table`), with the columns, the
   indexes, the constraints and the tables of the new fields (the pivot of a `belongsToMany`, the child table of `files`), each with its
   row-level security. The module's first migration is **never edited**: the table keeps its data.
3. **Inserts the fragments** of each field at the anchors of the module's backend, frontend, tests, e2e and docs, in the order of the
   fields: in the frontend, mostly one line in the fields file (`app/utils/<singular>-fields.ts`, which the form, the detail, the table
   and the draft read) and one in the filters, so a module has no maximum of fields. And the words in the i18n JSON files (merged as data: a key that exists and differs is kept, and the command says so). The
   module's own tests (factory, samples, isolation world) are updated through the same anchors and keep passing.
4. **Shows the diff**, asks, writes, and prints what to run next.

What the fragments are: the command renders the module's stubs twice, with and without the field, and the difference is the field. So
what it writes is byte for byte what `kit:make-module` would have written for a module made with that field from the start, and it
follows every rule of the kit's UI by construction.

What it does not do: it does not move or remove a field (see [What is not covered](#what-is-not-covered)), it does not add an extra
(`export`, `import`, `limit`) to a module that has none, and it does not add the **first** file field to a module that has none (the
files service and the cleanup job are not there to receive it).

## Which modules it takes

| The module | What `kit:make-field` does |
|---|---|
| Made with fields (`--fields`, `--from`, the guided flow) | Takes it. |
| Made by v0.12.x with the template's fields (no `--fields`), **never edited** | Takes it, after making it again: see [Modules made by v0.12.x](#modules-made-by-v012x). |
| Made by v0.12.x with the template's fields, **edited** | Refuses and lists the edited files: see [Modules that were changed by hand](#modules-that-were-changed-by-hand). |
| A module of the kit (Projects, Clients, Team...) | Refuses: change it by hand. |
| Made with fields before the mark existed | Refuses: see [Modules made before kit:make-field](#modules-made-before-kitmake-field). |

## The fields

Say them as `kit:make-module` does (`php artisan kit:make-field --help` lists the types and the grammar), with one more part,
`default=`:

```bash
php artisan kit:make-field Invoices "due_on:date?:es=Vence, qty:int:es=Cantidad:default=1, kind:enum(a|b):es=Tipo" \
  --enum-labels="kind.a:es=Uno, kind.b:es=Dos"
```

Or in a JSON file, the same field objects as `kit:make-module --from`, with `fields` and, if you want a new section, `groups`:

```json
{
  "fields": [
    {
      "name": "due_on",
      "type": "date",
      "optional": true,
      "listable": true,
      "label": { "en": "Due on", "es": "Vence" }
    },
    {
      "name": "qty",
      "type": "int",
      "default": "1",
      "label": { "en": "Quantity", "es": "Cantidad" }
    },
    {
      "name": "kind",
      "type": "enum",
      "label": { "en": "Kind", "es": "Tipo" },
      "values": [
        { "value": "draft", "label": { "en": "Draft", "es": "Borrador" } },
        { "value": "sent", "label": { "en": "Sent", "es": "Enviada" } }
      ]
    }
  ]
}
```

```bash
php artisan kit:make-field Invoices --from=fields.json --yes --no-interaction
```

With a terminal and something missing (a label in a language, the default of a required field) the command asks, one question at a
time, and asks the section and the place of each field. Without a terminal it refuses and names the exact place that is missing
(`fields[0].label.fr`). Every language of `support.locales` is mandatory for the label of each new field and of each enum value, as in
`kit:make-module`; a module made before a language was installed is refused with that reason.

The options:

- `--from=<file>`: the JSON above (`{"fields": [...], "groups": [...]}`).
- `--enum-labels="kind.a:es=Uno"`: the labels of enum values, as in `kit:make-module`.
- `--list=due_on,qty`: which of the new fields the table shows at first. Without it, the fields whose type lists by default.
- `--after=<field>`: the new fields go after that field in the fields file (`<singular>-fields.ts`, which the form, the detail and the
  table draw in its order), in the filters and in the form's test (the first after it, each next one after the one before). Without it,
  a field goes at the **end of its section**. If the field is not found in a region, the field goes to the end of its section and the
  command says so.
- `--yes`: apply without asking. With no terminal it is needed.
- `--describe`: add no field, only the module's description for a coding agent (`<Plural>Mcp.php` and the guarded tag in its provider)
  that a module made before the kit's MCP server lacks. No migration; it refuses a module that has it ("has its description already"). A
  template module is made again first, as with `--upgrade`.
- `--upgrade`: make a template module again (see [Modules made by v0.12.x](#modules-made-by-v012x)). It is the only way to do that with no
  terminal; `--yes` and `--force` never do it.
- `--force`: edit even when the module has uncommitted changes, or when git cannot tell.
- `--allow-untranslated-phrases`: as in `kit:make-module`, for a person to use, never an agent.

### A required field needs a default, always

A column added to a table that has rows must give those rows a value. The command cannot know that the table is empty **where the
migration will run** (production), and an empty local table proves nothing, so a field that is not optional needs `default=<value>`
(`qty:int:default=1`), or it is refused with a message that says so. The default stays on the column. A `bool`, a required `enum`
(it starts at its first value, and `default=` is refused) and a field that has no column of its own (`belongsToMany`, `files`, `images`) need none. A `file` or a relation must
be optional.

A **unique** field cannot have a default (it gives every row the same value, and the unique index cannot be made), so a required
unique field is added **optional first**: add it with `?`, fill the rows, and make it required with a migration of your own. A
default on a unique field is only accepted when the command can prove the table has no rows, and it says that the production database
may differ.

### Sections

A field may use a section the module has. A **new** section (`groups` in the JSON) is added only to a module that already has
sections, and becomes the **last card** of the form: the command never moves a card, and a section meant for the middle of the form is
moved by hand after. A module with no sections cannot get one from this command (it would rewrap the form): make the module again
with sections.

## The diff and the confirmation

The command checks everything first, then prints a table of the files (`edited`, `new`, `manual`), the unified diff of each file, and
every part it could not place. Then it asks `Apply these changes?`. Without a terminal it needs `--yes` (the diff is printed, then
applied), which is what an agent uses.

**Uncommitted changes.** If `git status` says the module's folders or files (its package, its layer, its e2e spec and stub, its docs
page) have changes that are not committed, the command refuses and lists them: commit or stash first, so a bad edit is one `git
checkout` away. `--force` skips this. In a folder that is not a git repository it says so and goes on: make a copy first. When the
folder is a git checkout but git cannot answer (no git in the container, a folder git does not trust), the command refuses too: fix git
(`git config --global --add safe.directory <folder>`) or pass `--force`.

**All or nothing.** The files are written together; if one write fails, every file is put back as it was, and a new file and the
folders the run made are deleted.

**Line endings and indentation.** A file with CRLF line endings (a team on Windows) keeps them, line by line (a file that mixes CRLF
and LF keeps the ending of each line, and a new line takes the one of the line before it); a file indented with tabs gets the new
lines in tabs. A git checkout with `core.autocrlf` turns the files of a **template** module into CRLF, which the fingerprint reads as
edited: the command refuses it (safe) and says which files. Check out with LF, or add the field by hand.

## When an anchor is missing

If someone deleted or reworded a `kit:fields:` line, the command cannot place the part of the field that belonged there. It does not
guess: it leaves that file alone, marks the part **manual**, and prints the file, where it goes and the lines to paste, under **Paste
by hand**:

```text
In frontend/layers/invoices/app/types/invoices.ts, above the line "kit:fields:ts.record" or where the list ends (the anchor is missing):
      /** A plain day, `YYYY-MM-DD`: a date has no time zone. */
      dueOn: string | null;
```

Paste the lines where the list of fields ends. Put the comment back if you can, and **never edit an anchor line to make the command
work**. The exception is the module's backend (the model, the rules, the DTOs, the payload, the requests): a field written to every file
but one of them is fillable in none or rejected by the validation with nothing said, so when an anchor of those is gone the command
**writes nothing** and says which one.

## The first field of a kind

The first `unique`, `enum`, `date` or `datetime` field of a module changes the shape of a few lines (a guard, a badge, a setting). The
command replaces those lines when they are as the generator wrote them, and prints them for hand when you changed them. The same goes
for the first listed column of the table, which has a test of its own.

## Modules made by v0.12.x

A module made by v0.12.x with the template's four fields has no generator mark and no anchors. When it is **unedited**, the command
recognises it by its files (the same fingerprint `kit:remove-module` uses: it renders what the template writes for that name and
compares) and **makes it again** before it adds the field: the module is rendered under the profile of `kit:make-module --fields`, with
the template's fields, its words, its icon and its languages, plus the new field. The result is what `kit:make-module` would have made
with those fields and the new one, with a mark and anchors. It adds **only** the migration of the new field: the table keeps its data and
its first migration is not touched.

Before it writes, it lists the files it rewrites (and the few it deletes: only files the template wrote, which the generator no longer
writes when a module has fields; your own files in the folder, such as fixtures, stay) and asks. With no terminal it needs `--upgrade`;
`--yes` and `--force` do not say that rewriting is wanted. The list and the diff are printed all the same. After that the module is one
the usual `kit:make-field` takes.

**What breaks outside the module.** The module with fields has no `<Singular>Rules::NAME` and `::DESCRIPTION`, no
`<SINGULAR>_STATUSES` (it is `<SINGULAR>_STATUS_VALUES`, with other colours), no `<Singular>StatusBadge` component and no
`<singular>-status.ts` util (the status badge is the enum badge), and its audit and model take `array<string, mixed>` instead of exact
array shapes (`snapshot()`, `one()`); the dataset screen no longer maps `equals: [status => status]`. The command searches the other
packages, the app, the other layers and the tests for what it removes, lists every use, and refuses unless you pass `--upgrade`. The
list and these notes are printed again with the diff.

Only the modules made by **v0.12.2** are recognised: a module made by v0.12.0 or v0.12.1 differs from that render, so the fingerprint
reads it as edited and the command refuses it (nothing is written). Add the field by hand, as below.

## Modules that were changed by hand

A template module with an edited file (or an added or a deleted one) is refused, with the list of files, because making it again would
write over your changes. Add the field by hand, in the places a field touches, or move your changes out and let the command make it:

1. A migration `add_<fields>_to_<table>` with the column (and a default for a required one). Never edit the first migration.
2. The model (`$fillable`, the casts, the audit snapshot), the validation rules (store and update), the DTO (`NewInvoice`) and the
   payload that the API returns, and the filter and sort of the list request if the field filters or sorts.
3. The form (a control in the grid), the detail (a row), the table (a column and its cell), the filters, the types of the layer, the
   draft and the query utilities.
4. The words: a key in each `i18n/locales/<locale>.json` of the layer, and the lang files of the package (`data.php`, `validation.php`).
5. The tests: the factory and the samples of the module's isolation world, and the layer's tests that list the fields.

The best guide is the diff of a field you add with `kit:make-field` to an unedited module of the same kind: make a scratch copy of the
repository, run the command there, and read the diff.

## Modules made before kit:make-field

A module made with fields before the generator wrote its mark has no `// kit:generated` line, and the command refuses it. To make it one
the command takes, add the line to its service provider, inside the class, with the same indentation as the other members:

```php
// kit:generated {"v":1,"plural":"Invoices","singular":"Invoice","title":"number","icon":"tag","branch":true,"with":[],"words":{"en":{...},"es":{...}},"groups":[]}
```

The keys are `v` (always 1), `plural`, `singular`, `title` (the field that names a record), `icon`, `branch`, `with` (the extras),
`words` (a language, then each thing its phrase file asks for) and `groups` (`[{"key": "main", "label": {"en": "Main"}}]`). Copy the words
**exactly as the module has them**: the command renders the module again from them, and a word that differs is a diff the command cannot
tell from your edit. The module also needs its `kit:fields:` anchors (see [The anchors](build-a-module.md#the-anchors)); without
`kit:fields:fillable` in its model it is refused with that reason.

## What to run after

```text
Next:
  1. In backend/: php artisan migrate        (adds the columns to "invoices")
  2. Paste the manual parts above, and delete nothing: the anchors stay.   (only when there are some)
  3. In backend/: php vendor/bin/pest packages/Invoices
  4. pnpm --filter ./frontend exec vitest run layers/invoices
  5. If a field is new in a language: php artisan i18n:check
```

The command prints the warnings that apply to the migration: a unique field with a default cannot get its index in a database that has
rows.

## What is not covered

- **Moving or removing a field.** Remove one by hand with a migration of your own (and the lines the command would have added: the diff
  of adding it to a scratch module shows them). `kit:remove-module` removes a whole module, not a field.
- **Renaming a field.** Add the new one, copy the data with a migration, and remove the old one by hand.
- **Changing the type of a field.**
- **Adding an extra, or the first file field,** to a module that has none.

## Ask your agent

Paste this to your AI coding agent after replacing the description. The agent writes the fields as JSON and runs the command; it never
edits the generated files or the anchors.

> Read AGENTS.md and docs/guides/add-fields-to-a-module.md. I want to add these fields to the module **<Name>**: **<describe the
> fields in plain words>**. Languages installed: **<the codes in `support.locales`>**.
> Write a JSON file `fields.json` with `{"fields": [...]}`, the same field objects as `kit:make-module --from`: the closest type for
> each (`php artisan kit:make-field --help` lists them), a label in **every** installed language (and in each enum value), `optional`
> for what is not always known, and a `default` for every required field. Commit first (the command refuses uncommitted changes), then
> run `php artisan kit:make-field <Name> --from=fields.json --yes --no-interaction`, read the diff it printed, and if it printed a part
> under "Paste by hand", paste it where it says and never edit an anchor line. Then run `php artisan migrate`, the module's tests and
> `php artisan i18n:check`, and tell me what you ran and what happened.

See also: [Build a module](build-a-module.md), [Remove a module](remove-a-module.md).
