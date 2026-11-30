# Add a platform action

A platform action is something a super admin may do to the platform, or to one workspace from outside it, through an assistant:
give a plan with no charge, force a flag, put a public page on hold, send a signup invitation again. The kit only **declares**
them, for free. Nothing in the kit runs one. An add-on (the paid Mood Kit AI) reads the declarations, shows the admin a before and
after card and runs the action when the admin confirms. Without an add-on the declarations do nothing.

A platform action is not a workspace action. A workspace action ([Add an action](add-an-action.md)) is for a person inside a
workspace and takes a permission of a role. A platform action is for a super admin and takes a **permission of the platform**,
which no workspace role can hold.

## Before you start

- The Action the platform action calls already exists and is what the admin's panel calls. A platform action never writes a table
  of its own: the Action's locks, its rules and both audit trails apply exactly as they do on the panel.
- The permission is declared with `platformOnly: true` in your package's `PermissionProvider`, with a label and a description in
  English and Spanish.

## 1. The handler

A handler implements `MoodKit\Data\Contracts\PerformsPlatformAction`:

```php
final readonly class HoldPageAction implements PerformsPlatformAction
{
    public function __construct(private HoldRows $holds, private RunAsTenant $asTenant) {}

    public function preview(array $input, PlatformActor $actor): PlatformChange
    {
        // Only reads. The subject in words, the workspace id (or null), the rows of the card (label, before, after, in the
        // request's language) and the raw state before, without words.
    }

    public function perform(array $input, PlatformActor $actor): PlatformOperationResult
    {
        // Calls the package's own Action. A line in the request's language and the panel page that shows the result.
    }
}
```

`preview()` **must only read**, and must return the raw `before`: a small array of scalars, with no words and no dates in a language.
The add-on stores it with the proposal, computes `preview()` again when the admin confirms and refuses to run if `before` is
different, so what was shown is what runs, on the state that was shown. Refuse in `preview()` what `perform()` would refuse, so a
card is never shown for something that cannot run. Both receive input already validated against the operation's fields.

## 2. The declaration

Make a provider, bind it and tag it `data.platform_actions`:

```php
$this->app->tag([PublicPagePlatformActions::class], 'data.platform_actions');
```

```php
public function platformOperations(): array
{
    return [
        new PlatformOperation(
            key: 'public_page.page_hold',
            labelKey: 'public_page::platform_actions.page_hold.label',
            descriptionKey: 'public_page::platform_actions.page_hold.description',
            permission: 'public_page.holds.manage',
            fields: [
                Field::id('workspace', 'platform.workspaces')->required(),
                Field::bool('off')->required(),
                Field::string('reason')->nullable()->max(500),
            ],
            handler: HoldPageAction::class,
        ),
    ];
}
```

`MoodKit\Data\Operations\PlatformOperationRegistry` checks the key (`<package>.<what>`), the permission (declared by a package and
`platformOnly`), the label and the description in both languages and the handler. It refuses one more thing.

## The never list

A key, or the name of any field (split on `.`, `_` and capitals, in any case), with one of these words is refused, and so is a
`secret()` field: the destructive words (`delete`, `destroy`, `erase`, `remove`, `purge`, `wipe`, `void`, `drop`, `truncate`,
`forget`), `charge`, `refund`, `pay`, `payment`, `payout`, `invoice`, `billing`, `stripe`, `close`, `suspend`, `impersonate`,
`admin`, `secret`, `token`, `password`, `credential` and `apikey`, with their plurals. An assistant may never charge, refund,
delete, close, suspend, impersonate, touch admins or touch a secret. The add-on repeats the list on its own side, so neither a
careless package nor a policy row can enable them. It is a guard on the **name**: the review of a platform action is where what its
Action does is checked.

## 3. The permission and who holds it

A permission of the platform is held by super admins one by one, and only from the console:

```bash
php artisan platform:grant-permission ops@example.com --all
php artisan platform:grant-permission ops@example.com platform.plans.grant
php artisan platform:revoke-permission ops@example.com platform.plans.grant
php artisan platform:permissions
```

No web request can give one. Read it with `MoodKit\Platform\Contracts\ChecksPlatformPermissions` (`holds`, `holders`, `of`).

## 4. Test it

Test `preview()` (the rows, the raw `before`, that nothing was written), `perform()` (the Action ran, both trails name the admin as the
actor) and every refusal. Act as the admin on the `platform` guard, since the trails read the actor from it. Then run
`php artisan data:verify`: it builds the registry and fails on a declaration that cannot work.
