# Build a module

A module of your own is a backend package plus a frontend layer (see [Architecture](../concepts/architecture.md#where-your-code-goes)).
You do not start one from an empty folder. One command, `php artisan kit:make-module`, makes it with **your fields**, with its
tests, wired to every screen that has to know about it. It starts from the kit's template module ([Projects](../packages/projects.md))
and writes your fields where the template has its own.

```bash
cd backend
php artisan kit:make-module Invoices --es="factura,facturas,f" \
  --fields="number:string(40):es=Folio, amount:money:es=Monto, status:enum(draft|sent|paid):es=Estado, paid_at:date?:es=Pagada el" \
  --enum-labels="status.draft:es=Borrador, status.sent:es=Enviada, status.paid:es=Pagada" \
  --list=number,amount,status
```

That makes a working, tested module of invoices that follows every standard of the kit: a table with row-level security, a list
with search, filters, sorting and pages, a form, permissions, an entry in the sidebar, a search source, a card on the home, a **+**
action in the top bar, words in every language of the app, and a platform flag that keeps it off until you turn it on. It also
declares what the module offers to read and to do (a dataset and two actions, which the kit checks and the paid Mood Kit AI add-on
reads), and ships the test that proves its records never cross a workspace. Nothing of the kit's own code is edited, so the kit's tests
and checks keep passing.

## The three ways in

There are three ways to say what the module is, and they all fill the same spec (`ModuleSpec`), which is the only input the
generator reads:

1. **The guided flow.** Run `php artisan kit:make-module` with a terminal and the command asks, one question at a time, only what
   you left out. `--guided` asks every question even for what the options already say.
2. **Options.** `--fields`, `--words`, `--list` and the rest, as in the example above. With no terminal the command never asks: it
   refuses and names the option that is missing.
3. **A JSON file.** `--from=invoices.json` reads the whole spec. It is the way to hand the job to an AI agent (see
   [Ask your agent](#ask-your-agent)), and it can say things the options cannot.

The generated screens follow the kit's look rules (docs/frontend.md, "Design rules"): the status badge takes its color from core's `STATUS_TONES`, cards open with `KitCardHeader`, empty lists use `KitEmptyState`, a row opens with an eye or a pencil, and the page action bar has no Undo. Keep to them when you change what the generator wrote.

With no fields given the output is the template's own (a name, a description, a status and an optional due date), byte for byte
what version 0.12.2 wrote.

## The guided flow

The questions come in the order of the spec, each answer is checked with the rule the options and the JSON use, and a wrong
answer is asked again with the reason:

1. The module's name (plural, StudlyCase) and its singular.
2. The words of each language that the language's phrase file asks for (a language that can work them out from the name, such as
   English, is not asked unless you pass `--guided`).
3. "Add fields?" Answer no and the module gets the template's four fields. Answer yes and, for each field: its name (snake_case),
   its type, its label in every language, whether it is required, the arguments of its type (the longest text, the digits of a
   decimal, the values of an enum with a label for each in every language), and "Add another field?".
4. "Split the form into sections?" If yes: the title of each section in every language, and the section of each field.
5. Which string field names a record (the title), and which fields show in the list at first.
6. "Can a record belong to a branch?" and the icon of the sidebar entry.
7. "Which extras does the module have?", a multiple choice of `export`, `import` and `limit` (see [Export, import and limit](#export-import-and-limit)).
8. A summary: the extras, a table of fields (type, required, section, in the list, searched, filtered, sorted), a drawing of the form's rows
   and the list of files it will write. "Write the module?" is the last question.

After it writes, the flow prints the **equivalent command and the equivalent JSON**, so you can repeat the module without questions
or give it to an agent. A spec the options cannot say (a unique field, a section) prints the JSON alone and says why.

## The options

| Option | What it is |
| ------ | ---------- |
| `name` | The module in the **plural**, in StudlyCase: `Invoices`, `PriceLists`. From 3 to 40 characters, letters and digits only. It is the name of the package, of its URLs (`/api/v1/price-lists`) and of its table (`price_lists`). |
| `--singular=` | The singular, when it is not the name without its plural: `--singular=Person` for `People`. The command works out the usual ones (`Invoice`, `Category`, `Status`) and tells you which it chose. |
| `--words=` | The words of one language, once per language: `--words="es:factura,facturas,f"`. What a language asks for (`needs`) is in its phrase file; `php artisan kit:make-module --help` lists it for each installed language. |
| `--es=`, `--en=` | Short for `--words="es:singular,plural,gender"` (the gender is `m` or `f`) and `--words="en:singular,plural"`. English works out its words from the name, and picks "a" or "an" by how the word sounds; write an acronym in capitals (`--en="SMS,SMSs"`). |
| `--fields=` | The fields, in the order of the form: `name:type[(args)][?][:locale=Label]`, separated by commas. A `?` makes a field optional. The label in English comes from the name (`paid_at` is "Paid at"); every other language needs a label. |
| `--enum-labels=` | A label for each value of each enum and language: `"status.draft:es=Borrador, status.sent:es=Enviada"`. |
| `--list=` | The fields the table shows at first: `--list=number,amount`. The title is always there. With none, the title and the first fields whose type lists by default, up to four. |
| `--title=` | The string field that names a record (default: the first required one). It is the first column and the name in confirmations. |
| `--icon=` | The icon of the sidebar entry, the search group and the **+** action: a key of `REGISTRY` in `frontend/layers/core/app/utils/menu-icon.ts`. Default `briefcase`. |
| `--no-branch` | The records do not belong to a branch (see [What stays fixed](#what-stays-fixed-in-every-module)). |
| `--with=` | The extras, separated by commas: `--with=export,import,limit`. See [Export, import and limit](#export-import-and-limit). With none, the module is exactly what it was without the option. |
| `--tour` | A guided tour of the list page: a plugin on the header, the toolbar, New and a row's actions, its test, and its words in every language. See [Add a guided tour](add-a-tour.md#a-module-made-with-kitmake-module). With none, the module is exactly what it was without the option. |
| `--from=` | A JSON file with the whole spec. It takes the whole spec, so it cannot be mixed with `--fields`, `--enum-labels`, `--words`, `--es`, `--en`, `--singular`, `--title`, `--list`, `--icon`, `--with`, `--tour` or `--no-branch`: the command refuses the mix. Only `--no-install` and `--allow-untranslated-phrases` go with it. |
| `--guided` | Ask every question, even for what the options already say. It needs a terminal. |
| `--allow-untranslated-phrases` | Write the module even when the phrase file of a language is still a copy of English (see [Languages](#languages)). |
| `--no-install` | Does not run `composer update mood-kit/<name>`; it prints the command instead. |

The options can say a `?` for optional and nothing more about a field. Marks that only the JSON can say: `unique`, `sensitive`,
`searchable`, `sortable`, `listable`, `group`, and the module's `groups`.

A feminine noun that takes "el" in the singular (`el agua`) needs a small edit of the Spanish files afterwards.

The command writes code, so it runs only where you develop, never in production. It checks everything before it writes
anything, never overwrites a file, and takes back what it wrote if something fails halfway. It refuses, and says why and what
to do, when:

- the name is not StudlyCase, is too short, or is too long (33 characters once written as snake case, so that the names of the
  table's indexes and constraints stay within the 63 characters Postgres keeps), is a word PHP reserves (`List`, `Class`,
  `Array`...), a global type or reserved word of TypeScript the frontend would use as a name (`Record`, `Event`, `Date`,
  `Request`, `File`, `Export`, `Import`, `Delete`...), or is a name the kit uses itself (`Support`, `Platform`, `Billing`,
  `Users`...);
- the singular is the same word as the plural, or is not StudlyCase;
- a singular, in English or in Spanish, is longer than three words or 27 characters (the kit's tooltips are five words and 40
  characters at most, and "Keep the <singular>" must fit): shorten the English ones with `--en="line adjustment,line adjustments"`;
- a package, a frontend layer, a config file, a table, a route, a screen of the dashboard or a key of the words already has the
  name, or another package declares a permission, a flag, a menu entry, a limiter or a words namespace of the same name
  (`Invoices` is refused, since Billing has `invoices.view`);
- a class of the module would have the name of one it imports (a module of `Models` and `Model`);
- a word or a label has anything the file it lands in cannot hold: words take letters and spaces only; a label may not contain `%%`;
- a field name is not snake_case, repeats, or is one the module fixes itself (`id`, `tenant_id`, `branch_id`, the timestamps);
- a language of `support.locales` has no words, or a field or an enum value has no label in it, and the command cannot ask;
- the phrase file of a language is still a copy of English and you did not pass `--allow-untranslated-phrases`;
- any file it would write exists already, or `backend/composer.json` has no place for the package.

Every refusal names the exact place, as a path into the spec: `fields[2].values[0].label.fr`.

## The types

Eighteen field types are registered. Each is a class behind one contract, listed in one registry (`FieldTypes`), which the parsers,
the flow, `--help` and the tests all read, so this table and `php artisan kit:make-module --help` cannot disagree. The column is the
Postgres column; "Control" is the form's mood-ui component. A mark of the JSON (`searchable`, `sortable`) overrides a type's own
habit.

| Type | Syntax | Column | Control | Width | List | Search | Filter | Sort |
| ---- | ------ | ------ | ------- | ----- | ---- | ------ | ------ | ---- |
| `string` | `string[(max)]` | `varchar(255)` or `max` | `Input` | half | yes | yes | none | yes |
| `text` | `text[(max)]` | `text` (5000 characters unless `max`) | `Textarea` | full | no | yes | none | no |
| `int` | `int` | `integer` | `NumberInput` | half | yes | no | range | yes |
| `decimal` | `decimal[(precision,scale)]` | `numeric(12,2)` or as given | `NumberInput` | half | yes | no | range | yes |
| `money` | `money` | `numeric(12,2)` | `NumberInput` with the currency as suffix | half | yes | no | range | yes |
| `bool` | `bool` | `boolean`, default false | `GlassSwitch` | half | yes | no | yes or no | no |
| `date` | `date` | `date` | `DateField` | half | yes | no | range | yes |
| `datetime` | `datetime` | `timestamptz` | `DateTimeField` | half | yes | no | range | yes |
| `enum` | `enum(value\|value\|...)` | `varchar(40)` with a `CHECK` | `KitSelect` | half | yes | no | set of values | yes |
| `email` | `email` | `varchar(255)` | `Input type="email"` | half | yes | yes | none | yes |
| `phone` | `phone` | `varchar(40)` | `PhoneInput` | half | yes | yes | none | no |
| `url` | `url` | `varchar(2048)` | `Input type="url"` | full | yes | no | none | no |
| `file` | `file[(types,maxMb)]` | `jsonb`, one file, always optional | `KitFileField` | full | yes | no | none | no |
| `image` | `image[(maxMb)]` | `jsonb`, one picture with a thumbnail, always optional | `KitFileField` | full | yes | no | none | no |
| `files` | `files[(types,maxMb)]` | rows of `<table>_files`, always optional | `KitFileField` | full, under the other fields | no | no | none | no |
| `images` | `images[(maxMb)]` | rows of `<table>_files`, always optional | `KitFileField` | full, under the other fields | no | no | none | no |
| `belongsTo` | `belongsTo(Module\|self)` | `uuid`, with a composite foreign key `(tenant_id, id)` to the module it points at | `KitRecordPicker` | half | yes | no | a record | no |
| `belongsToMany` | `belongsToMany(Module)` | none: rows of a pivot `<table>_<relation>`, in the same workspace | `KitRecordPicker multiple` | full | no | no | a record it holds | no |

Notes:

- A **required enum** gets the DB default and the DTO default of its first value; an optional one is nullable with no default.
  Each enum is a backed PHP enum named `<Singular><Field>` and a badge in the list.
- **`money`** is an amount in the workspace's currency (Settings, Localization), shown with `moneyText()`. There is no currency per
  row: changing the workspace's currency reinterprets the stored numbers.
- **`datetime`** is stored in UTC and shown in the workspace's time zone. A day filter uses the day's bounds in that zone.
- **`bool`** is never empty, so it has no "optional".
- **`unique`** (JSON only) is a partial unique index on `(tenant_id, column)` that ignores records in the trash, plus a rule
  scoped to the workspace. A duplicate is a 422 on the field.
- **`sensitive`** (JSON only) marks the dataset's column as one that needs its own permission.
- **`file`, `image`, `files` and `images`** hold files, and have their own section: see [Files](#files).

## The JSON spec

`backend/packages/Support/resources/module-spec.schema.json` is the schema of the file (point your editor at it with `"$schema"`).
A complete example:

```json
{
  "name": "Invoices",
  "words": {
    "en": { "singular": "invoice", "plural": "invoices" },
    "es": { "singular": "factura", "plural": "facturas", "gender": "f" }
  },
  "icon": "tag",
  "title": "number",
  "with": ["export", "import", "limit"],
  "groups": [
    { "key": "billing", "label": { "en": "Billing", "es": "Facturación" } },
    { "key": "payment", "label": { "en": "Payment", "es": "Pago" } }
  ],
  "fields": [
    { "name": "number", "type": "string", "args": { "max": 40 }, "unique": true, "group": "billing", "label": { "en": "Number", "es": "Folio" } },
    { "name": "amount", "type": "money", "listable": true, "group": "billing", "label": { "en": "Amount", "es": "Monto" } },
    {
      "name": "status",
      "type": "enum",
      "listable": true,
      "group": "payment",
      "label": { "en": "Status", "es": "Estado" },
      "values": [
        { "value": "draft", "label": { "en": "Draft", "es": "Borrador" } },
        { "value": "sent", "label": { "en": "Sent", "es": "Enviada" } },
        { "value": "paid", "label": { "en": "Paid", "es": "Pagada" } }
      ]
    },
    { "name": "paid_at", "type": "date", "optional": true, "group": "payment", "label": { "en": "Paid on", "es": "Pagada el" } },
    { "name": "receipt", "type": "file", "args": { "types": ["pdf"], "maxMb": 10 }, "optional": true, "group": "payment", "label": { "en": "Receipt", "es": "Recibo" } }
  ]
}
```

The keys of the top level: `name`, `singular`, `words` (by language, what that language's phrase file asks for), `title`, `icon`,
`branch` (`false` is `--no-branch`), `with` (the extras, as in `--with`), `tour` (`true` is `--tour`), `groups` and `fields`. A field takes `name`, `type`, `args` (`max` for `string` and `text`;
`precision` and `scale` together for `decimal`; `types` and `maxMb` for `file` and `files`, `maxMb` alone for `image` and `images`; `target` for `belongsTo` and `belongsToMany`, the module's name or `self`), `optional`, `unique`, `searchable`, `sortable`, `listable`, `sensitive`, `group`,
`label` (a label in every language) and, for an enum, `values` (at least two, each with a label in every language). A key the
schema does not know is refused with its path, as is a type that is not registered (the message lists the ones that are).

## Languages

**Every language of `support.locales` is mandatory and equal.** A module is never made in English only: the words, every field label,
every enum label and every section title exist in each installed language, or the command refuses and names the path.

The texts that are not yours (the buttons, the hints, "No ... yet", the tooltips) come from a **phrase file** per language. The kit
ships `en` and `es` in `backend/packages/Support/resources/module-phrases/`. A language you add with `kit:add-locale` gets a copy of
the English file in `backend/resources/module-phrases/<code>.php`, which you translate once (see
[Add a locale](add-a-locale.md#the-module-phrase-file)). A phrase file has three parts:

- `needs`: what the generator asks for in that language (`singular`, `plural`, and for Spanish a `gender`);
- `variants`: words that follow a need, such as the article that follows the gender (`{{a}}`, `{{el}}`, `{{o}}`);
- `phrases`: the texts, with `{{singular}}`, `{{plural}}`, `{{Singular}}` and each variant as placeholders. Double braces,
  so they never collide with `:name` in the PHP lang files or `{name}` in the JSON ones.

While the phrase file of an installed language is still a copy of English the command refuses, since it would write an English
module under a French flag. Translate the file, or pass `--allow-untranslated-phrases` to write the module with English texts and
translate afterwards.

## The form and its sections

The create form, the edit form and the read-only detail draw one description, the **grid**. Fields fill rows of two columns in the
order you declared them. A `full` field (a text, a url, a file, a set of records) takes a row to itself; a `half` field with no partner
keeps its half; several files go at the end of their card. Below `md` the form is one column. CSS does the packing.

The fields are a list, **one line each**, in `frontend/layers/<name>/app/utils/<singular>-fields.ts`: its name, its key in the draft and
the API, its kind (the type of the spec), its section, whether it is optional or listed, and what its type needs (`max`, `scale`, an
enum's values and colors, a file's types and size, a relation's target). The form loops over the cards and, in each, over its fields:
each one is core's `KitFormField`, which draws the mood-ui control of its kind with the id and test id `<singular>-<name>`. The detail
draws each value with core's `KitFieldValue` and the table its cells with the same component; the draft (`<singular>-draft.ts`) and the
list's columns read the list too. So **a module has no maximum of fields**: a field adds a line to the list and to the filters, and every
generated file stays under the frontend's lint limit of 300 lines (`MakeModuleManyFieldsTest` renders a module of sixty fields of every
type, and CI lints it). To change how one field is drawn, give the form its slot `field-<name>` (it gets the field, the draft and `set`).

Add `groups` (JSON, or the flow's "Split the form into sections?") and the form and the detail get a titled block per group, listed in
`<SINGULAR>_SECTIONS` of the same file. A field with no group goes to the first one. A group with no field is dropped, but the first
block stays because the fixed fields (the branch) close it.

## The list

A module with fields has this list:

- **`KitListToolbar`**, core's one toolbar for lists. The search is always in view and never goes in a panel; so is the page's
  primary action (the **New ...** button in the page header, which nothing in the toolbar moves). The order is a chip, and at most
  **two** filters are chips too (the sets of values and the yes or no). Every other filter goes in one **Filters** popover, one
  filter per row, with its heading and Apply and Clear in view; a date or datetime filter there is one `DateRangeField`, a number
  range is two inputs. The button says how many filters are on ("Filters, 3"), and each of them also shows outside as a chip you can
  remove, so a filter never narrows the list out of sight. On a phone the panel is a bottom sheet. `<Plural>Filters.vue` says each
  filter in one line, with its `control` (`range`, `dates`, `set`, `bool` or `record`): the toolbar draws the control and writes its
  chip, so the file grows by one line a filter (and one a sortable field). A slot `field-<key>` or `chip-<key>` replaces one control.
- **A column picker** next to the filters: a menu with a row per column, a check on those shown, and "Reset columns". The title
  column is locked on. The choice is the **person's, per workspace**, and it is saved in the new `user_preferences` table (the
  Settings package: `GET` and `PUT /me/preferences/table.<module>.columns`, a value of `{"visible": [...]}`), so it follows
  the person to another device. The columns a module starts with are the title and the fields marked `listable`.
- **Search** over the fields whose type searches (and the ones you mark `searchable`), case-insensitive and safe with `%` and `_`.
- **Filters and sort** per type, as in the table above. The API accepts only the sort values and filters of the module's own
  whitelist (`<Singular>Query::sortValues()`); anything else is a 422, never a column name from the URL.
- **Indexes** on `(tenant_id, column)` for every field that filters or sorts.

A module with **no fields** (the template output) keeps the template's own list and has no column picker: it stays identical to
version 0.12.2.

## Files

Four types keep files. `file(types,maxMb)` keeps one file of the types you list (`pdf|docx`, up to `maxMb`) in a `jsonb` column.
`image(maxMb)` keeps one picture (PNG, JPG or WEBP) in a `jsonb` column and a thumbnail of it. `files(types,maxMb)` and
`images(maxMb)` keep many, up to 20 each, in `<table>_files`, one child table that all the module's multiple fields share (a `field`
column says which), and show them under the other fields of their section, full width, in the order the person put them.

- **A file field is always optional.** The record exists before its files do, so a required file would make every action of the AI,
  every import and every test fixture fail, and a `NOT NULL` would be a lie. The command refuses `receipt:file` without a `?` and says
  where (`fields[2].optional`); the JSON example writes `"optional": true`. A required file is a later, form-level rule.
- **The upload goes from the browser to the bucket**, with a short-lived address (`POST /<module>/files/presign`), and nothing is
  taken yet. The **save of the record** names the upload and takes it, inside the same transaction: the API checks the extension, the
  real type read from the first bytes and the size (the one the bucket reports, before a byte is read), and keeps the file. A file
  never exists without the record that holds it. Sending a single field `null` removes its file, leaving it out keeps it, and a
  multiple field is sent as the whole ordered list (an `{id}` keeps a file, an `{upload, name}` adds one, a file left out goes).
- **What is accepted is a closed list**: `pdf`, `png`, `jpg`, `jpeg`, `webp`, `gif`, `txt`, `csv`, `docx`, `xlsx`, `pptx` and `zip`.
  `svg`, `html`, `xml`, scripts and executables are refused whatever the name says. A `docx`, `xlsx` or `pptx` may read as a zip,
  so a zip renamed to one of them is kept, which is why every download is an attachment. The caps are 100 MB for `file` and `files`
  and 20 MB for `image` and `images` (a picture is decoded whole in memory); the default is 10 MB and the types `pdf`, `png`, `jpg`,
  `jpeg`, `webp`, `docx`, `xlsx`, `csv` and `txt`.
- **A picture is written again** (decoded, shrunk to 2400 pixels at most and encoded), so nothing that rode along with it survives,
  and it gets a thumbnail of 320 pixels.
- **Files are private.** The key is `private/<workspace>/<module>/<uuid>.<ext>`, which `assets:prepare-bucket` never opens and a
  module never serves. A file is read with a **signed GET**, short-lived and as an attachment, that the API issues only after it found
  the record as the person (its workspace, its branch, not in the trash): `GET /<module>/<id>/files/<field>[/<fileId>]` answers
  `{url, expiresAt}`. Who may read a file is decided by the record that holds it, never by its key. The thumbnails of a record's
  payload are signed too (inline, 15 minutes): a page asks for a new one a minute before its own expires, or when the picture fails to
  load (`GET .../files/<field>[/<fileId>]?thumbnail=1`). The files are copied in the bucket only if the upload is still the object that
  was checked (its ETag), and are stamped `Cache-Control: private, max-age=0`.
- **Nothing is left behind.** A file that is replaced or removed, and every file of a record deleted for good, is deleted by a queued
  job after the change committed (`Delete<Singular>Files`, retried, idempotent). A record in the trash keeps its files. A save that
  fails takes back what it wrote at once, and an upload is deleted only after the record committed, so a save that rolled back can be
  sent again. An upload nobody saved stays in `uploads/<workspace>/`, which the bucket's lifecycle rule clears (see
  [Storage](../configuration/storage.md)); `r2.dev` must be off once a module has file fields. The page's Save waits while a file is
  still going to the bucket.
- **The dataset and the audit trail** carry the name, the type and the size of a file (`<field>_name`, `_type`, `_bytes`; for many
  `_names`, `_count`, `_bytes`), and the audit entry each file's id, name and size (so a file replaced under the same name shows), never a key or an address. The
  most files a multiple field takes is `support.uploads.max_files_per_field` (20).
- **The tests need a bucket**: the generated tests of the files run against a real one (MinIO in development, the `...-test` bucket
  of `backend/.env.testing`), so a CI of yours must start one as ours does. The module also needs `NUXT_SECURITY_ASSETS_UPLOAD_URL` so
  the thumbnails load, and CORS for `PUT` on the bucket, as the logo and the public page's images do.
- **Limits**: the assets disk must be S3 compatible (MinIO, R2, S3); on any other the upload address answers 404. Deleting a whole
  workspace removes its rows but not its objects in the bucket: a closed workspace's `private/<workspace>/` prefix is for you to purge.

## Relations

Two types link a module to the records of another one. `belongsTo(Module)` keeps one record (`client:belongsTo(Clients)`), and
`belongsToMany(Module)` keeps several (`spares:belongsToMany(Spares)?`). `belongsTo(self)` points at a record of the same module,
for a tree (`parent:belongsTo(self)?`); `belongsToMany(self)` is not offered.

- **The targets you can name** are Clients, Team and Branches, and every module made with fields (their plural, as in
  `belongsTo(Spares)`). `kit:make-module` refuses any other name and lists the ones there are. Make the target first: a module
  must exist before another points at it. A module made with no fields (the template output) cannot be a target. A module of your
  own becomes one by following [Add a relation target](add-a-relation-target.md).
- **Names**: a field named `client` is stored as `client_id`, and `spares` as `spares_ids`; the API says `clientId` and `sparesIds`.
  Name the field after the relation, in the singular for a `belongsTo`.
- **The three guarantees.** The database refuses another workspace's record, because the foreign key carries `tenant_id` together
  with the id. The API answers "not found" for a record the person may not see, the same as for one that does not exist, so an id
  never tells whether it exists elsewhere. And the person needs the target's read permission, and its platform flag on, to link it
  at all.
- **Deleting.** A required link refuses to delete the record it points at (the database says so). An optional one empties.
  A **required** `belongsTo(Team)` is refused by `kit:make-module` ("cannot be a required link"): a member is removed for good, and a
  record that must point at them would stop their removal. Make it optional (`owner:belongsTo(Team)?`): the link empties when the
  member is removed. If a module of your own holds on to members that way anyway, removing the member answers 409 (`team.member_in_use`,
  "Deactivate them instead") and changes nothing, as deleting a branch a record holds on to does. A set
  keeps its links in a table of its own, `<table>_<relation>`, and deleting either side removes the links. A record in the **trash**
  fires none of this: the link stays, and a single link shows "Not available". Saving a record whose link did not
  change never checks it again, so a client trashed since does not block an edit. A **set** shows only the records the person may
  see: one in the trash, or out of their sight, is not sent, and an edit keeps it (it is never removed by someone who could not see
  it). An edit checks only the ids that are new to the set, and a person who may not read the target at all cannot change the set
  (the edit is refused, nothing is wiped).
- **The self tree** is always optional, a record cannot be its own parent, and a parent that would close a loop is refused at the
  field.
- **The screens.** The form has a searchable picker (a set shows its records as chips), the list a linked cell or chips (a set's
  column is off until it is chosen in the column picker) and a filter by record, and the detail a link to each record. The target's
  own page, Clients' for example, gets a panel with the records that point at it, a link to each and a **New** button that opens the
  form with the record already chosen; the panel is gone when the module's flag is off or the person lacks its `view` permission.
  The panel's title is the module's name, plus the relation's label ("Orders · Parent order") when the records point at it through the
  module itself, or through two relations to the same target, so two panels are never told apart by position.
- **The tests** it writes prove that a record of another workspace is refused (through the API and straight in the database),
  what deleting does, that a loop is refused, and that a page of records costs a fixed number of queries.

Limits: a picker loads the first 100 records of the target, in the target's own order (`search.relation_options`, see [Search](../packages/search.md#configuration)),
searched by the server for a `belongsTo` and filtered in the page for a set; a set holds at most 200 records; a set is not a field
the AI can fill (it can read it through the dataset); and mutual required links between two modules cannot be made.

```
php artisan kit:make-module Orders --fields="number:string, client:belongsTo(Clients), parent:belongsTo(self)?, spares:belongsToMany(Spares)?" ...
```

In the JSON spec a relation is `{ "name": "client", "type": "belongsTo", "target": "Clients", "label": { ... } }`, and
`"target": "self"` is the module itself.

## Export, import and limit

`--with=export,import,limit` (or `"with": ["export", "import", "limit"]` in the JSON, or the guided flow's question) gives the module any
of three extras. Each is optional, they do not depend on one another, and a module made without `--with` is byte for byte what it
was before them. A module with an extra always takes the custom profile, as `--no-branch` does.

- **`export`**: the list as a CSV file.
- **`import`**: records from a CSV file, with a mapping of columns, a preview and a run in the queue.
- **`limit`**: a number of records per plan.

`export` and `import` add the permissions `<name>.export` and `<name>.import`. The owner and the manager have them; give them to another
role in Settings.

### What each one writes

| Extra | What it writes |
| ----- | -------------- |
| `export` and `import` | `<Plural>Columns` (the columns, in one place), `<Singular>TransferPayload` and the run tables of the module (`<table>_exports`, `<table>_imports`, `<table>_import_errors`, made in the module's own migration and dropped with it), a command that prunes the old runs every night, the words of both, and an isolation test of two workspaces |
| `export` | `<Plural>Exports` (what the list's query is, and how each cell is written), the `<Singular>Export` model, `<Plural>ExportController`, the export button in the list's toolbar, a page that follows a queued export, and their tests |
| `import` | `<Plural>Imports` (how each cell is read, and how a record is made), the `<Singular>Import` and `<Singular>ImportError` models, `<Plural>ImportsController`, the import page (upload, mapping, preview, run, result), and their tests |
| `limit` | `<Plural>Plans` (the module's quota for the plan editor), a counter of live records, `limit_by_tier` in the module's config, the quota check inside the Create action, the **New** button and the top bar's **+** off at the limit with a tooltip, and their tests |

The engine is not generated: it is Support's `MoodKit\Support\Transfer`, which the module's thin classes call. A module is about a dozen
small files on top of it, and you never edit the engine for one module.

### The export

- The button sits in the list's toolbar. It exports the rows the search and the filters show, in the list's order, with the columns the
  table shows or **all** of them. The header is each column's label in the person's language.
- Up to `support.transfers.inline_rows` rows (1000) are the answer to the click. A longer list is a **job in the queue**: the person goes
  to a page that follows it, is told in the app and by email when it is ready, and downloads it there. The job reads the ids of the list once, in its
  order, so a record made or changed while it runs neither repeats a row nor hides another, and it forgets the words typed to narrow the list
  when it ends.
- The file is stored **encrypted** with the app key (the bucket is public by policy, and an export holds people's data). The download is a
  signed link that lives `download_url_minutes` (10), is bound to the export, and works only with the session of the person who asked:
  the web app keeps its token in the browser, not in a cookie, so a link alone downloads nothing. A person who works at some branches
  exports the records of those branches only, in a job too.
- Every cell is quoted and a cell that a spreadsheet would run as a formula (one that starts with `-`, `+`, `=` or `@`) is written with a `'` in front, which the import takes off again, so `-12.50` and `-50% promo` come back as they were. Dates are `Y-m-d`, date and time ISO 8601,
  money and decimals plain (`1234.50`), booleans `yes` or `no`, an enum its value, a file field the names of its files, a relation the
  title of the record.

### The import

The **Import** button is in the list's header (the `secondary` slot of `PageHeader`), a labelled outline button next to **New** (the `primary` one; on a phone both float at the bottom right, Import above New, as in Clients); the toolbar keeps the export
and the column picker. At the plan's limit it is off with a tooltip, like New, and so it is while a super admin acts as the person.

1. **Upload** a CSV with a row of headers. A header is matched to a field by its name or its label **in any installed language**,
   ignoring case, accents, `_` and `-`, so a file the export made goes back in as it is. The person can change any match.
2. **Preview**: how many rows would be created and the first errors (`import.preview_errors`), each with its line and its field. An
   error never repeats the value of the cell.
3. **Run**: the import is queued, and a job makes the records in parts of `import.chunk` rows (200). Each record is made through the
   module's own `Create<Singular>`, so the limit, the audit entry, the unique guard and the branch check run as for one record by hand.
   A row that fails is recorded, and the others go on.
4. **Result**: the progress, then the counts and the rows that failed.

It **only creates** records: it never updates one or looks for a duplicate. A relation cell is the **title** of a record that the person
may see, found through the target's search; one that is not found is the row's error. A file field is never imported. An enum takes its
value or any of its labels, a boolean `true`, `false`, `1`, `0`, `yes`, `no`, `si` or `sí`, a number `1,234.50` or `1.234,50`. A record gets
the branch of the person who imports when they work in exactly one, and no branch otherwise. SpecChecks refuses `import` when a **required**
field has a type a cell cannot fill (a file): make it optional with `?`, or leave `import` out.

### The limit

The plan limits how many records of the module a workspace keeps, not counting the trash. The numbers are `limit_by_tier` in the module's
config (free 100, pro 5000, business no limit, the same as the kit's clients), and a plan with no value of its own takes the one of the
highest tier at or below its own. The admin's plan editor lists the limit like any quota and changes it for each plan. At the limit the
**+** actions and the import's button are off with a tooltip (and "See plans" stands beside New for whoever may see the subscription), a Create answers the quota error, and an import that would not fit is refused before anything is queued.

### How it differs from Clients

Clients has an import and an export too, written before this engine, and they are not the same:

- Clients' **export streams** a file in the answer, up to `clients.export_max_rows`, with no job, no notification and no signed link. The
  queued export above 1000 rows is new design, built from Clients' import pieces. It has no production history yet.
- There are **two import runners** on purpose. Clients' is welded to its dedupe, tags, consent and phones, and the generic one only
  creates, so Clients' did not move onto it. Both share the state machine (`uploaded`, `queued`, `running`, `finished`, `failed`), the
  parts and the prune. The CSV, the encrypted file and the "act as the uploader" guard are Support's and Clients uses them.
- Clients' own tests did not change when its internals moved to Support: the same behavior.

### The limits of the extras

- A generated import has **no branch choice**: a record gets the importer's branch as said above.
- The export holds its file in memory: `support.transfers.export_max_rows` (50000) and `export_max_bytes` cap it. Raise them with the memory.
- A person starts `exports_per_hour` exports and `import.uploads_per_hour` uploads an hour (10 each), and a super admin acting as someone
  can do neither.
- The queued export and the import need a running queue worker (`queue:work`), and the scheduler runs the prune.
- To change the limits of the engine, change `support.transfers.*` in `backend/config/support.php`. The package's `config/support.php` lists
  every key with its default.
- To add a field to a module that has the extras, write its column in `<Plural>Columns` and its two arms in `<Plural>Exports` and
  `<Plural>Imports`, or run `kit:make-field`.

## What stays fixed in every module

Whatever the fields, a module has: the tenant column with forced row-level security, the audit columns, soft delete, the optional
branch, a flag, `<name>.view` and `<name>.manage`, a search source, a widget with the total of live records, a dataset and two
actions, and the isolation test.

**`--no-branch`** (or `"branch": false`) takes the branch out of everything it touches: the column and its index, the model, the
rules and the DTOs, the actions, the visibility scope, the branch error and its words, the branch test, the dataset's scope and the
form, the detail and the table. Use it when records never belong to a branch. Without it, a record with no branch belongs to the whole
workspace, and the branch select only shows while the workspace works by branch.

## The anchors

After each list of fields, a generated file has a comment: `// kit:fields:<slot>` in code and
`<!-- kit:fields:<slot> -->` in a template. The form, the detail and the table have none: they draw the fields file, whose list ends at
`// kit:fields:form.fields` (and its cards at `// kit:fields:form.sections`). The anchor is how [`kit:make-field`](add-fields-to-a-module.md), the command that adds a
field to an existing module, finds where each field's lines go. **Never edit, move or delete an anchor line.** JSON and Markdown files have none. A
module with `export` or `import` has three more regions with anchors, `kit:fields:transfer.columns`, `kit:fields:transfer.export` and
`kit:fields:transfer.import`, in its `<Plural>Columns`, `<Plural>Exports` and `<Plural>Imports` classes (and the columns' twin in
`<singular>-transfers.ts`): the lines of a field's column, and the two arms that write and read its cell.

A module made with fields also has **one more line**, in its service provider: `// kit:generated {...}`. It holds what a later
command needs to render the module's stubs again (the names and the words, the title, the icon, the branch, the sections and the extras),
never the fields, which the module's own files say. A module made with no fields, and the template's own modules, have none and are not
ones a command edits. Never edit it.

## Limits, and what is next

- The extras (`export`, `import`, `limit`) are chosen when the module is made. `kit:make-field` adds fields, not extras, so adding one to
  a module that exists is not covered yet (`kit:remove-module` takes out a whole module, extras included): do not write one by hand into a
  generated module and expect those commands to find it. The first file field of a module that has none is for the hand too: the files
  service, the routes and the cleanup job are not there for `kit:make-field` to fill.
- Money has one currency per workspace.
- A module with no fields has no column picker.
- The JSON files of the words have no anchors: `kit:make-field` merges them as structured data.

## Ask your agent

Paste this to your AI coding agent after replacing the description. It makes the agent write the JSON spec and run the command, which
is the one way an agent should make a module (see "Modules" in [AGENTS.md](../../AGENTS.md)).

> Read AGENTS.md and docs/guides/build-a-module.md. I want a module for: **<describe what the module keeps, in plain words>**.
> Languages installed: **<the codes in `support.locales`, for example en, es>**.
> Write a JSON spec for `php artisan kit:make-module --from`, following `backend/packages/Support/resources/module-spec.schema.json`:
> the module name in the plural in StudlyCase; the words of every installed language (read what each language's phrase file asks
> for); one field for each thing I keep, choosing the closest type (`php artisan kit:make-module --help` lists them), with a label
> in **every** installed language and, for an enum, a label for each value in every language; mark `optional` what is not always
> known; set `title` to the string field that names a record; mark the fields I will read first as `listable`; split the fields
> into `groups` if there are more than eight. Save it as `module-spec.json` and run `php artisan kit:make-module --from=module-spec.json --no-interaction` (the flag keeps the command from stopping to ask questions nobody can answer).
> Then run `php artisan migrate`, `php artisan rbac:sync`, the module's tests, `php artisan data:verify` and
> `php artisan tenancy:verify-rls`, and tell me what you ran and what happened. Do not copy the Projects module, do not edit
> the generated files to add fields, and do not touch the `kit:fields` comments.

The JSON the agent writes looks like the complete example in [The JSON spec](#the-json-spec).

## What it makes

| What | Where |
| ---- | ----- |
| The backend package: model, actions, form requests, rules, resource, controller, routes, search source, widget, permissions, role templates, menu entry, platform flag, migration, words in every language of the app, and its Pest tests | `backend/packages/<Name>` |
| Its dataset and its two actions for [Data](../packages/data.md): `<Name>Data` (tagged `data.datasets` and `data.actions`), the scope that narrows rows by branch, the create and update operations (with their handlers) and the line each confirmation shows, with their words and the tests of their declarations | `backend/packages/<Name>/src/<Name>Data.php`, `src/Data`, `lang/<locale>/data.php`, `tests/Feature/<Name>DatasetTest.php`, `<Name>OperationsTest.php` |
| The isolation test: it seeds a record in two workspaces and fails if the list, the detail or the search of one ever gives the other's | `backend/packages/<Name>/tests/Feature/<Name>IsolationTest.php` (uses `AssertsIsolation`, see [Testing](testing.md)) |
| The frontend layer: list, new and edit pages, form, detail, table, the fields file (one line a field), service, composables, plugin for the home and the **+** menu, words in every language of the app, and its Vitest tests | `frontend/layers/<name>` |
| An end-to-end spec and its stub of the API (the stub is found by its file name: no file of the e2e harness is edited) | `frontend/tests/e2e/<name>.spec.ts`, `frontend/tests/e2e/support/modules/stub-<name>.ts` |
| With `--with`: the export, the import and the limit, each with its tests and its end-to-end spec ([below](#export-import-and-limit)) | `backend/packages/<Name>` and `frontend/layers/<name>` |
| With `--tour`: the list page's guided tour, its test and its words | `frontend/layers/<name>/app/plugins/<name>-tours.ts`, `tests/<name>Tour.test.ts`, `i18n/locales/<locale>.json` |
| What the module tells a coding agent through the kit's MCP server (`describe_module`): its fields with types, labels and values, tagged only where the MCP package is installed | `backend/packages/<Name>/src/<Name>Mcp.php` |
| A page for the docs | `docs/packages/<name>.md` |
| The package in `backend/composer.json` (`require` and the path repository's `versions`) | and `composer update mood-kit/<name>` is run for you |
| The module's two folders in the `ignore` list of `.jscpd.json` | a copy of the template repeats it on purpose; delete the two lines when the module no longer looks like it |

The migration is dated now, and never before the tables it hangs from. The module starts **off**: its platform flag
`<name>.enabled` has to be turned on in the admin before anyone sees it.

## After the command

1. `php artisan migrate`, in `backend/`: creates the table (and, the first time, `user_preferences`, which holds the column choice).
2. `php artisan rbac:sync`: gives `<name>.view` and `<name>.manage` to the roles that exist (the owner and the manager have both,
   the member can only see).
3. In the admin, on the Flags page, turn on `<name>.enabled`.
4. `pnpm install` at the root, so the new layer is linked, and restart `pnpm dev` so Nuxt sees it.
5. Open the module in the sidebar and try it.
6. When the module no longer looks like the template, remove its two lines from the `ignore` list of `.jscpd.json` (the command
   added them so `pnpm lint:dup` does not report a copy) and run `pnpm lint:dup`. It is the only exclusion the kit allows, and it
   is temporary.

## What it leaves to you

The command decides nothing that depends on what your records are. After it, you decide:

- **The dataset's columns.** It declares the template's columns. Add yours, and mark a column `sensitive` (behind a permission of
  its own) when it holds contact data or anything someone with plain `<name>.view` should not get. See
  [Add a dataset](add-a-dataset.md).
- **The actions' fields.** The create and update operations take the template's fields. Change them with the form's. Neither
  deletes, and a delete action can never be declared. See [Add an action](add-an-action.md).
- **Whether it is offered at all.** If the module should not appear in `data:verify`'s list, remove `<Name>Data` and its two tags,
  and the two declaration tests with it.
- **The routes that need no permission.** Every route the command writes takes `<name>.view` or `<name>.manage`. A route of your own
  with none, or outside every signed-in group, must be declared (see
  [Declare open and public routes](declare-open-and-public-routes.md)), or `RoutesAreClassifiedTest` fails.
- **The isolation test's record.** It seeds a record with the helper of `tests/Support/<name>-world.php`. If you add a field the record
  needs, add it there too.
- **What the isolation test covers.** The generated test proves the list, the detail and the search never give another workspace's record. A
  write to another workspace's record is covered by the update test (`Update<Name>Test`: a record of another workspace is not
  found) and by row-level security, not by this test.

`php artisan data:verify` checks the new dataset and actions on every deploy, and the CI job "Generated module" runs it after it
makes two modules.

## What to change first

The module has your fields, so the work after the command is the part that depends on your business, not the plumbing. The page the
command writes for your module (`docs/packages/<name>.md`) lists your fields and where each lives. Every file starts with a short
comment that says why it is there. Then:

- check the icon of the sidebar entry, the search group and the **+** action (`--icon`);
- decide who gets the permissions, in `src/<Name>RoleTemplates.php`;
- add what the generator does not make: rules that span fields and a status flow.

To change the fields later, write them into the spec and make the module again under a new name, or edit the files around the
anchors by hand. Do not rename or move an anchor line.

## What the command already did

A new screen of the kit only knows about a module once the module has told it. These are the four things a module has to
register, and the command registers each of them. Each has a guide for changing it, and a test in the kit (the registries refuse
a malformed entry, and the translations tests fail on a label missing in a language). Nothing fails when a module simply leaves
one out, which is why they are a list:

1. **Its search source.** The module's records show up in the global search (`Cmd+K`) as a group of their own, for whoever may
   see them: a `SearchSourceProvider` tagged `search.sources`, a finder that runs the list's own query, and the permission it
   needs. Guide: [Add a search source](add-a-search-source.md).
2. **Its Create action.** The layer pushes `{ id, order, labelKey, icon, to, permission, offWhileImpersonating? }` to the
   `kit:topbar:actions` hook, and the "+" menu offers it to whoever has the permission. Flag it `offWhileImpersonating` when the
   API refuses it for a super admin acting as the person. See [Frontend](../frontend.md) (the hooks table).
3. **Its dashboard widget.** A `DashboardWidgetProvider` tagged `dashboard.widgets` on the backend and a component for the
   `kit:dashboard:widgets` hook. Guide: [Add a dashboard widget](add-a-dashboard-widget.md).
4. **Its menu entry and its permissions.** `<name>.view` at least, the guard of its routes, a place in the role templates and
   an entry in the sidebar. Guides: [Add a permission and a menu entry](add-a-permission-and-menu-entry.md) and
   [Add a role template](add-a-role-template.md).

Besides the four, the module reaches three more places of the dashboard with no step of yours: its dataset puts it in the custom chart
("Built by you": its numbers, dates, choices, yes/no fields and relations), its dataset's link and its audit put its records in Recent
activity (for whoever may read them, as its scope says), and its Create action is one of the home's Quick actions. Its widget comes at
the kit's sizes (one to four columns, starting at two; one or two rows); to give it views or a series, edit its `DashboardWidgetProvider`
and its widget as [Add a dashboard widget](add-a-dashboard-widget.md) says. The template itself does not change between versions (its
output is compared byte for byte with v0.12.2), so a module made today and one made a year ago get the same.

Beyond the four, the module follows the rest of the standards in AGENTS.md ("Modules"): the platform flag gates its routes, its
search and its widget; the list, the search and the widget start from one query that holds the branch rule; every write route
says whether a super admin acting as the person may use it; and the status is a string with a `CHECK` and a backed enum.

If you write a module by hand instead, go through the same four and the same rules, and read the template beside them.

## No `module.json`

The kit has no manifest file for a module. What a module brings (permissions, menu, flags, search, widgets, blocks) is declared
by providers tagged with the registry they feed, each registry refuses a malformed entry, and a package and a layer are found
by Composer and by Nuxt on their own. A manifest would repeat that, and could disagree with it.

## The template and its stubs

The command does not copy `Projects` at run time, since you may have deleted it. It writes from the stubs in
`backend/packages/Support/stubs/module`: the files of Projects with its name and its words replaced by `%%tokens%%`
(`%%Plural%%`, `%%singular_kebab%%`, `%%en_plural%%`...). `Support\Modules\ModuleTokens` lists them, the texts of each language are `%%t.<key>%%` (from the phrase files in `backend/packages/Support/resources/module-phrases`), and
`Support\Modules\ModuleStubs` renders them. The comments are kept, so a module you make explains itself as Projects does (the dataset, the operations and the isolation test included, which are Projects'
files with the names taken out), and the `use` lines of each PHP file are put in
Pint's order again, since your module's classes sort differently from Projects'.

The parts of a stub that depend on the fields are wrapped in `%%slot:<name>%%` ... `%%/slot%%` markers. With no fields given the
text inside a marker is kept as Projects has it. With fields, each marker is filled from the spec, and the anchor comment is written
after it. Files that are Projects-specific beyond the field list (the widget, the tests with fixtures, the e2e spec, the docs page)
have a second stub of their own for a module with fields.

**The stubs and Projects never drift.** A Pest test (`ModuleStubsDriftTest`) renders the stubs as `Projects` and compares every
file with the real module, in both directions, so a change to one that the other did not get fails the suite. When you change
Projects (a standard changed), change the same line in its stub. The test skips itself in a repository that removed Projects.

## Adding fields later

Run `php artisan kit:make-field <Name>`: see [Add fields to a module](add-fields-to-a-module.md). It writes a migration of its own, puts each
field at the anchors, shows the diff and asks.

### Modules made before the MCP description

A module made before this version has no `<Name>Mcp.php`: the MCP server describes it anyway, from its dataset. To give it its own
description (the labels and the values of its enums), run once, in `backend/`:

```bash
php artisan kit:make-field <Name> --describe --yes --no-interaction
```

Any `kit:make-field` run that adds a field brings it too. The fields the module had stay as its dataset says them; each field added
from then on gets its line in `<Name>Mcp.php`, at its anchor.

## Taking a module out

Run `php artisan kit:remove-module <Name>`: see [Remove a module](remove-a-module.md). A module made with no fields goes the same way (the command knows it by its files). Projects and the kit's packages are removed by hand: see [Remove the Projects module](remove-the-projects-module.md).
