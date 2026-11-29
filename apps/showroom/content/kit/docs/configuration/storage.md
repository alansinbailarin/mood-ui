# Storage

Files people upload (a workspace's logo, for now) live in an S3 bucket. The kit writes, links and deletes them through
one class, `MoodKit\Support\Storage\AssetDisk`, on the disk `ASSETS_DISK` names (`assets` by default, the `assets`
disk of `backend/config/filesystems.php`). Locally that disk is MinIO, in Docker; in production it is Cloudflare R2.
Both speak the S3 API, so the code is the same.

The `assets` disk streams its reads (`stream_reads`): reading the first bytes of a file downloads only those, never the
whole object. Keep it on if you point `ASSETS_DISK` at a disk of your own.

The disk has keys of its own, the `ASSETS_*` variables, never the `AWS_*` ones: those are Laravel's `s3` disk and the
SES mailer's. So the token that writes the bucket can send no email, and the mailer's keys can touch no file.

Files are public: anyone with the address can load them, which is what a logo and an avatar need. The bucket's own
policy makes them public, never a per-file ACL (R2 has none). Every file gets a new, random key
(`tenants/<workspace>/<area>/<uuid>.<ext>`, or `users/<person>/<area>/<uuid>.<ext>` for a person's avatar), so a file
never changes once written, and it is served with `Cache-Control: public, max-age=31536000, immutable`.

The platform's own files, which belong to no workspace, live under `platform/<area>/<uuid>.<ext>`: the platform's logo in
`platform/brand/` and the images of the admin's ready-made public page blocks in `platform/public-page/`. When a workspace uses one of
those blocks, its images are copied into `tenants/<workspace>/public-page/`, so a page never names a file of the platform. Everything
there is re-encoded under a random key, so it is safe to read: `assets:prepare-bucket` makes `platform/` public along with
`tenants/` and `users/`, and the admin's screens and the editor's thumbnails show those images on a local MinIO as they do on R2.

## Locally: MinIO

`docker compose up -d --wait` starts MinIO with the user and password of `ASSETS_ACCESS_KEY_ID` and
`ASSETS_SECRET_ACCESS_KEY`. Its S3 API is on `127.0.0.1:9000` (`MINIO_PORT`) and its console at http://localhost:9001
(`MINIO_CONSOLE_PORT`). Create the bucket once:

    cd backend && php artisan assets:prepare-bucket

It creates `ASSETS_BUCKET` if it is missing and gives it a policy that lets anyone read the files under `tenants/`, `users/` and
`platform/`, and nothing in `uploads/` (see below). Running it again only sets the policy again. It refuses to run in
production.

The tests use their own bucket, `<ASSETS_BUCKET>-test`, and create it themselves; CI starts a MinIO of its own.

MinIO stopped publishing community images in late 2025 and took the published ones off Docker Hub and Quay.
`docker-compose.yml` and CI run `bitnamilegacy/minio:2025.7.23-debian-12-r5`, pinned by its digest, Bitnami's last
build of the community server, from its frozen legacy archive. It is for development and CI only: production uses R2.

## In production: Cloudflare R2

1. In the Cloudflare dashboard, create a bucket (R2 → Create bucket).
2. Give it a public address: either its `r2.dev` subdomain (Settings → Public access) or, better, a custom domain of
   yours (`assets.example.com`). That address is `ASSETS_URL`. With uploads straight to the bucket on
   (`SETTINGS_LOGO_PRESIGN=true`) a custom domain is required and `r2.dev` must stay off: see
   [Keep `uploads/` from being served](#keep-uploads-from-being-served).
3. Create an API token with "Object Read & Write" on that bucket only. Its access key and secret are
   `ASSETS_ACCESS_KEY_ID` and `ASSETS_SECRET_ACCESS_KEY`.
4. Set:

       ASSETS_DISK=assets
       ASSETS_ACCESS_KEY_ID=<token access key>
       ASSETS_SECRET_ACCESS_KEY=<token secret>
       ASSETS_REGION=auto
       ASSETS_BUCKET=<bucket name>
       ASSETS_ENDPOINT=https://<account id>.r2.cloudflarestorage.com
       ASSETS_URL=https://assets.example.com
       ASSETS_USE_PATH_STYLE_ENDPOINT=false

   `false` is the value of `deploy/.env.example` and the one the kit's public demo runs on R2. (`true` is for MinIO locally.)

5. If you turn on uploads straight to the bucket, use a custom domain with `r2.dev` off, and add the lifecycle rule
   and the block on `uploads/`, as described below.

Do not run `assets:prepare-bucket` in production; it refuses to.

To check the bucket before the app uses it, write, read through the custom domain and delete a file with `curl`. First put the
values of step 4 in the shell (`read -rs SECRET` keeps the secret off the screen and out of the history). The answers are `200`,
`200` and `204`:

```bash
ASSETS_ENDPOINT=https://<account id>.r2.cloudflarestorage.com
ASSETS_BUCKET=<bucket name>
ASSETS_URL=https://assets.example.com
read -r ID
read -rs SECRET
curl -s -o /dev/null -w "%{http_code}\n" --aws-sigv4 "aws:amz:auto:s3" --user "$ID:$SECRET" -X PUT --data "ok" "$ASSETS_ENDPOINT/$ASSETS_BUCKET/healthcheck/x.txt"
curl -s -o /dev/null -w "%{http_code}\n" "$ASSETS_URL/healthcheck/x.txt"
curl -s -o /dev/null -w "%{http_code}\n" --aws-sigv4 "aws:amz:auto:s3" --user "$ID:$SECRET" -X DELETE "$ASSETS_ENDPOINT/$ASSETS_BUCKET/healthcheck/x.txt"
```

The whole path to a server is in [Deploy to a VPS](../guides/deploy-to-a-vps.md#7-set-up-file-storage-r2).

## Uploads straight to the bucket (presign)

By default the browser sends a file to the API and the API writes it to the bucket, so the bucket needs no CORS. With
`SETTINGS_LOGO_PRESIGN=true` the browser asks the API for a short-lived upload address, PUTs the file straight to the
bucket and asks the API to confirm it. This takes the upload off your API servers, and needs CORS on the bucket for the
origins of your workspaces. See [Settings](../packages/settings.md#uploading-straight-to-the-bucket) for the endpoints.

The public page's images work the same way with `PUBLIC_PAGE_MEDIA_PRESIGN=true`: the same CORS, the same `uploads/` area and the
same lifecycle rule. See [PublicPage](../packages/public-page.md#images) for the endpoints.

S3 cannot sign the type, the size or the cache headers of such an upload, and the address works until it expires, so
the browser uploads to `uploads/<workspace>/<uuid>`, a key no file is served from. The API reads the upload, checks it
(its key, size and real type), writes the bytes it checked to the workspace's own key with their real type and cache
headers, and deletes the upload. A refused upload is deleted too.

R2 (bucket → Settings → CORS policy):

    [
      {
        "AllowedOrigins": ["https://*.example.com"],
        "AllowedMethods": ["PUT"],
        "AllowedHeaders": ["Content-Type"],
        "MaxAgeSeconds": 3600
      }
    ]

Check in Cloudflare's documentation that your origins are written as it accepts them (a wildcard subdomain, or each
origin listed). Locally MinIO answers CORS for any origin, so nothing is needed.

### Private files of modules

The files that the fields of a generated module hold (`file`, `image`, `files` and `images`, see
[Build a module](../guides/build-a-module.md#files)) are not under `tenants/` or `users/`, which are public. They are kept under
`private/<workspace>/<module>/<uuid>.<ext>` (a picture's thumbnail beside it as `<uuid>-thumb.<ext>`), a prefix that
`assets:prepare-bucket` never opens, and the API reads them only with a presigned GET on the bucket's S3 endpoint, short-lived and
as an attachment. That address works whatever the public domain blocks, so on R2 add the same rule as for `uploads/`:

- Security → WAF → Custom rules, `URI Path starts with "/private/"`, action Block.

**Once a module has file fields, `r2.dev` must be off.** R2's public access covers the whole bucket, and a WAF rule never applies to
`r2.dev`, so with it on anyone who knows a file's key (they are random, but they appear in no policy) reads `private/` and `uploads/`
without a signature. Serve the bucket only from a custom domain with the two WAF rules (this section's and "Keep `uploads/` from being
served"), turn the `r2.dev` address off (bucket → Settings → Public access → R2.dev subdomain → Disallow access), and let access to a
private file go only through signed addresses, which need no public address at all. `php artisan storage:verify` (part of every deploy)
checks it: when a module keeps private files it writes a probe under `private/`, asks for it at `ASSETS_URL` with no signature, deletes it
and warns if the bucket answered with it (`--strict` fails the deploy instead). It cannot check what it cannot reach: if it says the check
could not be made, ask for a private key at the public address yourself, with `curl -i`, and expect a refusal.

The browser uploads to `uploads/<workspace>/<uuid>` (the same area and CORS as above) and the save of the record keeps the
file under its private key. **Add the lifecycle rule on `uploads/`** (see "Unconfirmed uploads" below): the upload stays there until the
record is saved, so a person who picks a file and never saves leaves it behind, and so does a save that was refused; the thumbnails load from the S3 endpoint, so `NUXT_SECURITY_ASSETS_UPLOAD_URL` must name it (without it
the page shows no thumbnails). `backend/packages/Support/config/support.php` has the block `uploads` (`presign_ttl_minutes`,
`download_ttl_minutes`, `thumbnail_ttl_minutes`, `thumbnail_side`, `image_max_side` and `max_files_per_field`); the app's own
`config/support.php` needs not repeat it. `max_files_per_field` (20) is the most files a multiple field takes: the API's rule reads it on
every request, and a form generated after you change it asks the person for that many (a form already generated keeps the number it was
made with, until you change its `:max-files`). The browser asks for a fresh address of a thumbnail a minute before its own stops working
(`thumbnail_ttl_minutes`), so a page may stay open longer. Deleting a whole workspace removes its rows and leaves its objects: purge the prefix
`private/<workspace>/` yourself.

### Unconfirmed uploads

An upload never confirmed stays in `uploads/`. Delete it with a lifecycle rule on that prefix, which holds nothing
else: R2 (bucket → Settings → Object lifecycle rules) → Add rule, prefix `uploads/`, delete objects 1 day after they
were uploaded. Confirmed files live under `tenants/`, `users/` and `private/`, which the rule never touches. **A module with file fields
needs this rule**: its uploads wait in `uploads/` until the record is saved (and a save that rolls back leaves its upload there, so it can
be sent again), and nothing else deletes them.

### Keep `uploads/` from being served

Nothing in `uploads/` is checked yet, and whoever uploads chooses its type, so it must not be readable at the public
address. Locally `assets:prepare-bucket` makes only `tenants/` and `users/` public. R2's public access covers the whole
bucket, and a WAF rule applies only to a domain of your Cloudflare zone, never to `r2.dev`. So with
`SETTINGS_LOGO_PRESIGN=true` or `PUBLIC_PAGE_MEDIA_PRESIGN=true`:

1. Serve the bucket from a custom domain only, and turn its `r2.dev` address off (bucket → Settings → Public access →
   R2.dev subdomain → Disallow access). `ASSETS_URL` is the custom domain.
2. On that domain add a rule that blocks the path: Security → WAF → Custom rules, `URI Path starts with "/uploads/"`,
   action Block. The API reads uploads with its keys, never through the public address, so the block costs nothing.

With both presigns off and no module with file fields, nothing is ever written to `uploads/` or `private/`, and `r2.dev` is fine. A module
with file fields writes both, so there `r2.dev` is never fine.
