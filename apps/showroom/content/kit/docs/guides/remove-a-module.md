# Remove a module

`kit:remove-module` takes out a module that `kit:make-module` made, and nothing else: one made with its own fields (`--fields`, a
spec file, the guided flow) and one made with the template's fields (no `--fields`). Projects and the kit's other packages are not
removed with it: for Projects, see [Remove the Projects module](remove-the-projects-module.md).

```bash
cd backend
php artisan kit:remove-module Invoices
```

Commit what you have first. The command works in a development checkout and refuses in production.

## What it checks first

The command reads the module from the repository, so it needs no spec. It refuses when:

- The module is not there, or is not one the command knows. It knows a module in two ways. The generator writes one line in the
  module's service provider (`// kit:generated {...}`) when the module has its own fields. A module made with the template's fields
  has no such line (its files are byte for byte what v0.12.2 wrote), so the command knows it by its files: it renders in memory what
  the template writes for that name and compares it with the package. A module of the kit, and one you wrote by hand, have neither,
  and are always refused, even with `--force`: remove them by hand, as [By hand](#by-hand) says.
- The module was made with the template's fields and some of its files are not as the generator wrote them (you edited them, added
  files or deleted some). The message lists each file with `(edited)`, `(missing)` or `(not a file of the template)`. `--force`
  removes it anyway: the edits go with it, and the trash folder keeps a copy. With a terminal, the command still asks you to type the
  module's name then. A package where most files differ is not the template's any more, and is refused.
- Another module points at it: a `belongsTo` or a `belongsToMany` that a module's dataset declares, a foreign key to one of its
  tables, a `mood-kit/<name>` require, an import of its classes, a layer that depends on its layer, or code in another layer that
  imports from its layer or calls `/api/v1/<name>`. The message names each module and the file or the declaration. Remove the module
  that points first, then this one. `--force` does not skip this.
- Its files folder in the bucket is one that another package declares as its own (`const string AREA = '...'`, as `logo` or
  `client-imports`): deleting its files would delete that package's. The generator refuses such a name too, and a name that is already a
  plan quota of the kit (`members`, `clients`...).

## What it shows and asks

It prints everything that goes, in groups: the package and the layer, the lines in `backend/composer.json` and `.jscpd.json`, the
tests and the docs page, the permissions and the platform flag, its panels in the details of other modules (they leave with its layer),
and its data. If git says some of that has changes that are not committed, it warns (it does not refuse): commit them first if you may
want them. Then it asks you to type the module's name. Anything else changes nothing.

With no terminal (`--no-interaction`, an agent, a script) it asks for `--force`, which skips the question and still prints the list:

```bash
php artisan kit:remove-module Invoices --no-interaction --force
```

`--force` also removes a template module whose files were edited, as above. `--no-install` skips `composer update` and prints the command to run instead; the app does not boot until you run it.

## What it does

1. Writes the drop migration, `backend/database/migrations/<date>_drop_<table>_table.php`. It is **not run**.
2. Takes the module out of `backend/composer.json` (`require` and `versions`) and out of `.jscpd.json`.
3. Moves the package, the layer, the two e2e files and the docs page to `backend/storage/app/removed-modules/<Name>-<time>/`, with
   the paths they had. That folder is ignored by git and the command never deletes it.
4. Runs `composer update mood-kit/<name>`, which drops it from `composer.lock`.

If a step fails it undoes the ones before it, last first, and says what it could not undo. If composer had started, run
`composer install` in `backend/`.

## The migration it writes

Read it before you run it: it deletes the module's data for good, in every workspace. It drops, in this order, the tables that hang
from another first (child tables of files, links to other modules, the runs of its export and its import, which are
`<table>_exports`, `<table>_imports` and `<table>_import_errors`) and the module's own table last. Then it deletes what the module put
in shared tables: its permissions (and their rows in every role, with the export and import ones, and their names in what each system
role remembers it was offered, `roles.template_permissions`, so a module you make again under the same name reaches the roles as
the first time), its platform flag and the exceptions
of that flag in any workspace, the plan quotas the module declares (only those: a module with no `limit` extra deletes no quota, and the
match is exact, never a wildcard), the column choices people saved, and its rows in `migrations`.

When the module stores files, or has an export or an import, the migration also queues `DeleteModuleFiles` for each exact folder:
`private/*/<name>` (its file fields), `tenants/*/<name>-exports` and `tenants/*/<name>-imports` (the sealed files of its export and its
import), each only when the module has that feature. They empty those folders in the bucket for every workspace. It needs a queue
worker (`php artisan queue:work`). The audit trail is kept. `down()` throws: a drop cannot be undone, restore a backup.

The migration acts only where the module's own table exists. On a fresh database (`migrate:fresh`, the tests, the demo's daily reset)
there is nothing to drop, so it only clears the module's rows in `migrations` and does nothing else: a module you made again under
the same name keeps its files and rows. You can remove a module again under a name you removed before once the earlier drop has run
(it is in the `migrations` table); while it has not run, the command refuses and names it.

## After it

```bash
php artisan migrate        # the drop, once you have read it
php artisan rbac:sync
pnpm install               # in the repository root: the lock forgets the layer
pnpm dev                   # restart it
```

## Getting it back

Before you run the migration, undo the removal: delete the migration, move the folders back from `removed-modules/`, restore
`backend/composer.json` and `.jscpd.json` with git, run `composer update mood-kit/<name>` and `pnpm install`. After the migration
has run, only a database backup brings the data back.

## By hand

For a package of the kit, a module you wrote or one the command does not recognise, do what the command would, in this order, and keep
a copy of what you delete: take its package out of `backend/composer.json` (`require` and `versions`) and run `composer update
mood-kit/<name>`; delete `backend/packages/<Name>/` and `frontend/layers/<name>/` and the module's lines in `.jscpd.json` and in any
config that names them; delete its end-to-end spec and its docs page; write a migration that drops its tables (children first), deletes
its permissions (`permissions.module`) and their exact names from `roles.template_permissions` (the table forces row-level
security: lift the force for that one update and put it back), its platform flag and its plan quotas by exact name, and its column choices in `user_preferences`
(`table.<name>.columns`); and delete its files from the bucket by their exact folders. The steps of
[Remove the Projects module](remove-the-projects-module.md) are the same, written for Projects.
