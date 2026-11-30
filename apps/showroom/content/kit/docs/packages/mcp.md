# Mcp

A local MCP server for your coding agent. `php artisan kit:mcp` speaks the Model Context Protocol on stdin and stdout and answers
questions about the kit (its docs, its rules and what each package declares), builds with its generators and checks the result. Connect an agent with `php artisan kit:mcp:install`
([Connect your coding agent](../guides/connect-your-coding-agent.md)).

The package is for development. `mood-kit/mcp` and `laravel/mcp` are in the root `require-dev`, so a production image
(`composer install --no-dev`) has neither, and the kit's tests prove that install still boots. If the package is there anyway,
its provider registers nothing in production and `kit:mcp` refuses to start. The server reads no `.env` and no database of its own,
never writes git and runs nothing but its own tools: the generators, the checks and the commands a package declares, below. Everything
it runs is a subprocess of the kit's own commands, one at a time, in the kit's folder.

`laravel/mcp`'s own service provider is kept out of package discovery (`extra.laravel.dont-discover` in `backend/composer.json`): it
pushes two global HTTP middleware and registers `mcp:*` commands the kit does not want. `kit:mcp` builds the stdio transport and
the server itself.

## Commands

| Command | What it does |
| ------- | ------------ |
| `kit:mcp` | Starts the server on stdio. Refuses `APP_ENV=production` and stops, naming the package, on a contributor that cannot work. A package manifest it cannot read is left out with a warning on stderr and listed under `list_packages.errors` |
| `kit:mcp:install [--agent=...]` | Writes `.mcp.json`, `.cursor/mcp.json` and `.vscode/mcp.json` (merged, atomic) and prints the lines for Codex and Windsurf |

## Tools

### Know

| Tool | Input | Answer |
| ---- | ----- | ------ |
| `search_docs` | `query`, `limit?` (8, at most 25) | Ranked sections: page, line, heading path, `kit://docs/<path>` and an excerpt |
| `rules_for` | `area`, `section?` | The sections of the area (heading, lines, size, first sentence) and the text of those that fit in 8 KB. With `section` (a heading from that list), that one section whole, cut at 16 KB with the lines to read for the rest. Call it twice |
| `list_packages` | none | Every package with its kind and how many of each declaration it has |
| `describe_package` | `name` | What the package declares, and what its contributor adds |
| `describe_module` | `name` | A module's fields, relations, flag, permissions and routes |

What depends on the modules or the migration paths (`list_packages`, `describe_package`, `describe_module` and the pending migrations
of `migrate`) is read by a fresh child, `kit:mcp:fresh` (hidden, for the server only, never in production, read-only), not from what the
server booted with: a module made or removed in the same session is seen at once. Only what a module's own contributor adds (its tools
and docs) and the docs index need a restart.

Every answer is held to 24 KB of valid JSON (`kit_mcp.answer_cap`), and one that fits is not touched. One over it is made smaller in this
order: the longest texts are cut once each (only when the cut saves bytes, marked `[cut: N more bytes]`); the longest lists keep their first
items and their map says `truncated: true` and `<list>Omitted: N`; a `diff` loses whole files, never half of one, named in `diffLeftOut`;
and as a last resort the keys that still do not fit are named in `droppedKeys`.

### Do

| Tool | Input | Answer |
| ---- | ----- | ------ |
| `make_module` | `spec` (a JSON object, schema `kit://docs/backend/packages/Support/resources/module-spec.schema.json`) or the options of `kit:make-module`. `icon` is one of the sidebar's, listed in the schema | `{ok, exitCode, created, changed, nextSteps, manual, messages}`; at most 30 paths in `created` and in `changed`, a longer list summed up by folder (`backend/packages/Invoices/src/Actions/ (16 files)`), and `next` after a refusal (an icon it refuses comes with `closestIcons`) |
| `make_block` | `name`, `package` | the same |
| `add_locale` | `code`, `name` | the same |
| `make_field` | `module`, `spec` (`{fields, groups}`) or the options of `kit:make-field`, then `plan` or `apply` | a plan, then the same answer. The plan lists every file with `added` and `removed` lines and carries the diffs only up to 6 KB (`kit_mcp.plan_diff_bytes`), a file's diff whole or left out; the whole diff is in `diffFile` (under `backend/storage/app/mcp/plans/`) when something was left out |
| `remove_module` | `name`, then `plan` or `apply` | a plan with what goes, then `{ok, output, next}` |
| `migrate` | `plan` or `apply` | a plan with the pending migrations and their SQL, then `{ok, output}` |

