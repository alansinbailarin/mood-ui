# PublicPage

The public page of each workspace, at the root of its address (`<slug>.<root domain>/`): a fixed header with the business's
logo and name, then blocks in the order its owner chose, and a footer with its tagline. A workspace can grow it into a small site: more pages
(`/servicios`, `/about`), each with its own address, name and SEO, and a menu in the header. Backend package `backend/packages/PublicPage`, frontend layer
`frontend/layers/public-page`. Remove both and the root of a workspace shows core's way in (the header alone).

## What a visitor gets

| State | What the root shows |
|---|---|
| Published and visible | Header, blocks and footer (with the tagline) |
| Nothing published yet | The way in: logo, name, "Client portal" (while the portal is open) and "Sign in", and the tagline in the footer |
| Turned off by its owner, turned off for the workspace by the platform, or with no block left to show (all hidden or not allowed) | The way in, with `noindex` |

A site of pages answers at `/` (the home page) and at `/<slug>` for each other page. When two or more pages are in the menu, the
header shows it (on a phone, in the drawer of the menu button); with fewer than two it shows none. A page the owner hid, or one that
does not exist, answers 404. A page whose address changed keeps answering at the old one with a 301 to the new one (the last 20
old addresses of a workspace, `public_page.former_slugs_kept`).
## The document

The workspace keeps a draft and what it published, each one document, a site of pages:

    {
      "schema": 2,
      "tagline": { "en": "...", "es": "..." },
      "pages": [
        { "id": "<uuid>", "slug": null, "title": {}, "menu": true, "hidden": false,
          "seo": { "title": { "en": "..." }, "description": { "es": "..." } },
          "blocks": [ { "id": "<uuid>", "type": "faq", "hidden": false, "data": { ... } } ] },
        { "id": "<uuid>", "slug": "servicios", "title": { "es": "Servicios" }, "menu": true, "hidden": false, "seo": { ... }, "blocks": [ ... ] }
      ]
    }

Every text the owner writes is by language, with the platform's languages (`support.locales`) as keys; one missing is shown in
the workspace's main language. The first page is the home page: its address is `null` and its id is fixed. The limits are
`public_page.max_pages` (10), `max_blocks` (30, per page) and `max_document_bytes` (1 MB, the whole site). A page's address is
checked by `Document\PageSlugs` (lowercase letters, digits and hyphens, free on the site) and is never one of
`public_page.reserved_slugs`, the first parts of the routes the app already has at the root. A module of yours that adds a route
at the root adds its first part to that list; `ReservedSlugsTest` fails otherwise. A hidden page is kept in the document and
answers 404 to visitors; a page can be in the menu or not.

Only `Pages\PageRows` writes `public_pages` (and, in the same transaction, `public_page_versions` through `Pages\VersionRows` and
`former_slugs`), and only what `Document\ValidateDocument` let through: its size, its shape, each block's rules, clean text
everywhere and images of the workspace only. A document of the earlier shape (v1: `tagline`, `seo` and `blocks`, v0.14 and
before) is read and written as the home page of a site: `Document\DocumentSchema` goes from one shape to the other,
`PageRows::publish()` takes either, and a v1 save never drops the other pages.

## The draft

The editor works on the draft and visitors see what was published. A draft may be unfinished but is never unsafe: it is
checked as a draft (`Enums\DocumentMode::Draft`), where `Document\DraftRules` takes away only the rules that ask for something
to be there (`required`, `present`, `filled`, `accepted`, the fewest items of a list, a text written in one language at least)
and keeps every rule that checks a value that is there: types, lengths, choices, ids, links, Markdown, the size, the shape and
the images of the workspace. A new block can be saved before its text is written, and a link that is not safe never can.
`Document\BlockProblems` says what each block still lacks, and the API sends it as `incomplete`.

Publishing checks every block that is not hidden, whole. A hidden block may be published unfinished; if it is shown later, the
next publish checks it whole.

`Pages\PageRows` is the only writer, and every write of the document (saving, publishing, discarding) holds the row, checks
the `version` the editor sent and bumps it. A stale version answers 409 `public_page.draft_conflict` with the current one in
`meta.version`, and nothing is written. Turning the page off or on (`PATCH /public-page`) takes no version and does not change it.

The draft is read as `site` (the whole site) and, for editors older than this version, as `document` (the home page as a v1
document; it goes away in a major version). A save takes either: `{ version, site }` or `{ version, document }`, and the second
changes the home page only.

## History

Every publication keeps a version of the site, the last `public_page.versions_kept` (30). The owner sees them in the editor's
history drawer, looks at one in the preview and can restore it: it becomes the draft, and what visitors see does not change until
the next publish. A restore checks the draft's `version` like any save. A block of a kind that is no longer installed is left out of
the restored draft, and the answer says how many in `meta.droppedBlocks`. The daily cleanup keeps the images a kept version names.

## Blocks

