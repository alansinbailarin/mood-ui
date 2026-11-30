# Connect your coding agent

The kit ships a small MCP server, `kit:mcp`, for the coding agent you work with (Claude Code, Cursor, VS Code Copilot, Codex,
Windsurf). Once connected, the agent can ask the kit instead of reading thousands of lines: which rules apply to the change it is
about to make, where the docs explain something, what a package declares, what a module you generated looks like. It gets five tools
(`search_docs`, `rules_for`, `list_packages`, `describe_package`, `describe_module`) and every doc page as a resource.

It runs on your machine only. It reads no `.env` and no database, runs no command and writes nothing: its answers come from
`AGENTS.md`, `docs/` and the registries the packages declare. It is a development tool, so a production install does not have it
(`mood-kit/mcp` and `laravel/mcp` are in `require-dev`), and it refuses to start when `APP_ENV=production`.

## Connect it

From `backend/`:

```bash
php artisan kit:mcp:install
```

`scripts/setup.sh` offers the same at its end (`--no-agent` skips the offer). The command writes one file per agent, merging with
what is already there: other servers and other keys stay, and a file that is not valid JSON is named and left alone.

| Agent | File | After you connect |
| ----- | ---- | ----------------- |
| Claude Code | `.mcp.json` in the repo root | Restart Claude Code and approve the project server |
| Cursor | `.cursor/mcp.json` | Turn `mood-kit` on in Cursor's MCP settings |
| VS Code (Copilot) | `.vscode/mcp.json` | Run "MCP: List Servers" and start `mood-kit` |
| Codex | printed, for `~/.codex/config.toml` | Paste it, then restart Codex |
| Windsurf | printed, for `~/.codeium/windsurf/mcp_config.json` | Paste it, then refresh the MCP servers |

Pick agents with `--agent`, one or several: `php artisan kit:mcp:install --agent=claude --agent=cursor`.

## Codex and Windsurf

These two read one configuration per user, not one per project, so the command prints the lines to paste instead of writing a
file in your home folder. They hold the absolute path of this checkout:

```toml
[mcp_servers.mood-kit]
command = "php"
args = ["/path/to/my-app/backend/artisan", "kit:mcp"]
```

For Windsurf, add the `mood-kit` entry the command prints under `mcpServers` in `~/.codeium/windsurf/mcp_config.json`.

## Try it

Ask the agent:

- "Which rules apply to a migration in this kit?"
- "Search the kit docs for how to add a dataset."
- "Describe the Projects module."
- "Make an appointments module with a date, a client and notes."
- "Run the checks on what you changed."

## What it can do

- `search_docs(query, limit?)`: ranked excerpts of the docs, with their page, heading and line.
- `rules_for(area)`: the sections of `AGENTS.md` for `backend-package`, `frontend-layer`, `ui`, `tests`, `migrations`, `i18n`,
  `security` or `commits`.
- `list_packages()`: every backend package, with its kind (kit, module or add-on) and what it declares.
- `describe_package(name)`: the routes, permissions, menu entries, flags, datasets, actions, settings groups, tours, event types
  and public page blocks of one package.
- `describe_module(name)`: the fields (with their labels and enum values), relations, flag, permissions and routes of a module made
  with `kit:make-module`. A module made before the MCP server can describe itself too: `php artisan kit:make-field <Module> --describe
  --yes --no-interaction`, once (add `--upgrade` for a module made with the template's fields, as v0.12 made them: the command then
  makes the module again, and shows you the diff first). To keep a module's own description out for good, keep `<Plural>Mcp.php`
  and its tag in the provider, which is what the command looks for, and make the class say nothing (`describe()` answers `null`): `describe_module` then answers from the module's dataset
  alone, and nothing is rewritten. Deleting the file or the tag does not opt out: the next `kit:make-field` writes them again.
- `make_module`, `make_field`, `make_block` and `add_locale`: the generators, with their options as a JSON schema. A module comes
  from a JSON spec; every label in every language.
- `remove_module`, `migrate` and `make_field` in two calls: `{"plan": true}` shows what would change and answers a key,
  `{"apply": "<key>"}` does it. The agent should show you the plan first. `migrate` only touches the database on your machine.
- `run_checks(kinds)` and `run_tests(suite, filter?)`: the kit's checks and tests, answered as the failures (file, line, message,
  rule), not the log.
- Prompts: `build-a-module`, `add-a-field`, `add-a-public-page-block` and `fix-the-checks` walk a whole task, step by step.
- Resources: every doc page, as `kit://docs/<path>`.

A package can add its own tools and docs. The AI add-on, for one, adds its docs and `ai_smoke`, which checks a provider with the key in
your `.env` (it costs a few cents, so your agent asks you first). See [mcp](../packages/mcp.md#contribute).

The server never reads your `.env`, never writes git and never runs anything but these tools.

## When it does not start

Run it yourself and read what it says on stderr:

```bash
cd backend && php artisan kit:mcp
```

- `APP_ENV=production` refuses on purpose. Use a local `.env`.
- A package whose contribution cannot work is named, with the place: fix it there.
- The agent starts `php` with its own `PATH`. If it finds another PHP than the 8.4 the kit uses, put the absolute path of the right
  one in `command`.

## Commit the files

`.mcp.json`, `.cursor/mcp.json` and `.vscode/mcp.json` hold no secret and no machine path, so you can commit them: everyone who
clones the project gets the server. The lines printed for Codex and Windsurf hold your path, so they stay yours.
