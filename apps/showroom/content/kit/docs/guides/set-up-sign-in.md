# Set up sign-in

Signing in is a registry of ways that the platform switches on and off. This guide covers what ships today: the password, which is
always on, the **code by email**, **providers** (Google, Apple, Microsoft, Facebook, GitHub, GitLab, LinkedIn, X, any OpenID Connect
provider and any community provider) and **passkeys**, then two-factor, which has no switch. How the registry works, and how an add-on adds a method, is in
[Auth](../packages/auth.md#sign-in-methods).

## What the platform offers

| Way | Who | Default |
| --- | --- | ------- |
| Email and password | everyone, on a workspace and on the admin host | always on |
| Code by email | the active members of a workspace (never a super admin) | off |
| A provider | the active members of a workspace, whoever creates a business or accepts an invitation (never a super admin) | off until its keys are in `.env` and the admin switches it on |
| A passkey | the active members of a workspace who added one (never a super admin as their only step on the admin host) | off until the admin switches it on |

A workspace cannot turn a way off for its team: the platform decides which ways exist.

## Switch the code on

1. Sign in to the admin (`admin.<your domain>`) and open **Sign-in** in the menu.
2. Switch **Code by email** on and **Save changes**. It takes effect at once, in every workspace.

Without the Platform package, set `auth-kit.sign_in.switches.email_code` to `true` in `backend/config/auth-kit.php` instead.

The code is mailed by the queue, so it needs a real queue worker and a mailer (`QUEUE_CONNECTION`, `MAIL_MAILER`), as the client portal's
code does. In a public demo (`DEMO_MODE`) the switch is locked: a visitor must not mail codes to strangers.

## What people see

With the code on, the workspace's sign-in page asks for the email first, then offers **Continue with password** or **Email me a code**.
They type the six digits of the email (they send themselves), or press the button in the same email, which signs in only in the browser
where they asked for the code (opened elsewhere it says to open it there or to type the code). A workspace on its own domain
(`salon.com`) gets the code alone, without the button.

Anyone can ask for a code and the answer is always the same; only an active member of that workspace receives one. A code lives
10 minutes, takes 5 wrong tries and can be sent again once a minute, three times. The limits are in
[Auth](../packages/auth.md#guessing-at-a-code); change them in `auth-kit.sign_in_code.*`.

Every sign-in is written to the workspace's activity as `auth.user.signed_in`, with the way used.

## Providers

A provider shows up on the sign-in, the signup and the invitation once **all its variables are set in `.env`** and the admin switches it on
in **Sign-in** (a provider with a variable missing is listed there as "keys missing" and cannot be switched on). The keys live only in `.env`,
never in the database or the admin. Every provider returns to **one address on the API**, the same for every workspace and custom domain:

```text
<APP_URL>/auth/callback/<slug>      for example   https://api.example.com/auth/callback/google
```

Register it once at each provider (in development `http://localhost:8000/auth/callback/google`). Changing `APP_URL` means changing it at
each provider. After setting variables, restart the PHP processes (`php artisan config:cache` where you use it).

What people get: **Continue with Google** above the email on a workspace's sign-in; **Create my business with Google** on the signup (option
**Create a business with a provider** in the admin's Sign-in, which follows who may sign up); **Accept with Google** on an invitation. A
provider that **vouches for the email** (Google, Microsoft for personal accounts and verified work domains, Apple for a real address,
generic OpenID Connect with `email_verified`) links to the account with that email on its own, and the person is emailed at once; one that
does not (GitHub, GitLab, Facebook, LinkedIn, X, a community provider, Apple's "Hide my email") asks for the password once. A provider never
gives access by itself: the person must be an active member of the workspace, and a super admin of the platform signs in with the password. In
My profile, Security a person connects and disconnects accounts (never the last way in) and, if they only had a provider, creates a password.

### Google

1. Open the Google Cloud console, **APIs and Services**, **OAuth consent screen**, and set it up (user type External; app name, support
   email, your domain).
2. **Credentials**, **Create credentials**, **OAuth client ID**, type **Web application**.
3. Under **Authorized redirect URIs** add the callback above.
4. Copy the client id and secret to `AUTH_GOOGLE_CLIENT_ID` and `AUTH_GOOGLE_CLIENT_SECRET`.

### Apple

1. At Apple Developer, **Certificates, Identifiers and Profiles**: create an **App ID** with **Sign in with Apple** and then a **Services ID**
   (its identifier is the client id). In the Services ID configure Sign in with Apple: your domain (the API's host) and the callback as the
   **Return URL**.
2. **Keys**: create a key with Sign in with Apple, download the `.p8` (once) and note its **Key ID**; your **Team ID** is in the membership page.
3. Set `AUTH_APPLE_CLIENT_ID` (the Services ID), `AUTH_APPLE_TEAM_ID`, `AUTH_APPLE_KEY_ID` and `AUTH_APPLE_PRIVATE_KEY`: the `.p8` on one line,
   with `\n` where its line breaks are. The kit makes Apple's client secret from them on each request.

Apple returns with a form post to the callback (supported) and shows a "Hide my email" address when the person chooses: that relay address
never links on its own.

### Microsoft

1. In the Microsoft Entra admin center, **App registrations**, **New registration**: supported account types **Accounts in any
   organizational directory and personal Microsoft accounts**; Redirect URI of type **Web** with the callback above.
2. **Certificates and secrets**, **New client secret**: copy its **Value**.
3. Under **Token configuration**, **Add optional claim**, token type **ID**: add `email` and `xms_edov`. Microsoft vouches for a work
   account's email only through `xms_edov` (the owner of the domain verified it) on the id token's `email`; without them a work account
   is never trusted and always asks for its password once.
4. Set `AUTH_MICROSOFT_CLIENT_ID` (the application id) and `AUTH_MICROSOFT_CLIENT_SECRET`. One button takes personal and work accounts.

### Facebook

1. At Meta for Developers create an app (type Consumer or Business) and add the **Facebook Login** product; under its settings add the callback
   to **Valid OAuth Redirect URIs**.
2. The `email` permission is requested; in live mode it needs app review. Set `AUTH_FACEBOOK_CLIENT_ID` (the app id) and
   `AUTH_FACEBOOK_CLIENT_SECRET`.

### GitHub

1. **Settings**, **Developer settings**, **OAuth Apps**, **New OAuth App**: Authorization callback URL is the callback above.
2. Generate a client secret. Set `AUTH_GITHUB_CLIENT_ID` and `AUTH_GITHUB_CLIENT_SECRET`.

### GitLab

1. **User settings**, **Applications**: add an application with the callback and the scope `read_user`.
2. Set `AUTH_GITLAB_CLIENT_ID` and `AUTH_GITLAB_CLIENT_SECRET`; for a self-managed GitLab also `AUTH_GITLAB_HOST` (`https://gitlab.example.com`).

### LinkedIn

1. At the LinkedIn Developer portal create an app and, under **Products**, request **Sign In with LinkedIn using OpenID Connect**; under
   **Auth** add the callback to the authorized redirect URLs.
2. Set `AUTH_LINKEDIN_CLIENT_ID` and `AUTH_LINKEDIN_CLIENT_SECRET`.

### X

1. At the X Developer portal create a project and app; in **User authentication settings** turn on **OAuth 2.0**, type **Web App**, tick
   **Request email from users**, and add the callback.
2. Set `AUTH_X_CLIENT_ID` and `AUTH_X_CLIENT_SECRET` (the OAuth 2.0 ones).

### Any OpenID Connect provider

Okta, Auth0, Keycloak, Authentik, Zitadel and the like: register a web client with the callback, then set `AUTH_OIDC_CLIENT_ID`,
`AUTH_OIDC_CLIENT_SECRET`, `AUTH_OIDC_ISSUER` (its issuer address; the kit reads `<issuer>/.well-known/openid-configuration`) and
`AUTH_OIDC_NAME`, the name on the button. Its id token is checked (signature, issuer, audience, nonce).

### A community provider

Any of the [Socialite providers](https://socialiteproviders.com): `composer require socialiteproviders/<name>`, then add an entry to
`providers` in `backend/config/auth-kit.php` with the shape of the others (the slug is the key) and its variables in `.env`:

```php
'slack' => [
    'socialite' => Laravel\Socialite\Two\SlackOpenIdProvider::class, 'name' => 'Slack', 'icon' => 'key', 'verifies' => 'none',
    'env' => ['client_id' => 'AUTH_SLACK_CLIENT_ID', 'client_secret' => 'AUTH_SLACK_CLIENT_SECRET'],
    'credentials' => ['client_id' => env('AUTH_SLACK_CLIENT_ID'), 'client_secret' => env('AUTH_SLACK_CLIENT_SECRET')],
],
```

`verifies` says how far the provider vouches for an email (`none` by default, which makes people type their password once); a driver that
breaks on the `nonce` parameter takes `'nonce' => false`. Its callback is `<APP_URL>/auth/callback/slack`.

### Switch them on

1. Open **Sign-in** in the admin: each provider has its own switch, with its missing variables listed while it has any.
2. Switch the ones you want on, and **Create a business with a provider** if people may sign up with them, and **Save changes**.

### The marks

The buttons draw each provider's mark in one color, the text's (`KitProviderIcon`), because the kit's colors come from tokens. Where a
provider's brand rules ask for its official colored asset (Google's and Microsoft's do for their buttons), swap it in
`frontend/layers/core/app/components/KitProviderIcon.vue`.

## Your clients' portal

The providers you switch on above are the platform's. Each workspace then chooses which of them its **clients** see on the portal
(`/portal`), in **Settings, Client portal**: tick Google and the portal's sign-in gets **Continue with Google** above the email, with
the code to the client's email still there. The provider's callback is the same one (`/auth/callback/<provider>`): nothing more to
register with the provider.

A provider's email links to an existing client on its own only when the provider vouches for it (a verified email, never Apple's
"Hide my email" relay), and the client is mailed at once. The same page has **Let people create their account**, off by default:
turned on, someone who is no client yet proves their email (a code, or a provider) and finishes with their name, what you ask
(the phone, the birthday, the address) and their choice about news and offers; the owners and managers are told of each account. A
client sees and disconnects what they connected in their account page. See [Clients](../packages/clients.md#signing-in-with-a-provider).

## My profile, Security

The password card lives in **My profile, Security** (`/dashboard/me/security`), linked in the profile menu, with the **connected accounts**
under it (connect and disconnect a provider; a person who only signs in with one can create a password there), **two-factor** and **passkeys**.

## Passkeys

A passkey signs a person in with their fingerprint, face or screen lock, with no email and no password. It needs no keys in the `.env`.

- **Switch it on.** In `/platform/sign-in`, the **Passkey** row. Until you do, nothing of it exists on any screen.
- **What people see.** Under the sign-in form, **Sign in with a passkey**, and the browser's own suggestions in the email field where it has them.
  In **My profile, Security** they add a passkey (their current password first, or a recent sign-in if they have no password), rename it and remove it,
  never the last way they have to sign in. A passkey also counts as their second step, so it satisfies a workspace's two-factor requirement by
  itself, and a person whose second factor is a passkey keeps it while two-factor is required of them.
- **HTTPS.** Browsers only make passkeys on a secure page: production needs HTTPS, and every `*.localhost` address is exempt in development.
- **Trying it in development.** Chrome refuses `localhost` as the RP ID of a page on `demo.localhost` (it is not a registrable domain), so with the
  default root domain a passkey cannot be made on a workspace's subdomain. To try one, set `AUTH_PASSKEYS_RP_ID=demo.localhost` in `.env` (one workspace's
  host: the passkey then works on that host only). In production the root domain is a real one and a single passkey works on every workspace.
- **A custom domain.** A passkey belongs to the platform's root domain, so on a workspace's own domain the button opens the workspace's subdomain
  page, which runs the passkey and brings the person back signed in.
- **Never change the root domain** after people made passkeys: it voids every one (`AUTH_PASSKEYS_RP_ID` pins it, if you must move).
- **The admin host.** A super admin may use a passkey as their second step, never as their only step there.

## Two-factor

Two-factor needs no keys and no switch: it is on for anyone who turns it on.

- **What a person does.** In **My profile, Security** they press **Turn on**, scan the QR with an authenticator app (Google Authenticator, 1Password,
  Authy...) or type the key, and type the first code. They are shown ten **recovery codes**, once: each works once, for the day the phone is lost.
  From then on every sign-in (a password, a code by email or a provider) asks for a code of the app before it opens the session. Turning it off, or
  making new recovery codes, asks for a current code, never a password.
- **What a workspace chooses.** In **Settings, Security**, the owner picks who must use it: nobody (the default), the administrators (whoever can manage
  the team, roles, settings, billing or domains) or everyone. People it covers who have none are walked through the setup at their next sign-in, and a
  session they already had can do nothing but set it up.
- **Super admins always.** Every super admin signs in to the admin host with two-factor, and is walked through the setup at the first sign-in after
  an upgrade. A public demo sets `PLATFORM_ADMIN_TWO_FACTOR=false` (see [Run a public demo](run-a-public-demo.md)).
- **When someone is locked out.** A super admin removes a member's two-factor from the workspace's Members tab, with a reason; the person is emailed and
  sets it up again. A super admin's own is reset on the server with `php artisan auth:reset-two-factor <email>`.
