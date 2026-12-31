# earth-signal-delivery

[日本語](README.md) | [English](README.en.md)

A library for generating disaster-information alert card images and
delivering notifications. It provides alert cards including earthquake
intensity distribution maps, Discord embeds and live posts, webhook
delivery, and approval / digest aggregation.

## Quick start

```sh
npm install @atlas-earth-signal/earth-signal-delivery
```

Card image QA can be run with `npm run flash-qa:check` and
`npm run embed-qa:check`.

## Configuration

Defaults are on the safe side: real delivery and image attachment do
not happen until explicitly enabled. Settings come from core's
`AtlasConfig` (environment variables are read on that side).

| Setting | Environment variable | Default | Description |
| --- | --- | --- | --- |
| `deliveryMode` | `ATLAS_DELIVERY_MODE` | `dry-run` | Records decisions without sending. Real delivery requires explicitly setting `live` and configuring a destination (webhook / bot) |
| `flashImageAttach` | `ATLAS_FLASH_IMAGE_ATTACH` | off | Alert image attachment. All 34 kinds (`FLASH_IMAGE_KINDS`) are eligible, but attachment itself is disabled by default |
| `flashImagePng` | `ATLAS_FLASH_IMAGE_PNG` | `auto` | Tries PNG conversion and falls back to attaching SVG when that is not possible. With `off`, always SVG |
| `flashFontPath` | `ATLAS_FLASH_FONT_PATH` | unset | CJK font file/directory used for PNG conversion. When unset, system fonts are searched |

- Image attachment applies to event jobs only; digest jobs never get
  images attached.
- PNG conversion needs the optional dependency `@resvg/resvg-js` and a
  CJK font. If either is missing, it falls back to SVG; if image
  generation itself fails, delivery continues text-only (delivery does
  not stop).
- In dry-run, jobs are recorded as `dry-run` and are not sent. Jobs
  already consumed in dry-run are not resent after switching to live.

See [docs/known-limitations.md](docs/known-limitations.en.md) for known
limitations, and [docs/self-hosted-tiles.md](docs/self-hosted-tiles.en.md)
for serving map tiles yourself.

## Development

```sh
npm ci
npm run verify
```

Node.js 22 or later is required.

Dependency updates and rollback: see [docs/dependencies.md](docs/dependencies.en.md).

## License

MIT License (see `LICENSE`). Third-party licenses are listed in
`THIRD_PARTY_LICENSES.md`.
