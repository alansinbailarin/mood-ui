# Feature pictures and clips of the Mood Kit landing

Each card of `/nuxt-saas-boilerplate` shows the product in a frame. The files here are named after the card's `id` in
`utils/kit-config.ts` (`KIT_CARDS`): `tenancy`, `signin`, `payments`, `commands`, `agent`, `tours`, `domains`, `admin`,
`roles`, `public`, `branches`, `ai`.

| File | What it is |
| --- | --- |
| `<id>.jpg` | The picture in English, and the poster of the English clip |
| `<id>.es.jpg` | The picture in Spanish |
| `<id>.webm`, `<id>.mp4` | The English clip |
| `<id>.es.webm`, `<id>.es.mp4` | The Spanish clip |

`agent` is `englishOnly`: the command it shows prints English, so it has no `.es` files.

## Pictures

- 16:10, 1600 by 1000, JPEG, at most 300 KB each.
- A real capture of the kit at device scale 2 in the light theme, cropped to the feature, with the same data in both
  languages.

## Clips

- 16:10, 1600 by 1000, at most 1.5 MB each.
- Silent, 6 to 10 seconds, and a seamless loop: the last frame leads back into the first.
- Two encodings of each: WebM (VP9) and MP4 (H.264, `+faststart`).
- Their first frame matches the picture, which is the poster until the clip plays.

To turn a clip on, add its `id` to `KIT_FEATURE_VIDEOS` in `utils/kit-config.ts` once its files are here (both languages
unless the card is `englishOnly`). The landing then plays it, muted and looping, when the card comes near the screen, and
pauses it when it leaves. People who ask their system for less motion keep seeing the picture.