A generator's input is read from its artisan command's own definition (arguments and options in camelCase, with the command's
descriptions), so a new option of the command is in the tool at once. Never offered, because AGENTS.md says an agent never does them:
`--guided`, `--allow-untranslated-phrases`, `--no-install` and, for the module and field generators, `--from` (the spec replaces it)
and `--yes`. `created` and `changed` come from `git status` before and after the run, never from the command's text. `messages` is the
command's own refusal, with the path of the mistake (`fields[2].values[0].label.fr`).

#### Plan, then apply

`remove_module`, `migrate` and `make_field` are two calls. `{"plan": true}` changes nothing and answers what would be touched and a
`planKey`; `{"apply": "<planKey>"}` does exactly that, once. A plan keeps a fingerprint: the files it touches with their hashes, `git
status` and the pending migrations. Keys live in the server's memory for ten minutes (`kit_mcp.plan_ttl`), so a key is good in the
process that made it and is forgotten by an apply, whatever its outcome. A plan takes its dry run and its fingerprint under one lock, and an apply checks and runs under one. The refusals,
word for word:

- "This plan key is unknown, used or older than 10 minutes. Nothing was done. Plan again with {"plan": true}."
- "This plan key is for <tool>(<arguments>). Nothing was done. Plan again with {"plan": true}."
- "Something changed since the plan (<parts>). Nothing was done. Plan again with {"plan": true}." The parts are the files it touches,
  git status and the pending migrations.

`remove_module` runs `kit:remove-module --force` and writes a migration that drops the data; it **does not run it**. `migrate` runs
`php artisan migrate` and nothing else (never `migrate:fresh`, `--force`, `--seed` or a path), and only when `APP_ENV` is `local` and
the default connection, as Laravel resolves it, is on this machine. That is checked on the host, on the hosts of a read and write
split, and on `DB_URL`: each must be `localhost`, a loopback address (`127.0.0.0/8`, `::1`), a unix socket, empty (a file database) or
a service of `docker-compose.yml`; a URL that cannot be read is refused. The child that migrates (`kit:mcp:migrate`, hidden, for the
tool only) gets exactly the `APP_ENV` and the connection's URL, host, port, database and socket the check approved, and stops without
migrating if its own config resolves anything else (another `.env`, a cached config). A migration whose name has `drop_` is flagged
as one that drops data. `make_field` plans with the command's own diff (it runs without `--yes`, which writes
nothing); `upgrade` and `force` are for when the person said so, and a plan that has to rewrite a template module needs `upgrade:
true` on the apply.

### Verify