| Type | Keeps | Draws |
|---|---|---|
| `text` | `title`, `body` (formatted, up to 5,000 characters) | One column |
| `image_text` | `image`, `imageAlt`, `title`, `body`, `imageSide` (`start`/`end`), `buttonLabel` and `buttonUrl` (both or none) | Two columns, one on a phone |
| `gallery` | `title`, `images`: 2 to 12 `{ media, alt }` | A grid; each opens large |
| `branches` | `title`, `mode` (`all`/`selected`), `branchIds`, `showMap` | A map and a card per branch: address, today's hours with "Open now", phone, directions. A page takes at most one |
| `contact` | `title`, `phone`, `email`, `whatsapp` (E.164), `socials` (up to 10, https), `links` (up to 10) | A row of contact and full-width buttons |
| `faq` | `title`, `items`: 1 to 30 `{ question, answer }` | mood-ui's Accordion |
| `composed` | `layout` and `columns`: a section built from pieces (see [Sections](#sections)); it has no `fields()` | A 12-column grid that changes by device |

`title` is optional on `text`, `image_text`, `gallery`, `branches`, `contact` and `faq`, by language (up to 120 characters, `TextBlock::TITLE_MAX`);
the page draws it as the section's `h2`, and none when it is empty.

`align` (`start`/`center`, `Blocks\BlockAlign`) is an optional choice on `text`, `gallery`, `branches`, `contact` and `faq`: the block's title
and, in the narrow ones (`text`, `contact`, `faq`), the block itself sit at the start or in the middle. It is a closed list checked by the
server, a block saved before it has none and reads as `start` (what `resolve()` always answers), and the form shows its default
(`Field::$default`) while nothing is chosen.

A block is a class that implements `MoodKit\PublicPage\Contracts\PublicPageBlock`, tagged `public-page.blocks`:

- `type()`: snake case, unique; it names the frontend's component too (`PublicBlock<Type>.vue`).
- `nameKey()`, `descriptionKey()`: translation keys of its name and of a line about it.
- `fields()`: a list of `Contracts\Field` (text, richText, media, mediaList, url, enum, bool, branchPicker, repeater, phone,
  email), what the editor builds the block's form from.
- `rules($locales)`: start from `Contracts\BlockRules::of($this->fields(), $locales)` and add your own.
- `resolve($data, $context)`: what the component draws. Read other packages through their contracts (the branches block reads
  `Branches\Contracts\ListsPublicBranches`) and images through `$context->media`.
- `sample()`: data of example that passes `rules()`. The admin's catalog and the editor's "Add a block" draw it as the block's
  thumbnail (see [Samples](#samples)).

`Registry\BlockRegistry` lists the kit's seven first, in the order of the table above (`Blocks\KitBlocks::CLASSES`), then any other
block by type; both catalogs show that order. It refuses a malformed block when it first gathers them. A test of the package checks that every installed
block has its texts in English and in Spanish and a sample that passes its own rules.

### Blocks of your own

A block of your own lives in a package of yours and starts with `php artisan kit:make-block <Name> --package=<Package>`. The command
writes the class, its words in English and Spanish (and a copy in English for each other language of `support.locales`), its Pest test, the tag in the package's provider, and the component and its
Vitest test in the public-page layer. The block starts off in the admin's catalog until an admin turns it on. `BlockContractTest`
checks every installed block, the kit's and each package's, and says in a sentence what each one lacks (its component, its words
in each language, a sample that passes its own rules, a `resolve()` that draws that sample with no workspace and no query). It
also crosses the registered types with the components of the layer in both ways. The kit's own tests list only the kit's blocks,
so a package of yours never changes what they expect. The steps, a complete example and a prompt for an agent are in
[Add a block to the public page](../guides/add-a-public-page-block.md).

### Optional contracts

Two more contracts exist for a block that needs them, and a block that does not implement them works as before.

- `Contracts\NamesMedia` (`mediaIds($data)`): the ids of the images a block names where its `fields()` do not say so, as a map of
  the path inside `data` to the id. The section block implements it, because its images live inside its columns. Without it, the
  checks of "this image is the workspace's own", the daily cleanup and the copy of a saved block would not see those images.
- `Contracts\RulesByData` (`rulesFor($data, $locales)` and `attributesFor($data, $locales)`, the labels of its messages): the rules of a block built from its own data, for a block whose shape is not
  a fixed list of fields. The section block uses it so each element is checked by its own kind at its own path
  (`columns.0.elements.2.label`), and a message names the exact piece.

`Contracts\BlockContext` takes an optional fourth argument, `$pagePaths`: the pages of the site a link may lead to, by id (`/` for the
home page, `/<slug>` for another). `resolve()` of a block with links to pages reads it; a page it does not name resolves to a link of `null`, which the component draws
without a link. Every `BlockContext` built before this argument existed keeps working.

### Samples

`GET /public-page/blocks` and `GET /platform/public-page` carry each block's `sample`: its `sample()` resolved by `resolve()` with
`BlockContext::forSample()`. That context has no workspace (an empty `tenantId`), has `sample` set to `true`, and resolves an image
on the spot as a drawn gradient in a `data:` address (`Catalog\SampleMedia`), so a thumbnail needs no file and no storage.

A block that reads live data in `resolve()` must check `$context->sample` and answer fictional data, and never query with the empty
workspace. The branches block does it: for a sample it answers two example branches and `showMap: false`, so a thumbnail carries no
map. `BlockContractTest` fails when a sample's `resolve()` makes a query. A block's `sample()` must also carry English, the
language a thumbnail falls back to.

A block whose `resolve()` throws for its sample is reported (`report()`) and carries an empty `sample` (`[]`) instead of taking the
catalog down; its thumbnail draws an empty box, and the admin can still turn the block off.

### Safety

- Formatted text is limited Markdown (paragraphs, bold, italics, lists, links) rendered by an allowlist; no HTML ever reaches the
  page.
- Links are `https:`, `mailto:` or `tel:` only (`Contracts\Rules\SafeLink`, and inside formatted text `SafeMarkdown`); external
  ones carry `rel="noopener noreferrer nofollow"`.
- WhatsApp is kept in E.164 and drawn as `https://wa.me/<number>`.
- An image is the id of one of the workspace's own (`public_page_media`); the server builds its address.
- Both tables are under row-level security.

## Sections

The `composed` block is a section: a row of one to four columns, each column a list of elements. It is data, never markup: a
section keeps names, numbers and ids from closed lists, and the server checks every piece before it is kept
(`Composed\ComposedRules`, through `Contracts\RulesByData`). Nothing a business or an admin writes is HTML, a style, a class, a pixel or a
script. Only the kit's components draw it (`PublicBlockComposed` and one `ComposedElement<Type>` for each element).

```json
{
  "layout": { "gap": "m", "valign": "top" },
  "columns": [
    { "id": "a1…", "span": { "desktop": 7, "tablet": 12, "mobile": 12 }, "order": { "tablet": 0, "mobile": 1 }, "hiddenOn": [], "valign": "center",
      "elements": [
        { "id": "e1…", "type": "heading", "align": "start", "spacing": { "above": "0", "below": "s" }, "text": { "es": "Cortes con calma" }, "level": 2, "size": "xl" },
        { "id": "e3…", "type": "button", "align": "start", "spacing": { "above": "0", "below": "0" }, "label": { "es": "Agenda por WhatsApp" }, "style": "primary", "size": "m",
          "link": { "kind": "whatsapp", "number": "+526641234567", "text": { "es": "Hola, quiero una cita" } } }
      ] },
    { "id": "a2…", "span": { "desktop": 5, "tablet": 12, "mobile": 12 }, "order": { "tablet": 1, "mobile": 0 }, "hiddenOn": [], "valign": "top",
      "elements": [
        { "id": "e4…", "type": "image", "align": "center", "spacing": { "above": "0", "below": "0" }, "media": "7d2c…", "alt": { "es": "La silla junto a la ventana" },
          "width": 100, "aspect": "4:3", "fit": "cover", "focal": { "x": 50, "y": 40 }, "link": null }
      ] }
  ]
}
```

**The grid, by device.** Every column has a `span` (its width in twelfths) for each device. On a computer the columns add up to exactly 12
and each takes 2 at least. On a tablet a column takes 4 to 12, and on a phone 6 to 12, and the columns wrap to the next line when
they add up to more than 12. `order.tablet` and `order.mobile` are each a permutation of `0..n-1`, so a section can show its picture
first on a phone and last on a computer; on a computer the order of the list rules. `hiddenOn` may hold `tablet` and `mobile`, and at least one
column stays on each device. `layout.gap` and each column's `valign` are tokens (`s`, `m`, `l` and `top`, `center`, `bottom`). The editor offers
nine proportions (12; 6+6, 4+8, 8+4, 3+9, 9+3; 4+4+4, 3+6+3; 3+3+3+3); widths of your own are kept and the editor says so. The page
lays the grid out with container queries, so the same section looks the same in a page, in the editor's preview and in a thumbnail.

**The elements.** A column holds up to 12, and a section is up to 32 KB of JSON (`Composed\ComposedShape` has every limit). Every
element has an `id` (a uuid, unique in the document), an `align` (`start`, `center`, `end`) and `spacing.above` and `spacing.below` on
the scale `0`, `xs`, `s`, `m`, `l`, `xl`.

| Element | Keeps | Limits |
|---|---|---|
| `heading` | `text` by language, `level` (2, 3 or 4: the page's `h1` is the business's name), `size` | 160 characters |
| `text` | `body` by language (limited Markdown, as in `text` blocks), `size` | 5,000 characters |
| `image` | `media` (an image of the workspace), `alt`, `width` (25 to 100, steps of 5), `aspect`, `fit`, `focal` (`x`, `y`, 0 to 100), `link` | `alt` 200 |
| `button` | `label`, `link`, `style` (`primary`, `secondary`, `outline`, `link`), `size` | 40 characters |
| `iconList` | `items`: 1 to 12 `{ icon, text }` with `icon` from a closed list of 40 icons, `iconColor` (`brand`, `ink`) | text 200 |
| `video` | `provider` (`youtube`, `vimeo`), `videoId`, `title`, `aspect` | see below |
| `divider` | `style` (`line`, `space`), `width` (`full`, `short`) | |
| `stat` | `value` ("+500", "4.9"), `label` | 12 and 60 |
| `spacer` | `size` (`s`, `m`, `l`, `xl`) | |

**Links.** An element's `link` is one of five kinds: `{ kind: "page", pageId }` (a page of the same site; it is drawn as `/` or `/<slug>`
when served, and a page that is gone is drawn without a link), `{ kind: "url", url }` (`https`, `http`, `mailto` or `tel`: this is the one place the
kit allows `http`), `{ kind: "phone", number }` (E.164), `{ kind: "email", address }` and `{ kind: "whatsapp", number, text? }`
(E.164, drawn as `https://wa.me/<number>?text=…` with the message of the visitor's language). `ComposedResolver` resolves every link to
`{ href, external }` and the component checks it again with `composedHref` before it draws it. External links carry
`rel="noopener noreferrer nofollow"`. `Contracts\Rules\SafeLink` refuses an address with a user and password in it (`https://a@b`) and
one with a backslash, which some browsers read as a slash.

**Videos.** A video keeps only `provider` and `videoId` (`^[A-Za-z0-9_-]{11}$` for YouTube, `^\d{6,12}$` for Vimeo). The editor accepts a pasted
link (`youtube.com/watch?v=`, `youtu.be/`, `vimeo.com/`) and keeps the two values. The player's address is built by `resolve()`:
`https://www.youtube-nocookie.com/embed/<id>` or `https://player.vimeo.com/video/<id>?dnt=1`. The page first draws a cover with the title
and "Play video" and loads no third party; the player loads, in an iframe with `sandbox` and a strict referrer policy, only after a click.

**The Content Security Policy.** A page may frame those two origins, and only on a workspace's host. Core asks its Nitro hook
`kit:csp:frames` each time it builds a page's policy, and the public-page layer answers it with the two players. The admin's host is never
asked, the root domain gets nothing, and a source that is not an `https://` origin is dropped. A layer or module of yours can add an
origin to the same hook (see [Frontend](../frontend.md#sharing-between-layers)); every other page keeps `frame-src 'self'`.

**Safety.** Beyond what [Safety](#safety) says of every block: a section's `id`s are checked as uuids and unique in the document, a
copy (a duplicate, a saved block, a ready-made one) gets new ids, and an image is the id of one of the workspace's own images, named
through `NamesMedia` wherever it sits.

## Theme and appearance

A workspace's site may carry a **theme**, and any block may carry an **appearance**. Both are optional keys of the document, closed
lists kept in `Theme\ThemeShape` and checked by `Theme\ThemeRules` inside `ValidateDocument`. A missing key is the look of before: a
document with no `theme` and a block with no `appearance` draw exactly what they drew, and a document saved without a theme is stored
byte for byte as it was.

| Where | Key | Values |
|---|---|---|
| `site.theme` | `font` | `kit` (the default: the typeface your screens use), `inter`, `dm-sans`, `space-grotesk`, `source-serif-4`, `lora`, `fraunces` |
| | `buttons` | `brand` (the corners your screens have), `pill`, `square` |
| | `width` | `narrow`, `normal`, `wide` |
| | `spacing` | `compact`, `normal`, `airy` |
| `pages.*.blocks.*.appearance` | `background` | `none`, `subtle`, `dark`, `brand`, `image` |
| | `image`, `focal` | The id of one of the workspace's images and its focal point `{x, y}` (0 to 100), kept only behind `background: "image"` |
| | `padding` | `none`, `s`, `m`, `l`, `xl`; absent means what the theme's `spacing` says |

A theme that is present is stored **filled** with the defaults of any key left out, so a stored theme always has its four keys. An
appearance sits beside a block's `data`, never inside it, so a block's own rules never see it and a block made with `kit:make-block`
needs nothing; a key outside the lists is refused. A draft may choose an image background and wait for the picture; publishing it
without the image is refused at `pages.N.blocks.M.appearance.image` (`validation.appearance_image_required`), and `incomplete` names it
under the key `@appearance.image`. If the picture is deleted after publishing, the section draws the dark surface.

### Typefaces

The seven typefaces are served from the app's own origin as build assets, never from Google Fonts. Each family is an npm
dependency, `@fontsource-variable/<family>` (SIL Open Font License 1.1, the same license as Poppins, which the kit already uses); the
license travels in each package as its `LICENSE` file, and the served site carries the woff2 files only. Only the latin and latin-ext
files are imported (`?url`, in `frontend/layers/public-page/app/utils/page-fonts.ts`), so Vite emits twelve hashed files under
`/_nuxt/`. A page loads **one family only**: the server puts, in the `<head>` of a page with a theme font, one `<style>` with that
family's two `@font-face` rules (`font-display: swap`, each limited to its unicode range) and one `<link rel="preload" as="font">` of
its latin file. The kit's own typeface adds nothing. The content security policy does not change (`font-src 'self' data:`).

The page's box sets `--font-sans` and `font-family`, so every block inherits the typeface, a block of your own included, and mood-ui's
components follow. A Tailwind `font-sans` class is compiled inline and keeps Poppins: leave it out of a block that should follow the theme.

To add a family: its package in `frontend/package.json`, its two `?url` imports and its `unicode.json` in `page-fonts.ts`, its value in
`ThemeShape::FONTS` and in the frontend's `FONTS`, and its words (`public_page.editor.theme.fonts.<family>` in snake case, in every
language). `ThemeContractTest` and `pageFonts.test.ts` say what is missing, and a test reads each package's license.

### Corners, width and rhythm

`brand` changes nothing. `pill` and `square` wrap the page in a scoped `ModoProvider` with `radius="full"` or `"none"`, so every
mood-ui control of the page takes them, the header's sign-in button included. Width is the inner box of each section (`max-w-3xl`,
`max-w-6xl`, `max-w-7xl`); core's header and footer take an optional `wide`, set only for `wide`. Spacing picks a section's default padding
(`compact` the small token, `normal` today's, `airy` the large one) and a block's own `padding` overrides it.

### Appearance and contrast

`PublicPageBlocks` wraps every block in `PublicPageSection`, the section box of before plus a `data-surface` attribute. A **dark**,
**brand** or **image** surface draws inside mood-ui's own scoped `ModoProvider`, in the tone its text reads in, so any block that draws
with mood-ui's tokens switches without knowing. Text stays AA (4.5:1) by construction, at draw time, and not by a check on save, because
the brand color may change in Settings after a page is published: the page is honored the next time it is drawn.

- **Brand.** The tone is the one whose text passes 4.5:1 on the brand (the higher when both pass). When neither passes (mid tones such as
  `#e11d48`), the background steps toward black until white text passes, and the editor says that a darker shade is in use. A light brand
  (yellow) draws dark text on the brand color itself.
- **Dark, brand and image.** The primary becomes the text's color and its label the tone's background, so a primary button keeps AA
  and never vanishes into a background of its own color.
- **Soft, dark, brand and image.** The quieter text is the text itself (`--muted-foreground` follows `--foreground`), and the focus
  ring is drawn in the text's color.
- **Image.** The picture lies under a fixed scrim of the dark background at 65%, so white text keeps 5:1 on a white picture. The focal
  point decides which part of the picture stays in view.
- **Dark.** mood-ui's dark tokens. Public pages always render in light, so a dark section always stands out from the page.
- **A workspace with no brand color** (`primaryColor: "default"`): a brand background draws the dark surface, and the editor says so and
  points to Settings.

`surfaceContrast.test.ts` proves AA for every surface, in a light and a dark page, and for 216 brand colors, and reads mood-ui's CSS so a
token that moves fails the build, and the same for the primary button and the link-style primary on every dark, brand and image surface.
See also [Reading on a themed surface](#reading-on-a-themed-surface).

### The API

`GET /public-page` and `GET /public-page/pages/{slug}` answer `theme` **always** (the theme in effect, filled) and, per block,
`appearance` **only when it has one**: `{background, image, focal, padding}` with the image resolved as `{url, width, height}` and the
focal and padding filled. A block without an appearance keeps the shape it had. `ogImage` may now be a background image when no block
draws an image before it. The editor's `GET /public-page/draft` carries the theme in `site` and the appearances in each block, and the
draft's `media` includes the background images.

### Templates and the library

A ready-made section (the kit's or the admin's) and a saved block carry **no appearance**: they are a section's `data`, and the
appearance is the page owner's frame, chosen on the page. Inserting one starts with none.

### History

The theme and the appearances are part of the published document: every kept version has them, viewing a version previews them, and
restoring brings them back. A version kept before this delivery restores to a site with no theme. The daily cleanup keeps an image a
kept version shows behind a block.

### Upgrading

Nothing to run. The six font packages come with `pnpm install`; `GET /public-page` has a new `theme` key. An editor tab of the previous
version left open during the deploy drops the home page's appearances when it saves.

## Reading on a themed surface

A block's background (dark, brand or image) draws inside mood-ui's own scoped provider, so the text reads in the tone that
passes WCAG AA on it, and its primary buttons are the text's color with the tone's background as their label.
A buyer's block that draws text with fixed colors does not switch at all.

## Ready-made sections

"Add a block" offers three things: a kind of block, a ready-made section and one of your own saved sections. A ready-made section is a
section with its texts written: the kit brings seven, in Spanish and English (hero, services, pricing, testimonials, hours, call to action and
numbers), and the super admin builds more (see [The admin's ready-made blocks](#the-admins-ready-made-blocks)).

A ready-made section of code is a class that implements `Contracts\ComposedTemplate` (`key()`, `nameKey()`, `descriptionKey()`,
`data($locales)` and `requiredFeature()`), tagged `public-page.templates`. The kit tags its seven in `PublicPageServiceProvider`; a module tags its
own from its provider the same way. `data()` answers a section that passes its own rules with a text for each language of the workspace.
A key is snake case; the keys that begin with `platform_` belong to the admin's templates, so a module never uses them.
`KitTemplatesTest` checks the kit's: each passes the rules of a section and has its words in each language. The kit's templates
leave the pictures and the links of their buttons for the owner to fill, so the editor marks those elements as unfinished until then.

`GET /public-page/templates` lists the kit's and the admin's that are on, for the member's language, each with `key`, `source`
(`kit` or `platform`), `name`, `description`, `allowed`, `unavailable` and a `sample` already resolved for its thumbnail. A
template is unavailable while the section block is off (`"off"`) or outside the plan (`"plan"`), and while the plan lacks the feature
the template itself asks for. `POST /public-page/templates/{key}/use` answers `{ data, media }`: a copy of the section with new ids and,
for an admin's template, its images copied into the workspace (the document never names a file of the platform). The editor adds the copy
at the end of the page. Inserting always copies: changing the template afterwards changes nothing already on a page.

## Your library

A business saves any section of its page to use again. "Save to my blocks" on a section's row asks for a name; "My blocks" in the toolbar
lists them with their thumbnail and renames or deletes them. A workspace keeps up to `public_page.library_max` (50); one more answers 422
`public_page.library_full`. It is the table `public_page_saved_blocks` (under row-level security), and only `Library\SavedBlockRows`
writes it. A saved block is the section's data checked by the same rules, and it keeps its images: the daily cleanup counts them as
used, and inserting one copies it with new ids. Deleting one never touches the pages that already use it. `GET /public-page/library` sends every saved block whole, with its data and its
sample, in one answer: at most 50 blocks of up to 32 KB of data each (the sample about as much again), so some 3 MB of JSON in the worst case; the list is
not paged, and a limit that grows must page it. Saving, renaming and deleting are audited by the block's name.

| Method and path | Who | What |
|---|---|---|
| `GET /public-page/library` | `public_page.view` | The saved sections, newest first: `id`, `name`, `data`, `sample`, `createdAt`. `meta.max` is the limit. |
| `POST /public-page/library` | `public_page.manage`, `public-page-write` | Saves `{ name, data }`. 201 with the saved block. 422 `public_page.library_full`. |
| `PATCH /public-page/library/{id}` | `public_page.manage`, `public-page-write` | Renames it: `{ name }`. 404 `public_page.saved_block_not_found`. |
| `DELETE /public-page/library/{id}` | `public_page.manage`, `public-page-write` | Deletes it. |

## Images

`public_page_media` keeps each image's key on the assets disk (`tenants/<id>/public-page/<uuid>.<ext>`), type, size and
dimensions. Only `Media\MediaFiles` writes it, the file first.

There are two ways to upload an image, and the editor picks one by `meta.mediaUpload` of the draft:

- **Through the API** (the default): `POST /public-page/media`, a multipart `file`.
- **Straight to the bucket**: with `PUBLIC_PAGE_MEDIA_PRESIGN=true` and an S3 assets disk (with CORS on the bucket, see
  [Storage](../configuration/storage.md#uploads-straight-to-the-bucket-presign)), `POST /public-page/media/presign` gives a
  short-lived address in the uploads area of the workspace, the browser PUTs the bytes there with exactly the headers it was
  given, and `POST /public-page/media/confirm` takes the upload.

What is checked is the same in both. Only a JPEG, a PNG or a WebP is taken, decided by its bytes and never by its name or its
declared type, up to `public_page.media.max_bytes` (5 MB). What is kept is a new file GD writes from the decoded picture, shrunk
to `public_page.media.max_side` (2400 px) on its longest side, so nothing that rode along survives. A confirmation takes only a
key that is an upload of this workspace (`AssetPath::isUploadOf`), asks the bucket for its size before reading a byte, and checks
that the type it was stored with is what its bytes are. The upload is deleted whatever the answer, so a second confirmation finds
nothing. An image of another workspace is never usable: a draft that names one is refused.

Uploads, presigns and confirmations share one limiter per member, `public-page-media` (`public_page.media.uploads_per_minute`, 20).

### The daily cleanup

`php artisan public-page:prune-media` runs every day at 04:10 UTC, on one server and never overlapping. In every workspace
(deleted ones too), as the workspace, it deletes the images that no page names and that are older than
`public_page.media.orphan_hours` (24): the file first, then its row. An image counts as used when its id appears anywhere in the
draft, in what was published, in a kept version or in a saved section of the library, not only in the fields of the blocks declared today, so a block whose package was removed keeps
its images. The platform's own images (`public_page_platform_media`, the ones the admin's templates show) go the same way when no template names them. A workspace that fails is reported and the rest go on. One case is left open on purpose: an image older than a day
that nobody used and that someone puts back in the very moment of the cleanup.

## The API

| Method and path | Who | What |
|---|---|---|
| `GET /public-page` | Anyone on the workspace's address (`tenant`, limiter `public-page` by workspace, `public_page.reads_per_minute`) | `state`, `defaultLocale`, `locales`, `tagline`, `seo`, `ogImage`, `showCredit`, the `blocks` resolved, and `page`, `menu` and `movedTo` for the home page. `Cache-Control: public, max-age=60`, `Vary: X-Tenant-Slug, Accept-Language`. |
| `GET /public-page/pages` | Anyone on the workspace's address (same limiter) | The published pages, `{ pages: [{ slug, updatedAt }] }`, for the sitemap. Empty while nothing is published. |
| `GET /public-page/pages/{slug}` | Anyone on the workspace's address (same limiter) | One published page, as `GET /public-page` answers the home page, plus `page`, `menu` and `movedTo`. `state: "moved"` with `movedTo` for an old address; 404 `public_page.page_not_found` for a page that is not published. |
| `GET /public-page/draft` | `public_page.view` | The draft as the editor reads it: `site` and `document`. It never creates the row: a workspace with no page gets version 0 and the empty site. `meta` adds `maxPages` and `reservedSlugs`. |
| `PUT /public-page/draft` | `public_page.manage`, limiter `public-page-write` | Saves `{ version, site }` (or `{ version, document }`) and answers the draft with the version plus one. |
| `GET /public-page/versions` | `public_page.view` | The kept versions, newest first: `number`, `publishedAt`, `publishedBy`, `pages`, `blocks`, `current`. `meta.kept` is the limit. |
| `GET /public-page/versions/{number}` | `public_page.view` | One version: its `site`, what its blocks resolve to and its images. 404 `public_page.version_not_found`. |
| `POST /public-page/versions/{number}/restore` | `public_page.manage`, `public-page-write` | Makes that version the draft, for `{ version }`. Audited. Answers the draft with `meta.droppedBlocks`. |
| `POST /public-page/publish` | `public_page.manage`, `public-page-write` | Publishes the draft of `{ version }`. Audited. |
| `POST /public-page/discard` | `public_page.manage`, `public-page-write` | Puts back what was published, or the empty page, for `{ version }`. Audited. |
| `PATCH /public-page` | `public_page.manage`, `public-page-write` | Shows or hides the page: `{ visible }`. Audited only when it changes. |
| `GET /public-page/blocks` | `public_page.view` | Each block, whether this workspace may add it (`allowed`) and, when not, why (`unavailable`: `"off"` when the platform turned the block off for everyone, `"plan"` when it is on and the workspace's plan lacks its feature, `null` while allowed), its fields as the editor builds forms, and the `sample` its thumbnail draws, named in the member's language. `meta.pageAllowed` says whether the page may show at all, `meta.pageUnavailable` why not (`"off"` when the platform turned this workspace's page off, which wins, `"plan"` when the plan lacks the page's feature, `null` while allowed) and `meta.offReason` what the admin wrote, only with `"off"`. |
| `GET /public-page/templates` | `public_page.view` | The ready-made sections this workspace is offered, the kit's first and then the admin's that are on, with `allowed` and `unavailable`, and each one's `sample`. See [Ready-made sections](#ready-made-sections). |
| `POST /public-page/templates/{key}/use` | `public_page.manage`, `public-page-media` | A copy of the template with new ids, `{ data, media }`, its images copied into the workspace. 404 `public_page.template_not_found`; 403 `public_page.template_not_available` when the plan or the platform does not allow it. |
| `GET`, `POST` `/public-page/library`, `PATCH`, `DELETE` `/public-page/library/{id}` | `view` / `manage` | Your saved sections; see [Your library](#your-library). |
| `GET /platform/public-page/templates` | A super admin | The admin's ready-made blocks by their place, and `meta`: `max`, `features`, `locales`, `mediaMaxBytes`. |
| `GET /platform/public-page/templates/{id}` | A super admin | One of them with its `data` and its `media`. |
| `POST /platform/public-page/templates` | A super admin, `throttle:platform` | Creates one: `{ name, description, data, enabled, requiredFeature }`. 422 `public_page.templates_full` past `templates_max`. |
| `PATCH /platform/public-page/templates/{id}` | A super admin, `throttle:platform` | Changes fields or its `position`, for the `version` that was read. 409 `public_page.template_changed` with `meta.currentVersion`. |
| `DELETE /platform/public-page/templates/{id}` | A super admin, `throttle:platform` | Deletes it. Businesses that used it keep their copy. |
| `POST /platform/public-page/media` | A super admin, `throttle:platform` | Uploads an image of the platform (the same checks as a workspace's), 201 `{ id, url, width, height }`. |
| `GET /platform/public-page` | A super admin (`platform` group, the admin's host) | The admin's catalog (see [The admin's catalog](#the-admins-catalog)). |
| `PATCH /platform/public-page` | A super admin, `throttle:platform` | Saves what changed of the catalog and answers it whole. |
| `GET /platform/workspaces/{workspace}/public-page` | A super admin (`platform` group, the admin's host) | The platform's switch for that workspace's page: `{ off, reason, offAt }`. A read across workspaces with the purpose `public_page.workspace_hold`. 404 `public_page.workspace_not_found` for an id that is no workspace. |
| `PATCH /platform/workspaces/{workspace}/public-page` | A super admin, `throttle:platform` | Turns that page off or on: `{ off, reason? }` (the reason is up to 500 characters and is kept only with `off: true`). Answers what it wrote. |
| `POST /public-page/media` | `public_page.manage`, `public-page-media` | Uploads an image through the API. Answers 201 `{ id, url, width, height }`. |
| `POST /public-page/media/presign` | `public_page.manage`, `public-page-media` | An upload address for `{ mime, sizeBytes }`. 404 while presign is off. |
| `POST /public-page/media/confirm` | `public_page.manage`, `public-page-media` | Takes the upload at `{ objectKey }`. 201 `{ id, url, width, height }`. |

A text by language with nothing in it comes as `[]`: read it as an empty map. A message about a block's field names it by its label in the
language of the request ("The text field is required"), and a form shows it only once that field was edited or a publication was tried.

The editor's answers share one shape (`GET /public-page/draft`): the draft as kept, what each block resolves to by its id (hidden
ones too), what each block lacks to be published, the images it names and the active branches for the picker. Saving, publishing
and discarding send the `version` the editor loaded; a stale one answers 409 `public_page.draft_conflict` with the current
version in `meta`, and nothing is written. The frontend's fixtures and the e2e stub are built from this shape, and
`EditorContractTest` fails when it changes.

The editor's routes are write routes of the `workspace` group that an impersonation may use, like the settings and the logo:
saving, publishing, discarding, turning the page off and the three image uploads. The trail names the admin.

## Contact form and inbox

The kit's eighth block is a **contact form** (`contact_form`, one per page). The owner drops it on a page and fills it like any other
block: a title and a line, how the visitor is answered (`reply`: `email`, `either` or `phone`), whether a message is asked
(`message`: `required`, `optional` or `none`), up to three questions of their own (`extra`: a label, `short` or `long`, required or
not), the consent sentence, a link to the privacy notice, the thanks and the button's words. The name is always asked: a message needs
someone to answer. The consent, the thanks and the button may stay empty: `resolve()` fills the kit's words (`public_page::blocks.contact_form.defaults.*`)
in every language, so a new block works at once and the visitor's consent text is the server's own. `open` is false while a captcha is
required and nothing checks it, and the page then says the form takes no messages.

The form takes messages only on a visitor's page (`PublicPageHome` calls `providePublicForms()`). Everywhere else (the editor's preview and
canvas, the catalog's thumbnails) it is drawn whole but disabled, with a line that says so, and it never asks for a token. A block of
your own that wants to know whether it is on a visitor's page asks `usePublicForms()`.

### What a send goes through

`POST /public-page/forms/{block}/start` gives the visitor's browser a token when the form mounts, and `POST /public-page/forms/{block}`
sends. Both are on the workspace's address, limited by the visitor's address (`public-page-form-start` 30 a minute; `public-page-form` 5 a
minute and 30 a day) and never cached. The checks run in this order:

| # | Check | Answer |
|---|---|---|
| 1 | The block is a `contact_form` of the published site, shown, on the home page or a shown page, the site on and allowed, the block allowed | 404 `public_page.form_not_found` |
| 2 | The token is this workspace's and this block's, not older than `token_hours` (24), not younger than `min_seconds` (3) | 422 `public_page.form_expired` or `public_page.form_too_fast` |
| 3 | The hidden field `website` is empty | A filled one is answered 202 and dropped: nothing kept, nobody told |
| 4 | The captcha (`Forms\FormCaptcha`, over Auth's `CaptchaVerifier`, failing closed) | 422 `auth.captcha_failed` |
| 5 | The fields, by the published block (`Forms\SubmissionRules`) | 422 by field |
| 6 | The workspace's day (`per_workspace_per_day`, 300) | 429 with `Retry-After`; the first refusal of the day is reported |
| 7 | The token was not used already | 422 `public_page.form_expired` |
| 8 | Kept | 202 |

The token is `<issuedAt>.<hmac>` (HMAC-SHA256 of `tenant|block|issuedAt` with the app key) and works once: it is spent only at step 7,
so a visitor who fixes a field keeps theirs. The frontend asks a new one after every send. `PUBLIC_PAGE_FORMS_REQUIRE_CAPTCHA` (empty
follows `APP_ENV`: off for `local` and `testing`, on for anything else; see [Captcha](../configuration/captcha.md)) says whether a real
captcha is needed; required with the `null` driver, the forms are closed.

### What is kept, and for how long

`public_page_submissions` (row-level security): the name, an email or a phone (one of them, always), the message, the answers
to the owner's questions with the question as the visitor read it, the language, the consent text they accepted, the HMAC of their address
(`ip_hash`), `read_at`, `archived_at` and `client_id`. Every value is cleaned as plain text. Only `Inbox\MessageRows` writes the table
(and the daily cleanup and the client's erasure). A message goes after `inbox.keep_days` (180) and the address's HMAC after
`inbox.ip_keep_days` (30): `public-page:prune-messages` runs daily at 04:20. The platform's admin sees nothing of the forms: messages are a business's people's data. A platform switch that turns a workspace's page off
closes its forms.

A message never reaches an audit trail, a log or a notice. The trail has `public_page.message.received` (ids only, no origin),
`public_page.message.deleted` and `public_page.message.converted` (`clientId`, `created`); read, unread and archive are not audited.

### The notice

`Events\MessageReceived` is raised after the commit and `Listeners\NotifyMessageReceived` (queued) asks Rbac's `ListsPermissionHolders`
who holds `public_page.messages.view` and sends the event type `public_page.message_received` through Notifications, in the app and by email:
"Nuevo mensaje desde tu página" / "New message from your page" and a button to the inbox, with no word of the message and nothing of who wrote
it, not even the page's name. Its only variables are `workspace.name` and `action.url`, so a workspace that edits the template cannot add the
sender either. One notice per workspace per `forms.notice_every_minutes` (10): the inbox's counts say how many.

### The inbox

The menu offers the inbox only while the page, as a draft or as published, has a contact form block, or the inbox already holds messages
(`Inbox\InboxEntry`, asked through `MenuItem`'s `when`, once per menu request), and so do the search palette and the breadcrumb, which read
the menu. The editor and publishing ask the menu again. The address still opens: with no form and no message it explains that messages
arrive from a contact form block, with one button to the page's editor (off for whoever may not open it).

`/dashboard/public-page/inbox`, behind `public_page.messages.view` (manage with `public_page.messages.manage`, which requires view; a
receptionist can answer messages without editing the site). Tabs New, Read and Archived with their counts, newest first, `inbox.per_page` (20) a page; the search finds a name, an email or a phone. Opening a message changes nothing: "Mark as read"
is a button. Delete is a real `DELETE`, asked first.

| Method and path | Who | What |
|---|---|---|
| `GET /public-page/inbox` | `public_page.messages.view` | The tab's messages (`tab`, `search`, `page`), `meta.counts`, `meta.form` (whether the page has a contact form block) and `meta.clients` (whether Clients is installed: the convert button is drawn then, and off for whoever lacks the permissions). |
| `PATCH /public-page/inbox/{message}` | `public_page.messages.manage`, not under impersonation | `{ read }` and `{ archived }`. Answers the message. |
| `DELETE /public-page/inbox/{message}` | `public_page.messages.manage`, not under impersonation | Deletes it for good. Audited. |
| `POST /public-page/inbox/{message}/client` | `public_page.messages.manage` and `clients.manage`, not under impersonation | Turns it into a client. Answers `{ clientId, created }`. 404 `public_page.clients_unavailable` without Clients. |

Whoever may only read sees every control disabled (and the backend answers 403 anyway); while a super admin acts as a person the four changes are off,
with the impersonation's tooltip.

### Into a client

PublicPage asks the container for Clients' `CreatesClients` only when it is bound, so it works without Clients. A live client with that email, else that
phone, is answered (`created: false`); otherwise one is made with the source `module` and no marketing consent. It is idempotent: the row is
locked, and a message that has a `client_id` answers it again while Clients still has that client (Clients' `KnowsClients`); one that is gone is found or made again. A message that became a client is part of the client's data:
`Inbox\MessageClientData` is a `ClientDataContributor` (key `public_page_messages`), so the client's export lists it and the client's erasure
deletes it. A message never converted has no person to export it to: the inbox's delete is its erasure.

### Upgrading

Take the version, then `composer install`, `php artisan migrate`, `php artisan rbac:sync` (the two permissions) and `php artisan notifications:sync` (the event type and
its default audience). The scheduler runs `public-page:prune-messages` daily: nothing to add when `schedule:run` already runs. In production set
`PUBLIC_PAGE_FORMS_REQUIRE_CAPTCHA` with `AUTH_CAPTCHA_DRIVER=turnstile` and its keys. The package now requires `mood-kit/notifications` and suggests
`mood-kit/clients`; without Clients nothing breaks, and Larastan in a copy without it must exclude `Inbox/MessageClientData.php` and
`Actions/ConvertMessage.php`. Take it also for a block of your own: nothing changes.

## Permissions

`public_page.view` shows the editor and `public_page.manage` (which requires the first) changes the page. The inbox has two of its own, `public_page.messages.view` and `public_page.messages.manage`, which the owner and the manager get through their `all` templates and a member does not. The kit declares them in
code (`PublicPageRbacProvider`), with a menu entry "Public page" in the Administration section. The system roles Owner and
Manager have every permission by template and get them when a workspace is created; the `member` role gets none. A workspace
that already exists gets them with `php artisan rbac:sync`, which every deploy that adds permissions runs.

## Audit

Four actions, on the resource `PublicPage` with the workspace's id, always with small data and never the document:
`public_page.page.published` (the version, the `number` of the kept version, the number of blocks, the number of `pages` and the dates of the publish and of the one before),
`public_page.version.restored` (the version restored and the draft's version),
`public_page.draft.discarded` (the version and the number of blocks) and `public_page.page.visibility_changed` (`visible`).
Saving the draft is not audited: it happens every second while someone types.

When the platform turns a workspace's page off or on, `public_page.page.platform_off` (`before` is `{ off: false }`, or the old reason when only the reason changed; `after` is `{ off: true, reason }`) and `public_page.page.platform_on` (`before` is `{ off: true, reason }`, `after` is `{ off: false }`) are written to both trails: the workspace's own, which its people read, and the platform's, with the workspace's id, which the workspace's Activity tab lists. Asking for what already is writes nothing to any table or trail.

Six actions are new. The library's, on the workspace's trail, resource `PublicPageSavedBlock` with the saved block's id, and always with
its name and never its data: `public_page.library.saved`, `public_page.library.renamed` and `public_page.library.deleted`. The admin's
ready-made blocks, on the platform's trail, resource `PublicPageTemplate` with the template's id: `public_page.template.created`,
`public_page.template.updated` and `public_page.template.deleted`.

What an admin changes in the catalog is audited on the platform's trail (`platform_audit_logs`), about no workspace:
`public_page.catalog.block_updated` (resource `PublicPageBlock`, the block's type as its id, `{ enabled, requiredFeature }`
before and after) and `public_page.catalog.options_updated` (resource `PublicPageOptions`, id `public_page`,
`{ requiredFeature, showCredit }` before and after). There is one entry for each change, and what is sent as it was writes none.

## What the platform allows

`Catalog\Availability` says whether a workspace may show its page, each type of block and the "Made with" credit. It is bound to
`Catalog\PlatformCatalog`:

- A block is allowed while the admin's catalog has it on and the workspace's plan includes the feature the block asks for, if it
  asks for one. With no row in the catalog a block is on if it is one of the kit's (`Blocks\KitBlocks`, told by class) and off if it
  comes from any other package.
- The page is allowed while the platform has not turned this workspace's off (see [The platform's switch for a workspace](#the-platforms-switch-for-a-workspace)) and the plan includes the page's feature, if the catalog asks for one. The switch is asked first and wins over the plan.
- The credit shows as the admin chose, and shows until then.

A block that is not allowed is not drawn and stays in the document. The editor marks it, and saving refuses a new one with 422
`public_page.block_not_available` (`field` `blocks.<i>.type`, `meta.type`). "New" means its id was not in the saved draft with that
same type: a block that was already there is kept, and a reused id with another type counts as new. Publishing and discarding do
not check, since they add no block. A page that the plan does not include does not switch the editor off: the owner can still edit
and publish, and the editor shows a notice that the page is off.

The catalog is cached for an hour under a generation that moves on after each save commits, and is read once per request. A
workspace's plan is cached by Plans and forgotten on each change of subscription. The resolved blocks of a page are cached by
`ShowPublicPage` under a key that carries the ids of the blocks it shows. So a change to the catalog or to a plan shows at the
next read and never waits for the minute. If the cache cannot be told after a save, the save stands, the failure is logged and the
old catalog can show for up to the hour. The only wait left is an HTTP cache in front of the API, which can hold
`GET /public-page` for the 60 seconds of its `Cache-Control`.

## The platform's switch for a workspace

The platform can turn one workspace's public page off, for instance when it shows what it should not. The switch is the table
`public_page_holds`: one row per workspace, with an optional reason the owner reads and who set it. A row means the page is off, no
row means the workspace's own choice and its plan decide. It has row-level security like any table with a `tenant_id`, and the
platform's read-only role can read it.

While it is off, a visitor gets the way in with `noindex`, as when the owner turns the page off, and the editor shows a notice with
the reason. The owner can still edit, save and publish, and the last published page shows again when the platform turns it on.

Only `Holds\HoldRows` writes the table. It works as the workspace (`RunAsTenant`) in one transaction under a lock named by the
workspace's canonical id, writes both trails, and tells `Holds\PageHolds` to forget. `PageHolds` is what the pages and the editor
ask: one read by primary key per request, as that workspace, with no cache of its own. The admin reads it through
`Holds\WorkspaceHolds`, a read across workspaces. Its two routes are in `platform`'s group, and the write has `throttle:platform`. A
new reason with the page already off is kept and the date stays.

## The admin's catalog

The admin chooses what every workspace may use, on the screen `/platform/public-page` of the admin's host (a menu entry in the
Administration section, with no permission: every super admin sees it). Two tables keep it, and each stores only what an admin
changed:

- `public_page_blocks`: a row for each block an admin changed (`type`, `enabled`, `required_feature`, `version`, who changed it).
  A block with no row follows its default: on for the kit's seven, off for the block of any other package. A block a later release of
  the kit adds shows up on with no migration, and a module's block shows up off until an admin turns it on.
- `public_page_options`: one row for the page itself (`required_feature`, `show_credit`, `version`). With no row the page asks for
  no feature and shows the credit.

`Catalog\CatalogRows` is the only writer of both tables.

`GET /platform/public-page` answers `{ blocks, options, features }`. Each block has `type`, `name`, `description`, `enabled`,
`requiredFeature`, `version` and `sample`, in the language of the request; `options` is `{ requiredFeature, showCredit, version }`;
`features` is the features of the plans to choose from, `{ slug, label }`. It reads the tables, never the cache.

`PATCH /platform/public-page` takes only what changed: `blocks` (each type once, with `enabled`, `requiredFeature`, and the
`version` that was read) and `options` (with its own `version`), at least one of the two. Every `requiredFeature` is sent, and
`null` means none. It is all or none, under one lock, and it answers the whole catalog like `GET`. It is limited by `throttle:platform`.

| Answer | When |
|---|---|
| 409 `public_page.catalog_changed` | A version sent is not the current one. `meta.currentVersions` is `{ blocks: { <type>: version }, options: version }` for what was sent, and nothing is written. |
| 422 `public_page.block_unknown` | A `type` that no package declares (`field` `blocks.<i>.type`). |
| 422 `public_page.feature_unknown` | A feature that no package declares (`field` `blocks.<i>.requiredFeature` or `options.requiredFeature`). |
| 422 `validation.*` | The body has the wrong shape, or a type is repeated. |

PublicPage registers the plan feature `public_page` ("Public page"). To sell the page, or one block, in some plans only, turn the
feature on in those plans in `/platform/plans` and ask for it here. No plan of the kit includes it, so nothing changes until the
catalog asks for it. A feature that no package declares any more makes its block (or the whole page) unavailable to everyone; the
screen shows it as gone, and saving that block needs another feature or none.

### Upgrading

**From the sections' release (v0.16):** run `php artisan migrate`; it creates three tables (`public_page_saved_blocks`,
`public_page_templates` and `public_page_platform_media`) and changes no existing row. The admin's catalog lists a new block, "Section", and it
is on by default, so every workspace may use it; to keep it from every workspace, turn it off in `/platform/public-page`. A block of
your own and its `kit:make-block` files keep working unchanged.

**From the release of several pages:** run `php artisan migrate`: the data migration turns every workspace's page into a site and keeps what was published as version 1. It
can run twice. A `max_document_bytes` you set in `backend/config/public_page.php` stays and now covers every page. A route of your
own at the root of the workspace's address goes in `reserved_slugs`, or a page could take its address.

A block that a module wrote by hand before the admin's catalog existed is off after the upgrade, since it is not one of the kit's.
Turn it on in `/platform/public-page`. The kit's seven stay on.

## The admin's ready-made blocks

The super admin builds ready-made sections with the editor a business uses, and publishes them for every workspace. They are in the
second tab of `/platform/public-page` ("Ready-made blocks"), after the blocks' own. Two tables keep them, and only their classes write them:

- `public_page_templates` (`Catalog\TemplateRows`): `name` and `description` by language, `data` (a section, checked by the same rules,
  with `link: page` not allowed since a template belongs to no site), `enabled`, `required_feature`, `position`, `version`. Its `key` is
  `platform_` and 12 characters, made once and never changed. The list is limited to `public_page.templates_max` (100).
- `public_page_platform_media` (`Media\PlatformMediaFiles`): the images of the platform, under `platform/public-page/<uuid>.<ext>` on the
  assets disk (see [Storage](../configuration/storage.md)). They are checked and shrunk like a workspace's. The platform's tables have no
  row-level security: there is no workspace, and only a super admin's routes touch them.

A template is on or off for every workspace and asks for a plan feature like a block does; a workspace sees it in "Add a block" under
"Ready-made", marked as outside its plan when the feature is missing. Using one copies its images into the workspace
(`tenants/<id>/public-page/`) and answers a section that names only the workspace's own images. Changing the order, the texts or the
section of a template changes nothing already on a page. Two admins saving at once: the second gets 409 `public_page.template_changed`.

## Configuration

`backend/packages/PublicPage/config/public_page.php`: `reads_per_minute` (3000), `max_pages` (10), `max_blocks` (30, per page), `max_document_bytes` (1048576, the whole site),
`versions_kept` (30), `former_slugs_kept` (20), `library_max` (50, the sections a workspace saves), `templates_max` (100, the admin's ready-made blocks), `reserved_slugs` (the first parts of the routes at the root),
`writes_per_minute` (120, limiter `public-page-write`, per member) and `media`: `max_bytes` (5242880), `max_side` (2400),
`uploads_per_minute` (20, limiter `public-page-media`, per member), `presign_ttl_minutes` (5) and `orphan_hours` (24).
`forms`: `min_seconds` (3), `token_hours` (24), `per_ip_per_minute` (5), `per_ip_per_day` (30), `starts_per_ip_per_minute` (30), `per_workspace_per_day` (300), `require_captcha` and `notice_every_minutes` (10); `inbox`: `keep_days` (180), `ip_keep_days` (30) and `per_page` (20).
`media_presign` and the forms' captcha (`PUBLIC_PAGE_FORMS_REQUIRE_CAPTCHA`) are the only ones read from the environment (`PUBLIC_PAGE_MEDIA_PRESIGN`, default `false`).

The read limit counts per workspace, not per visitor: the frontend's server reads for every visitor from one address, so an
address key would make them all share one count. Limit each visitor at the edge (Caddy, Cloudflare or your proxy).

## The demo

`db:seed` publishes a site of five pages for the workspace `demo`: the home page, with a block of every kind (the sections titled in English and Spanish, the branches block
with its map), and `/servicios`, `/nosotros`, `/precios` and `/contacto`, which the kit's ready-made sections fill (services, numbers, testimonials, pricing, hours and a call to action). Four pictures drawn with GD are stored on the assets
disk (run `php artisan assets:prepare-bucket` first, as for the logo). The demo's three branches (`Branches`' `DemoBranchesSeeder`)
have an address, a point near Tijuana and Monday to Saturday hours, so the map and "Open now" have something to show.

## Frontend

The `public-page` layer draws the root of a workspace's host. `frontend/app/pages/index.vue` asks core's `kit:workspace:home`
hook what to draw there; the layer's plugin answers with `PublicPageHome`, which draws the published page (core's
`WorkspaceHomeHeader`, the blocks, core's `WorkspaceHomeFooter`) or core's `WorkspaceGateway`. Without the layer, the root is
`WorkspaceGateway`.

- A site of pages: `frontend/app/pages/[slug].vue` (in the app, not the layer, because it reads the auth and tenancy stores) draws
  `/<slug>` through the same `kit:workspace:home` hook, which gives the component a `slug`; the layer's middleware loads that
  page (`GET /public-page/pages/{slug}`) on the server, answers 404 for a page that does not exist and 301 for an old address.
  The route says it is that page with `meta.workspacePage`, so the layer's middleware never takes another nested dynamic route of
  yours (`/blog/[id]`) for a page. A dynamic page at the **root** of a `pages/` folder (`[param].vue`) is another matter: it matches
  the same paths as `[slug].vue` and they collide, so the kit has no other one and `ReservedSlugsTest` fails if you add it. Core's
  `WorkspaceHomeHeader` gets `links` (the menu: "Home" and the pages in the menu, the current one marked with `aria-current="page"`),
  plain text links on the brand's row from `md` and large links inside the drawer on a phone.
- The page is loaded by the layer's middleware before it is drawn, on the server too, so its content is in the HTML search
  engines read. A visitor who chose no language the app speaks and whose browser names none gets the business's main language.
- The header (core's `WorkspaceHomeHeader`) is one row over a hairline: the logo and the name, the menu as text links (muted, the
  current page in the ink color with a 2px underline in the primary), and the language, "Client portal" and "Sign in" at the end. Below
  `md` the row keeps the logo and the name and a menu button that opens mood-ui's Drawer with the pages, the language and the ways in;
  Escape or a press beside it closes it and gives the focus back to the button. The tagline is in core's `WorkspaceHomeFooter`, under
  the year and the name; it stays in the page's SEO as before.
- A block's component is `app/components/blocks/PublicBlock<Type>.vue` (`image_text` is `PublicBlockImageText.vue`): it gets
  `data` (what the backend's `resolve()` answered) and `locale` (`{ current, fallback }`). `PublicPageBlocks` finds it by the
  file's name and draws it in a section of the page's width (`max-w-6xl`, the same padding for every block; `text`, `faq` and `contact` keep one reading
  width inside it, `max-w-3xl`); a block's own title is drawn by `PublicPageHeading`; a type with no component is skipped (the console says so while
  developing).
- Texts by language go through `textIn()`; formatted text through `PublicPageMarkdown` (an allowlist parser, never `v-html`);
  links through `safeHref()` (https, mailto, tel) and, when external, `EXTERNAL_LINK` (`target="_blank" rel="noopener noreferrer nofollow"`).
- "Open now" is worked out in the browser after the page mounts, on each branch's own clock (`branchToday()`).
- SEO (`usePublicPageSeo`): title, description, canonical (the workspace's root on the root domain), `og:image` (the first
  image, or the logo), JSON-LD (`LocalBusiness` per branch, or `Organization`, on the home page only), and `noindex` unless a page is published (a
  page turned off, or a workspace that published nothing).
- `robots.txt` of a workspace lets crawlers read its root and its published pages (`Allow: /$`, `Allow: /<slug>$` for each page,
  `Allow: /_nuxt/` for its scripts and styles, `Disallow: /`) and names its sitemap. The layer's Nitro plugin answers the
  `kit:workspace:pages` hook with `GET /public-page/pages`; without an answer, the root alone, as before.

### The editor

The editor is the screen `/dashboard/public-page` (the layer's `pages/dashboard/public-page.vue`). It needs `public_page.view`; whoever also has
`public_page.manage` can change things, and whoever only has `view` sees everything read-only, with no way to add, move, hide or delete.
On a wide screen (from 1024 px) it has two columns: the page's settings and the list of blocks on the left (the form of one block takes
the place of both while it is open), and the preview on the right. On a narrower one the same two sides are the tabs "Edit" and
"Preview", and the form that was open stays open when the window crosses the breakpoint. The header says the page's state and has
"View page", "Discard changes" and "Publish". There is no save bar.

**The site and its pages.** Under the header sits a toolbar: a select to pick which page is being edited (a hidden one says so),
"Pages" and "History". "Pages" opens a drawer that lists the pages with their address and what sets them apart (home, hidden, not in
the menu), moves and deletes them (never the home page) and adds one; a new page takes its address from its name, free on the site and
never a reserved one, and the page's settings card can change it, its names by language, its SEO and its menu and hidden switches.
"History" opens a drawer with the kept versions: "View" draws one in the preview under a banner with "Back to the draft", and
"Restore" asks and makes it the draft. Whoever may only look sees these controls disabled. The blocks, the form, the preview and the
publish flow work on the page being edited; publishing publishes the whole site and the problems dialog names the page of each one.

**The form of a block comes from its fields.** The editor asks `GET /public-page/blocks` for each block's fields and draws the form from
them. Every field type of the backend (`text`, `richText`, `media`, `mediaList`, `url`, `enum`, `bool`, `branchPicker`, `repeater`,
`phone`, `email`) has its input in `utils/field-form.ts`, so a block that a module registers needs no form of its own: its fields are
enough. A text field is drawn once per language, behind a tab for each, and a tab says how many of its texts are still empty while another
language has them. A repeater item gets its own number, so the buttons that remove them can be told apart by a screen reader.

**The draft saves itself.** `useDraftAutosave` waits one second after the last change, sends one save at a time (a change typed while one
travels goes in the next one) and sends the version the editor holds. Two answers stop it. A 409 means someone else saved first: nothing of
theirs was overwritten, a dialog that cannot be closed offers to load their version, and what was typed since is not saved. A 422 means the
document was refused: the message shows above the form, the block it is about gets an "Has an error" badge in the list and its form shows the
message under the field (by the block's position in the document that was sent), and the draft waits for the next change. Any other failure is a toast and the
change waits for the next try. Leaving the page, in the app or by closing the tab, saves what is pending first and warns only about what
could not be saved.

**The preview is a page of the app, in a frame.** The frame holds `/public-page/preview`, drawn by the browser (it needs the session) and
out of search engines. It is the only page of the app that may be framed, and only by its own origin: its route rule sends
`X-Frame-Options: SAMEORIGIN`, and core's Content Security Policy then says `frame-ancestors 'self'` for it, so the header and the policy
agree. Every other page keeps `DENY` and `frame-ancestors 'none'`, and the pages of a workspace carry `frame-src 'self'` so the editor can
hold it (the admin's host does not, and core's security headers plugin forces `X-Frame-Options: DENY` there whatever a route rule says). The editor posts the page to the frame, as plain data, on every change (with the id of the block whose form is open) and when the frame says it is
ready; the frame draws it the way a visitor would see it, minus the client portal, and its links go nowhere. When the open block changes, the frame scrolls that block into view (smoothly, or at once under reduced motion), never on an update of the same block. Its header's language select, ways
in and menu are inert (`preview` on core's `WorkspaceHomeHeader` and `WorkspaceGateway`), so using them cannot save a language on the signed-in
person; the blocks stay interactive. Both sides take a message only
if it names this conversation, comes from this origin and comes from the one window expected (the frame, or its parent): another page
that managed to open the editor or the preview cannot feed it a page. A message is read without trusting its shape and drawn with Vue's
interpolation only. Opened on its own, the preview loads the draft itself.

Some fields show in the preview as they are typed (texts, rich texts, choices and switches); the rest (images, links, phones, the
branches a block lists) show when the save comes back, because the backend resolves them (`resolve()`). A block added since the last save
appears once that save returns.

**Publishing.** The panel is read-only while a publication or a discard travels. Whatever was typed before the answer comes back stays on the new
version and is saved by the next autosave. "Publish" first saves what is pending. A block that is shown and not finished stops it: a dialog lists the blocks (by
name and position) and offers only "Back". A text written in one language and missing in another does not stop it: the dialog lists each
place ("Missing in English: Frequent questions, block 2, Question 2") and offers "Back" and "Publish anyway". A conflict found while
publishing goes to the same dialog as the autosave's. "Discard changes" asks first, says what it does (the draft goes back to what is
published, or is left empty if nothing was ever published) and saves what is pending before it asks.

**What mood-ui lacks here.** The list of blocks reorders with a handle of its own, by pointer and by the arrow keys; see
[Known gaps in mood-ui](../frontend.md#known-gaps-in-mood-ui).

**Tests.** The unit tests are in `frontend/layers/public-page/tests` and use the fixtures in `tests/fixtures/editor.ts`. The end-to-end
spec is `frontend/tests/e2e/public-page-editor.spec.ts`; its stub (`tests/e2e/support/stub-public-page-editor.ts`) answers from the same
fixtures and keeps nothing between requests, and the workspace `clash` is the one whose saves always meet a newer version. The preview's
framing headers are checked in `tests/e2e/security.spec.ts`. The sections, the ready-made blocks and the library have their own
stubs (`stub-public-page-library.ts`, `stub-public-page-templates.ts`) and specs in the same three files (`public-page.spec.ts` for the
workspace `taller`, `public-page-editor.spec.ts` and `platform-public-page.spec.ts`).

**The plan shows in the list and in the dialog.** `GET /public-page/blocks` says for each block whether the workspace may use it
(`allowed`) and why not (`unavailable`). A block that is not allowed stays in the draft and its duplicate button is disabled. Its row says
"Not in your plan" for `plan` and "Not available" for `off`; in "Add a block" its card is disabled and says "Available in another plan"
for `plan` and "Not available right now" for `off`; its form's banner links to the subscription only for `plan`. When the page itself is not in the plan
(`meta.pageAllowed` is false) a warning above the editor says so. It has two cases, told by `meta.pageUnavailable`: with `plan` it links to the subscription; with `off`, the platform turned the page off for this workspace, it says that, shows the reason the admin wrote when there is one, and has no link, since a subscription would not fix it. In both the owner keeps editing, saving and publishing. Every card of "Add a block" carries the
block's thumbnail (see below). If a save is refused with `public_page.block_not_available` (the admin turned the block off, or the plan
changed, while the editor was open), the editor reads the catalog again so the lists match the platform.

### Sections in the editor

`PublicBlockComposed` draws a section from what `resolve()` answered: a grid whose columns take their span from a container query, so a
phone, a tablet and a computer are told by the width of the block and not of the window (that is why a thumbnail, the editor's
preview and the page agree), and one `ComposedElement<Type>` component for each kind of element. A kind of element that has no
component, or an icon that is not in the list, draws nothing. Every link goes through `composedHref` once more before it is drawn, and a
video's cover loads nothing until it is clicked; the iframe is built only from a player address the component recognises.

The editor builds a section with a form and not with a canvas: the block's form shows the section's own settings (the columns as one of
the nine proportions, the space between them and their vertical alignment), then each column (its width, place and a "hide" switch on each
device, and its elements) and "Add element". Each element has a row with edit, up, down, move to another column, duplicate and delete; its form
is a page of its own with "Back to the section", and a long list (the items of a list with icons) moves with buttons too. Every move is announced
politely to a screen reader ("Se movió Título a la posición 2 de 3" in Spanish) and the focus stays on the element's edit button, or goes to the
neighbour's when the element is deleted. The pieces are pure functions in `utils/composed-document.ts` (add, move, duplicate, change a width,
a place or a preset: each answers the very section it got when the change would break the grid), so a delivery that drags and resizes on the page
reuses them. Images, and the pages a link may lead to, come from the place the editor is mounted in (`provideComposedHost`/`useComposedHost`):
the dashboard gives the workspace's, and the admin's template page the platform's, with no pages.

"Add a block" has three tabs: **Blocks** (the catalog, as before), **Ready-made** (the kit's and the admin's templates) and **Yours** (the library). A
block row of a section has "Save to my blocks", and the toolbar has "My blocks", a drawer with the saved sections, their rename and
delete, and a hint that says to insert them from "Add a block", under "Yours". Whoever may only look sees them disabled.

### Editing on the page

The owner edits the page on the page. The preview is a frame of the same origin (the preview page), so the page is drawn at the real
width of a computer (1280), a tablet (834) or a phone (390), the editor's CSS never leaks into it and the frame never writes: what it
does is propose. Inside it `PublicPageCanvas` wraps the drawn page while the editor says editing is on; for a visitor it does not exist.

**What the owner can do.**

- Select. A click selects the element, a click on the empty part of a column the column, a click on the empty part of a section the
  section, with a 2 px outline in the primary color and a small label that names it. The panel follows (the section's form, with the
  column or the element open) and shows breadcrumbs, Page > Section > Column > Element; each crumb selects its level. Esc climbs one level.
- The floating toolbar: select the parent, type, change the image, duplicate, delete and settings. A button's label is typed in a text
  field of the toolbar and not on the button (a contenteditable inside a button loses the caret and the Space key).
- Type. A double click (or Enter) on a title, a text, a number or a list item makes it editable where it is. Plain fields (titles,
  labels, numbers, the items of a list): Enter ends, a new line becomes a space. Rich fields (the body of a text): Enter makes a paragraph,
  Cmd or Ctrl and Enter (or Esc) ends, Cmd or Ctrl and B and I make bold and italics, and the text is written back as the page's
  Markdown (`**bold**`, `*italics*`). What is typed goes to the language being edited, which a select over the preview chooses (shown
  when the site has two languages or more) and the block form's language tabs follow. Paste is always plain text.
- Change an image: the toolbar's button, Enter on the image, or a double click on it opens the editor's file chooser, uploads and
  writes the picture in one step. Where the browser does not give the frame's click a user activation the element's form opens instead.
- Devices: Computer, Tablet and Phone tabs over the preview. A frame wider than the panel is shrunk to it.
- Undo and redo: two buttons in the toolbar and the keys. The history keeps 100 steps; changes to the same field and language within
  500 ms are one step (a burst of typing is one), whether typed on the page or in the panel. A step remembers the page it was made on and
  undo goes back to it. Every undo is a change, so it is autosaved a second later.
- Copy, cut, paste, duplicate and delete elements and sections, with new ids. Delete of a section asks, as the block list does; cut
  does not (it is on the clipboard, and undo brings it back).

**Keys.** Cmd or Ctrl (both are accepted):

| Key | What it does |
|---|---|
| Z / Shift+Z or Ctrl+Y | Undo / redo |
| C, X, V | Copy, cut, paste (inside the app only) |
| D | Duplicate |
| Delete or Backspace | Delete |
| Esc | Select the parent (the page, at the top); end typing |
| Up and Down | The previous or next thing of the same level |
| Left and Right | The previous or next column (from an element, the neighbour column's first element) |
| Enter | Go in: section, first column, first element, then type, replace the image or open the panel |
| Tab / Shift+Tab | From a selected node to its toolbar, and back |

In the editor's own document they apply unless the focus is in a text field, a `contenteditable` or a dialog; in the frame the canvas
forwards them as commands. A key that was handled is `preventDefault`ed and the other listener skips it. Someone who may only look
selects, sees the outline and the crumbs, opens the settings read-only and copies; everything else is disabled and its key does nothing.
A selection made on the page leaves the focus on the page, so the keys keep working; only one made in the panel moves the focus
into the panel's form.

**The protocol, version 2.** Every message is `{channel: "mood-kit:public-page-preview", v: 2, kind, ...}`. A message without `v` is
version 1 and only `ready` and `view` are read from it. Each side reads only the kinds of the other side; anything else is dropped.

| From | Kind | Body | The receiver |
|---|---|---|---|
| editor | `view` | `view` (the shape of `GET /public-page`), `focus` | Draws it, reusing the blocks that did not change |
| editor | `select` | `path` (or null), `reveal`, `seq` (optional) | Outlines it, focuses its node, scrolls it into view when asked. `seq` is the number of the canvas's proposal it answers: the canvas leaves out an answer older than its last proposal (a held arrow key proposes faster than the editor answers); the panel's own selections carry none and always win |
| editor | `device` | `desktop`, `tablet` or `mobile` | Keeps it |
| editor | `editing` | `{enabled, readonly, locale, scale}` | Turns the canvas on or off, read-only, the language it draws and types in, and how much the editor shrinks the frame (`scale`, 0.1 to 1, optional): the toolbar and the chip are drawn over it at full size |
| canvas | `ready` | | The editor posts `view`, `select`, `device` and `editing` again |
| canvas | `selected` | `path` or null, `seq` (optional) | The editor selects it if it is on the page, and answers with the same `seq` |
| canvas | `text` | `path`, `locale`, `value` (at most 5 000 characters) | The editor writes it if the field is allowed |
| canvas | `image` | `path` of an element | The editor opens its file chooser for that image |
| canvas | `command` | `name` (`undo`, `redo`, `copy`, `cut`, `paste`, `duplicate`, `delete`, `settings`), `path` or null | The editor runs it |

A path is made of ids and never of places: a block, a column of a block or an element of a column; a text is `{blockId, elementId,
field}` with the field in a list (`text`, `body`, `label`, `value`, `items.N.text`, or a field the block's definition names). Both sides
check the origin, the window that sent it, the channel, the version and the shape of each message (`fromExpected`, then a reader that
trusts nothing), and the editor checks every path and field against the draft before it writes: the frame proposes and the editor
disposes. A refused proposal changes nothing and is announced to a screen reader. No text of a message becomes markup: it is written
into data and drawn by Vue's interpolation and the page's Markdown renderer. The server needs nothing new: the canvas sends what a save
could already send, and `CanvasWritesTest` proves the server refuses what the canvas must never send.

**The clipboard** lives in the app and not in the system's: `localStorage["mood-kit:public-page-clipboard"]`, a JSON of
`{channel: "mood-kit:public-page-clip", v: 1, kind: "element" | "section", ...}`. Cmd+C while typing must copy text natively, and a
system clipboard would let any page put something in the editor. What is read from it is never trusted: the JSON is parsed in a `try`,
the channel and version are checked, only the known keys of each element, column and section are kept (the lists mirror the PHP
contract, `ComposedElementsContractTest`), a media that is not the site's becomes none, and every id is made new. Paste goes after the
selected element, at the end of the selected column or section, or at the end of the page; it is refused with a sentence when
there is nowhere for it to go or the page is full.

**Limits.** What is typed is cut at the server's limits (the page says so under the text). A rich text with a list or a link in it is
edited in the panel. A backslash before `\`, `*`, `[` or `-` makes it the character itself, in the page's parser and in `SafeMarkdown` alike (an escaped `[` opens no link), and what is typed in the page is written with them, so a literal asterisk, bracket or leading dash stays literal; typing `*` pairs by hand in the panel still formats. A FAQ's answers, the
questions of an accordion, the gallery's captions and the contact links are not typed on the page. The page's links and gallery do not
fire while editing.

**Arranging the page.** Everything below is a proposal of the canvas that the editor checks against the draft and writes as one step
of the history; nothing is written while a gesture goes on.

- Dragging. With a mouse or a pen, the selected element or section is pressed and dragged once the pointer moved 6 px (a click stays
  a click, and a double click still types); with a finger, only the toolbar's move handle drags, because a finger on the page scrolls
  it. A line shows where the piece lands (a bar between things, a dashed box for an empty column) and a chip names it. A column is
  dragged by its handle. Esc, a lost pointer or the frame losing focus give the drag up with nothing written. Near the top or bottom
  of the frame the page scrolls on its own. The handle never takes the pointer before it is a drag.
- Refusals. A column with twelve elements, a section over 32 KB (measured as PHP's `json_encode` does) and a page with as many blocks as
  it can hold refuse the drop: the column is outlined in the danger color with its sentence, it is announced, and nothing changes.
- Keys. Alt and the arrows move the selection within its level (an element up or down its column, a section up or down the page, a
  column left or right); Alt and Shift cross columns and sections. Each move is announced ("Element moved to column 1, place 2 of 3.").
- Stretching. Selecting a section or a column shows a divider between each two neighbours on a computer (the pair keeps its sum, each
  at least two twelfths) and, on a tablet or a phone, each column's own right edge (width 4 to 12 on a tablet, 6 to 12 on a phone;
  columns wrap). The divider is a focusable `role="separator"`: arrows change it by one twelfth, Home and End go to the ends, and
  presses within 500 ms are one step to undo. A chip shows the widths while it is dragged.
- Each device's own. What the toolbar and the dividers change belongs to the device the section draws now (its container's width: a
  tablet from 600 px, a computer from 900), which is the frame's device unless the theme's narrow width makes a computer draw a
  tablet's grid; the section's chip says which. A column can be hidden on a tablet or a phone (never the last one shown), a hidden
  column is not drawn, and the section's toolbar lists the columns hidden there ("Hidden here (n)") to show them again. A column
  dropped on a tablet or a phone is inserted at that place in that device's own order, shifting the others; the panel's place select
  swaps two columns instead. Both are intended.
- An image. A handle on the image's moving edge sets its width (25 to 100, in fives; arrows move it by five), the toolbar has menus for
  its proportion and fit, and a focal mode puts a dot on it, dragged or moved with arrows (Shift for ten). In the panel the two focal
  sliders have a picker above them (the picture with the dot), also used by a block's appearance.
- Alignment, spacing above and below, size and level of a text, a column's vertical alignment and a section's gap are menus of the
  toolbar; a value equal to the current one is no step.

The protocol gains three kinds from the canvas: `move` (`what`, `to`: an element to a place of a column, a block before another, a
column to a place on a device), `resize` (`path` of a column, `device`, `span` 1 to 12) and `adjust` (`path`, `field`, `value`; only a
closed list: the choice, slider and focal controls of an element, a column's `valign` and `hidden.tablet`/`hidden.mobile`, a section's
`layout.gap` and `layout.valign`, never a text, a link, an image or a list). The editor checks the limits (twelve per column, 32 KB,
the minimums) and refuses with a sentence.

**Performance.** The layout is measured once when a drag begins; `pointermove` only stores a point and asks for a frame; no `view` and
no write happens during a gesture. On the largest site the limits allow (31 sections) the autosave's body is 1.01 MB of JSON and a
copy of the site takes 2.8 ms, and finding a drop's target stays well under a frame (`canvasPerformance.test.ts`). Patches were not
needed (spec 12.2): a save still sends the whole site.

`sectionBytes` mirrors PHP's default `json_encode` flags; if the backend encodes with others, the contract test compares the number and
would not notice.

**The admin's template editor** uses the same canvas, drawn inline over the one section of the template, with the platform's images, its
own undo and redo (Cancel clears the history), and the same keys. Duplicating, deleting, cutting and pasting a section are refused
there: there is only one.

**Tests.** `previewProtocol.test.ts` (every message has a reader and a sample), `canvasDispatch.test.ts`, `inlineText.test.ts`,
`inlineTyping.test.ts`, `canvasClipboard.test.ts`, `editHistory.test.ts` and the rest of the `canvas*` and `inline*` files, in the layer;
`CanvasWritesTest` in the package; and, end to end, `public-page-canvas-drag.spec.ts` and `public-page-canvas-touch.spec.ts` (workspaces `lienzo` and `lleno`), `public-page-canvas.spec.ts` (workspace `lienzo`, whose stub is
`support/stub-public-page-canvas.ts`) and `platform-public-page-canvas.spec.ts`. The end-to-end specs let the clock run: the visual fixture
freezes it, and with a frozen clock Vue drops the second handler of an event.

**Upgrading.** There is nothing to run. `PublicPageEditable` is optional: a block of yours without it is edited in the panel.

### The admin's ready-made blocks (screens)

The admin's catalog has two tabs kept in the address (`?tab=templates`): "Blocks" and "Ready-made blocks". The second lists the templates in their order
(thumbnail, name, what it is for, on or off, the feature it asks for) with edit, up, down and delete after asking, and "New ready-made block".
`/platform/public-page/templates/<id>` (or `new`) is the page of one: its name and description by language (tabs), whether businesses see
it and its plan feature, the section editor of a business with the platform's images and no pages, and the section as a page draws it on a
computer, a tablet and a phone, shrunk to fit (the same component and container queries, with no frame, since the admin's host frames nothing).
It saves from the action bar. A save that meets someone else's change (409) reads the template again and says so.

### Thumbnails

`PublicPageBlockThumbnail` draws a block the way a visitor would see it, small. It takes the block's `type` and the `sample` the API
resolved for it (`GET /public-page/blocks` and `GET /platform/public-page` both send one) and draws the block's own component through
`PublicPageBlocks`, so a block a module adds gets its thumbnail with no code of its own. The component is drawn at 1024 px wide inside a
box with a 16 to 10 ratio and shrunk with a CSS `transform` (`usePreviewScale` reads the width the box really has), so the block keeps the
layout of a desktop page whatever the card's width. The thumbnail is `inert` and `aria-hidden`: nothing in it can be focused or clicked,
and a screen reader reads the card's name and description instead. It is not an iframe on purpose: a frame would need a page, a message
channel and a second hydration for every card, and the block is already a component that takes plain data. A sample's pictures are `data:`
URLs, so drawing a thumbnail makes no request. A block with no sample shows a short "No preview" text.

### The workspace's switch in the panel

On a workspace's page in the admin's panel (Summary tab) the layer adds a "Public page" card through core's `kit:platform:workspace-sections`
(`PublicPageWorkspaceSection`, from the plugin `public-page-workspace-section.ts`). It says whether the page is on or off and, when it is
off, since when and why. "Turn the page off" opens `PublicPageHoldDialog`, which has a reason the owner will read, optional, up to 500
characters, and two actions, Cancel and "Turn the page off"; "Turn the page on" asks to confirm and then writes. `useWorkspacePageHold` reads
the switch when the card mounts (and again if the workspace id changes), takes what the API answers after a change, tells the page that
something changed so it reads the activity again, and reads the switch again after a refusal.

### The admin's catalog

The screen `/platform/public-page` belongs to this layer but uses the `platform` layout and the admin's session: it is the admin who
decides which blocks the businesses may use. It is in the admin's menu (see [Platform](platform.md#the-admins-menu)) and answers 404 on a
workspace's host. It has two parts.

- **The page's options.** The plan feature the public page needs (none means every plan) and whether the foot shows "Made with" the
  platform's name.
- **One card per block**, in the registry's order: the block's thumbnail, its name and description, a switch (on or off for every
  workspace) and the plan feature it needs. A feature that no package declares any more stays selectable and is labelled "no longer
  exists", so the admin sees what is saved and can change it.

Nothing is saved when a control changes. `usePublicPageCatalog` keeps a draft of each block and of the options (only what the admin
touched), every one a field of the page's change set, so the action bar and the dots next to a card's name show what is pending. Save
sends only what changed, each block and the options with the version it was read at (`PATCH /platform/public-page`); the answer replaces
the catalog and drops the drafts. If someone else saved first (409 `public_page.catalog_changed`) the page reads the catalog again and
drops the drafts, so the admin sees the new state before deciding again. The drafts and the body live in `utils/catalog-drafts.ts` and
`utils/catalog-payload.ts`.
