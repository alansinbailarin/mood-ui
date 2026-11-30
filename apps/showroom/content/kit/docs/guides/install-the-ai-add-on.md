# Install the AI add-on

Mood Kit AI is a paid add-on: a business assistant that answers from each workspace's own data. You buy it on Polar, and
`php artisan kit:add-on ai` installs it into your copy of the kit, updates it later and removes it again. This guide is the same
for any add-on the kit lists: the command is generic, and its name is the only thing that changes.

The command writes code, so it works in a development checkout and refuses to run in production. You install it where you develop,
commit the result, and deploy as you always do.

## What you need

- The kit at the release that has what the add-on uses. The command checks this by looking for those things in your kit, and says
  which release has them if one is missing (see [Update to a new version](../getting-started.md#update-to-a-new-version)).
- The **license key of the add-on**. It is not the license key of the kit: Polar issues one per product, and the key of the kit does
  not work here. Copy it from the confirmation page of your Mood Kit AI purchase or from your Polar customer portal.
- A GitHub account with read access to the add-on's repository. Buying the add-on gives it through Polar the same way the kit did:
  press **Connect GitHub account** on the purchase, then accept the invitation to the repository. The steps are the ones in
  [Buy the kit and get access](buy-and-get-access.md), with the add-on's repository in place of the kit's. The command downloads
  with the git credentials your machine already has, the same ones that cloned the kit, so `gh auth status` must show that account.
- A clean working tree: commit what you have first, so the add-on arrives as one commit of its own.
- `git`, `composer`, `pnpm` and the PHP extension `sodium` (it checks the signature of the download).

## Install

```bash
cd backend
php artisan kit:add-on ai
```

The command asks for the key. What you type is hidden. For a script, give it on one line of standard input, or in the environment
variable `KIT_ADDON_KEY_INPUT`:

```bash
read -rs KIT_ADDON_KEY_INPUT
export KIT_ADDON_KEY_INPUT
[ -n "$KIT_ADDON_KEY_INPUT" ] && echo set || echo empty
php artisan kit:add-on ai
unset KIT_ADDON_KEY_INPUT
```

Run the lines one at a time. Run `read -rs` first. The terminal then waits, and what you paste next is the key: paste the key only once it is waiting, then press Enter. Nothing shows while you type. The third line prints `set` or `empty` without
showing the key: if it says `empty`, run `read -rs KIT_ADDON_KEY_INPUT` again and paste the key alone (an extra line break in the paste ends
the read too soon). `read -rs` keeps the typing hidden and the key out of your shell history. The command reads the variable once and removes
it from its own environment, and unsets it for everything it starts, but it stays in your shell until you `unset` it, so do that
straight after. Do not export the key under another name: only `KIT_ADDON_KEY_INPUT` is hidden from the programs the command runs.
If your terminal cannot hide typing, the command says so instead of showing the key. `--stdin` with a key typed on a terminal shows
it on screen, and the command warns when it sees that.

Never pass the key as an argument: an argument stays in your shell history and in the list of running processes. The command does not
accept one. It never stores the key, never writes it to `.env` and never prints it, and the commands it runs (git, composer, pnpm,
artisan) do not inherit it.

Run `php artisan kit:add-on` with no name to list the add-ons and what is installed. That needs no key and no network.

What the command does, in order:

1. Checks your license key with Polar. This consumes nothing: it is a check, not an activation.
2. Finds the newest release of the add-on (a tag such as `v1.0.0`) and downloads it with your git access.
3. Verifies the download before it touches your project. The release carries a manifest with a SHA-256 for every file and an ed25519
   signature; the public key is in the kit. A change to any file, a file the manifest does not list, a link to somewhere else
   and a path outside the add-on's three folders each stop the command.
4. Checks that your kit has what the add-on needs.
5. Moves the three folders in, keeping a copy of anything it replaces: `backend/packages/Ai`, `frontend/layers/ai` and `add-ons/ai/`
   (the add-on's own docs, its `AGENTS.md`, its changelog and the signed manifest).
6. Adds the package to `backend/composer.json` and runs `composer update mood-kit/ai`, then `pnpm install`. If either fails, it puts
   everything back as it was, including the two lockfiles, and then rebuilds `backend/vendor` and `node_modules` from those lockfiles
   (`composer install`, `pnpm install --frozen-lockfile`) so no link to a folder that is gone stays behind. If one of those two
   cannot run, it prints the exact command to run yourself.
7. Runs `php artisan migrate`, `rbac:sync`, `plans:sync` and `notifications:sync` (skip them with `--no-migrate`).

Then restart the Nuxt dev server: a new layer is only found when it starts. The add-on's own docs are in `add-ons/ai/docs/`, and it
is off until you turn it on and give it a key, as `add-ons/ai/docs/operating.md` says.

To try it without writing anything, add `--no-install`: it checks the key, downloads, verifies, and stops.

## If it stops

| What it says | Cause and fix |
| ------------ | ------------- |
| Mood Kit AI is not on sale yet | This release of the kit does not carry the product's details. The add-on is available from v0.13.0: update the kit to that release or a later one. |
| Polar does not know that key | You used the key of the kit, or mistyped it. Copy the one from your Mood Kit AI purchase. |
| That is not a key of Mood Kit AI | The key belongs to another product of the same shop. Same fix. |
| That license key has expired, or is revoked | Contact support if you think that is a mistake. |
| Could not reach Polar | No connection. Nothing changed: run the command again. |
| Could not read the add-on repository | Your GitHub account has no access yet, or git uses another account. Accept the invitation, then check `gh auth status` and `gh auth setup-git`. |
| The signature of this release does not match | The download is not what was published. Nothing was installed. Do not use it: contact support. |
| The download does not match its manifest | A file differs from what was signed. Same fix: nothing was installed, contact support. |
| Your kit does not have ... | The add-on needs a newer kit. The message names what is missing and the release that has it: update the kit first. |
| This project already has a folder of the add-on that this command did not install | A development copy or a manual install is in the way. Move it away and run the command again. |
| ... is a symlink | One of the three folders is a link. The command will not follow a link out of the project: replace it with a plain folder. |
| composer could not install the add-on | The last lines of composer's output are printed. If another package of yours blocks it, run again with `--update-deps`, which lets composer move the add-on's own dependencies too. |
| The add-on could not be put back completely | Something in the way back failed (a folder you cannot delete, a program holding a file). The message names your backup, which has every file, and each step that is left. Fix the cause and put the folders back by hand from the backup. |
| has no version X. Versions below Y are not installed any more | Each add-on has a minimum version in the kit (the first release, `1.0.0`, to start with). A release signed long ago stays validly signed forever, so when a release fixes something an older one must not bring back, a new release of the kit raises the minimum. Install a newer version. |
| KIT_POLAR_API_URL must be an https address | The license key travels to that address, so only `https://` works, except `http://127.0.0.1` or `http://localhost` under the kit's own tests or with `KIT_ADDON_TEST_MODE=true`. |
| KIT_ADDON_AI_... is set and ignored | The three `KIT_ADDON_AI_*` variables (repository, benefit id, public key) exist for the kit's own end to end test. They are honoured only under the test runner or with `KIT_ADDON_TEST_MODE=true`, the public key only with a `file://` repository, and every honoured one prints a warning. Unset them to install a real release. |
| An earlier run stopped half way | A run was killed or interrupted twice, so its journal is still in `backend/storage/app/add-on-journal/`. Nothing else runs until you run `php artisan kit:add-on ai --restore`, which puts the folders back from the backup the earlier run made. |
| Another kit:add-on is running | One run at a time per project (a lock in `backend/storage/app/`). Wait for the other one to end. |
| php artisan migrate failed | The files are in place; the database is not up to date. Fix the cause and run that command again. |

## If a run is interrupted

Ctrl-C, or a termination signal, during an install or a removal puts everything back as if the command had failed. If the process
dies before it can (a closed terminal, a power cut, a second Ctrl-C while it is putting things back), the command leaves a journal of
what it had done. The next run refuses to do anything else and tells you to run:

```bash
php artisan kit:add-on ai --restore
```

That undoes the half-done swap from the backup the interrupted run made, including `composer.json` and the two lockfiles, and
rebuilds `vendor` and `node_modules` if composer had started. If it cannot finish, it names the backup and what is left to put back
by hand. Only one run happens at a time in a project.

## Commit it

Commit the three folders and the three files the install changed: `backend/composer.json`, `backend/composer.lock` and
`pnpm-lock.yaml`. Your deploys need all of them, because the add-on is part of your code from now on. Nothing in a build or in CI
needs the add-on repository or the license key afterwards: its files are in your repository.

## Update the add-on

Run the same command:

```bash
php artisan kit:add-on ai
```

It installs the newest release, or the one you name with `--install-version=1.2.0`. It refuses a version older than the one
installed, because the database changes of a newer version cannot be undone, and refuses the same version unless you add `--force`.

The update replaces the three folders, so it refuses when you changed a file of the add-on or added one inside its folders, and lists
each file. Move your changes out, or use `--force`. The old folders are kept in the backup either way. A `node_modules` folder, a `.DS_Store` file
and anything your `.gitignore` covers are not changes and do not stop an update.

## Update the kit with the add-on installed

A `git merge` of a new kit release touches none of the add-on's folders. Only `backend/composer.json`, `backend/composer.lock` and
`pnpm-lock.yaml` can conflict. If a lockfile conflicts, take yours, then run `composer update mood-kit/ai` in `backend/` and
`pnpm install` in the root. If `backend/composer.json` conflicts, keep both sides: the add-on's two lines are one entry under `require`
and one under the `versions` of the `packages/*` repository.

## Remove it

```bash
php artisan kit:add-on ai --remove
```

It asks you to confirm (`--force` skips the question). It refuses while a package or a layer of yours requires the add-on, and
names it. Otherwise it moves the three folders to the backup, takes the two entries out of `backend/composer.json`, and runs composer
and pnpm. Your kit is as it was before you installed the add-on, and `backend/composer.json` is the same file again, byte for byte,
whatever its formatting: the command edits the text in place and never rewrites the file. (A `packages/*` repository with no
`options.versions` gets no version pin, only the `require` entry.)

**The data stays in your database**: the conversations, the memory, the settings, the permissions and the plan quota. Installing the
add-on again brings it all back. To delete it for good, add `--purge`:

```bash
php artisan kit:add-on ai --remove --purge
```

That also writes a migration, `backend/database/migrations/<date>_drop_ai_data.php`, from the stub the add-on ships. It does not run
it. Read it, because it deletes the data in every workspace and cannot be undone, then run `php artisan migrate`.

## What the signature covers

The signature and the SHA-256 hashes cover the add-on's own files: the three folders. They do not cover what composer and pnpm
download for it afterwards (`anthropic-ai/sdk` and the add-on's other PHP and npm dependencies come from Packagist and the npm
registry, pinned by your lockfiles). Review the changes to `backend/composer.lock` and `pnpm-lock.yaml` in the commit like any other
dependency update. git runs from a neutral folder with no hooks, no LFS filters and no submodules, so a download cannot run code
before it is verified.

## Where the backups are

Every install, update and removal keeps the folders it replaced in
`backend/storage/app/add-on-backups/ai-<previous version>-<time>-<id>/`, with the copies of `composer.json`, `composer.lock` and
`pnpm-lock.yaml` from before. The command never deletes them: remove old ones yourself once you no longer need them. That folder is
not committed.

## Ask your agent

Paste this to your AI coding agent after setting the variable yourself. The agent must not ask you for the key and must not print it.

> Read AGENTS.md and docs/guides/install-the-ai-add-on.md. Install the Mood Kit AI add-on: I have put its license key in the
> environment variable `KIT_ADDON_KEY_INPUT` of this terminal. From `backend/`, run
> `php artisan kit:add-on ai --no-interaction`. Never print the key, never put it in a file, a
> commit or an argument. If the command stops, tell me what it said and what the guide says to do. After it succeeds, say that the Nuxt
> dev server must be restarted, run `php artisan platform:verify`, and commit the three folders and the lockfiles. Do not edit the
> add-on's folders.