| Tool | Input | Answer |
| ---- | ----- | ------ |
| `run_checks` | `kinds` (a list of the kinds below), `module?` (pint and lint look at that module's folders only) | `{ok, reports: [{tool, ok, exitCode, failed, failures, truncated, seconds, command}]}` |
| `run_tests` | `suite` (`pest` or `vitest`), `filter?` (a path, or the words of a test's name) | one report, with `ran` (the tests that ran) |

A failure is `{tool, file, line, message, rule}`, `file` from the kit's root, at most 50 per tool with `failed` (how many there are) beside them, never the
log. A test run where no test ran is not ok and says "No test matched the filter <x>." When a tool's output cannot be read (cut JSON, a crash before the tool ran) the report says so in one failure with the command to
run by hand, and at most ten lines that look like an error.

| Kind | What it runs | Read from |
| ---- | ------------ | --------- |
| `i18n`, `data`, `rls`, `platform` | `i18n:check`, `data:verify`, `tenancy:verify-rls`, `platform:verify` | the command's lines |
| `architecture` | Pest's `Architecture` suite | JUnit XML |
| `phpstan` | `phpstan analyse` | its JSON |
| `pint` | `pint --test --parallel`, with its cache in `backend/storage/app/mcp/cache` | its JSON |
| `rector` | `rector process --dry-run` | its JSON |
| `deptrac` | `deptrac analyse`, then `debug:unassigned` | its JSON report and the unassigned classes |
| `lint` | `nuxt prepare`, then ESLint | its JSON |
| `typecheck` | `nuxt typecheck` | `file(line,col): error TSnnnn` lines |
| `jscpd` | `jscpd` | its JSON report |
| `knip` | `knip` | its JSON |

Typical times on a warm machine (the tool's description says them too): `i18n`, `data`, `rls`, `platform` under 1 s; `pint` 1 s (11 s the
first time, where it was 57 s one process at a time); `deptrac` 3 s; `rector` 4 s; `phpstan` 6 s; `jscpd` 1 s; `knip` 3 s; `lint` 12 s;
`typecheck` 20 s; `architecture` 30 s. A call answers when its last kind ends.

Timeouts: checks 600 s, tests 1200 s, generators 120 s, and 300 s where Composer runs (`make_module` and the apply of
`remove_module`). One run at a time in a kit, behind a lock on `backend/storage/app/mcp/run.lock`: a second one waits up to 30 s and
then says "Another check or generator is running in this kit; try again when it ends." A run that passes its timeout is stopped with everything it started (pnpm's vitest or nuxt included). Output is cut at 2 MiB before it is read.

#### Search

Search is a keyword index in memory, built when the server starts (restart it to see a docs change). A section scores, for each
query word, 3 in the page title, 2 in its own heading, 1 in its heading path, plus the logarithm of how often the word appears in
the text (a plural counts as its singular, and a few words as what the docs say instead: make and build, language and locale). A page
whose title has every word, a section whose heading has every word, the opening section of a page and a guide score more. There are no
embeddings and no network.

## Resources and prompts

Every indexed page is a resource, `kit://docs/<path from the repo root>` (for example `kit://docs/docs/guides/build-a-module.md`
and `kit://docs/AGENTS.md`), as `text/markdown`, and the JSON schema of a module spec is one too, as `application/schema+json`.

Four prompts walk a whole task, each naming the tools in order and the rules that apply: `build-a-module` (`description`),
`add-a-field` (`module`, `fields`), `add-a-public-page-block` (`name`, `package`) and `fix-the-checks`. A test fails if a prompt names
a tool the server does not have.

## What describe_package reads

Always the source of each registry, never the database.

| Kind | Source |
| ---- | ------ |
| routes | the router, classified with the `routes.declarations` tag (tenant, open, public or platform) |
| permissions | tag `rbac.permissions` |
| menu entries | tag `rbac.menu` |
| platform flags | tag `platform.flags` |
| datasets, actions, platform actions | tags `data.datasets`, `data.actions`, `data.platform_actions` |
| settings groups | tag `settings.groups` |
| notification event types | tag `notifications.event_types` |
| public page blocks | tag `public-page.blocks` |
| tours | the `defineTour` calls of `frontend/layers/*/app/plugins` |

A provider that throws is reported in `errors` and the rest is still read.

## Contribute

A package adds tools, prompts and docs through the published contract `MoodKit\Mcp\Contracts\McpContributor`:

```php
interface McpContributor
{
    public const string TAG = 'mcp.contributors';

    public function package(): string;     // its folder under backend/packages
    public function tools(): array;        // classes that extend Laravel\Mcp\Server\Tool
    public function prompts(): array;      // classes that extend Laravel\Mcp\Server\Prompt
    public function docs(): array;         // folders or .md files from the repo root
    public function describe(): ?array;    // extra JSON-ready facts for describe_package
}
```

Tool names are unique across the server, so a package prefixes its own (`invoices_reconcile`). The package is in `require-dev`, so a
package that production installs tags its contributor only where it exists:

```php
// In a package of yours that production installs: tag only where the MCP package is there (development).
if (interface_exists(McpContributor::class)) {
    $this->app->tag([InvoicesMcp::class], McpContributor::TAG);
}
```

Code that must also work in a kit without this package (an add-on) says the same as data, in its `composer.json`. An older kit
ignores it:

```json
"extra": {
    "mood-kit": {
        "mcp": {
            "docs": ["add-ons/acme/docs"],
            "commands": [
                {"name": "acme_sync", "description": "Sync the Acme catalog (dry run).", "command": "acme:sync",
                 "arguments": [{"name": "dryRun", "type": "boolean", "as": "--dry-run"}], "timeout": 120}
            ]
        }
    }
}
```

`docs` takes folders and files from the kit's root, and the index keeps only markdown files (`*.md`) inside the kit whose path has
no dot segment: `.env`, anything under `.git` or `.claude` and a link that leaves the kit are never indexed.

The rules of a command: `name` is snake_case (3 to 48 characters), `command` is the name of an artisan command with no arguments in
it, each argument has a `type` of `string`, `integer` or `boolean` and goes `as` an `argument` or an option (`--dry-run`), `timeout`
is 1 to 600 seconds (120 by default), and `costs` says what a run costs.

A package offers its own commands only. `command` must start with the package's prefix: `extra.mood-kit.mcp.prefix` (`"ai"`, no
colon) or, when it says none, its folder in lower case (`Ai` gives `ai:`). On top of that the kit keeps a hard denylist no prefix
can unlock: `db`, `db:*`, `migrate*`, `model:prune`, `kit:mcp*`, `serve`, `queue:*`, `optimize*`, `tinker`, `schedule:*`, `down`, `up`,
`key:*`, `env*`, `kit:add-on*`, `kit:activate*`, `cache:clear`, `demo:reset` and `platform:grant*`/`platform:revoke*`.

Each declared command becomes a tool, named and described as declared, with its arguments checked (type, enum, required) and passed as
words to `php artisan <command> --no-interaction --no-ansi` with its `timeout`; the answer is the exit code and the output cut at 20 KB.
When `costs` is set the tool asks for a required `acknowledgeCost: true` and its description ends "It costs <costs>: ask the person
first." A command artisan does not have, or a tool name that is taken, is left out and listed under `errors`, as below. A manifest that does not pass
(a mistake, or a field a newer add-on says that this kit does not know) never stops the server: that package's contribution is left
out, a warning goes to stderr and `list_packages` (and `describe_package` of that package) lists it under `errors`.

### A module's own description

A module `kit:make-module` writes carries its own contributor, `<Plural>Mcp.php` (Projects has `ProjectsMcp.php`): its `describe()`
answers `fields`, one line each with `name`, `type`, `optional`, `label` in every language, `values` of an enum and `target` of a
relation. `describe_module` lays it over what the module's dataset says, so a described field has its labels and values, one that is
not (a field of a module made before, or added by hand) stays as the dataset says, and `source` is `declared`. Its provider tags it
only behind `interface_exists(McpContributor::class)`, as above, so a production install never loads it. `kit:make-field` adds a line
at the anchor `kit:fields:mcp.fields` for each new field; a module made before gets the file and the guarded tag with
`php artisan kit:make-field <Module> --describe --yes --no-interaction` (with `--upgrade` for a module made with the template's
fields, which it makes again), or with its next field. Its `docs()` is the module's page
in `docs/packages`, and its `tools()` and `prompts()` are empty lists for you to fill.

### A package that is broken

A contributor that cannot be built, does not implement `McpContributor`, throws, or answers something the server cannot take (a tool
that does not extend `Laravel\Mcp\Server\Tool`, a tool or prompt name an earlier contributor has, docs that are not a list of paths) is
left out whole: a warning goes to stderr, `list_packages` lists it under `errors`, and the server starts without it.

One failure cannot be skipped: a class PHP cannot compile, such as a contributor with a method whose signature the contract does not
allow, or one that lacks a method. That is a fatal error nothing can catch, so the server stops. It never writes it to stdout, which is the
protocol's: `kit:mcp` sends PHP's errors and the rendered exception to stderr, where your agent's log shows them, and exits with an error.
The contract is frozen (a test fails if a method is added or changed), so a package that implements it today keeps compiling.

## Configuration

`config/kit_mcp.php` holds the search limits (`search.default_limit` 8, `search.max_limit` 25, `search.excerpt` 600 characters) and the
runner's: `output_cap` (2 MiB), `lock_wait` (30 s), `timeouts` (`checks`, `tests`, `generators`, `composer`) and `plan_ttl` (600 s).
None of them is an environment variable: the server runs where you develop only.

## Recording the parsers' fixtures

Each parser is tested with what its tool really prints, failing and passing, in `backend/packages/Mcp/tests/Fixtures/outputs/`.
`tests/Fixtures/record.sh` makes them: it takes a disposable copy of the kit (a detached worktree of `HEAD`), runs every tool clean,
breaks the copy on purpose (one mistake per tool, listed in the script), runs them again and writes the outputs with the copy's path
replaced by `/KIT`. Run it again when a tool's version changes (the versions are in `outputs/versions.txt`):

```bash
KIT_RECORD_DB=mood_kit_rec bash backend/packages/Mcp/tests/Fixtures/record.sh
```

It needs the Postgres container and two scratch databases owned by the schema owner, `KIT_RECORD_DB` and `KIT_RECORD_DB_test`, so it
never touches your development database. The end-to-end test (`tests/Feature/EndToEndTest.php`, run with `KIT_MCP_E2E=1`, which CI's
"Generated module" job sets) starts `kit:mcp` in a disposable copy and has an agent's whole loop run over stdio: make a module, check
it, test it, plan and apply its removal.
