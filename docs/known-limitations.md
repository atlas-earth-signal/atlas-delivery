# Known limitations (delivery)

[English](known-limitations.md) | [日本語](known-limitations.ja.md)

Known limitations around alert card rendering and notification
delivery.

## Alert cards

- Per-station intensity cells are not drawn, because the ingestion side
  does not carry structured per-station intensity. Prefectures are
  colored only when the source provides per-area intensity in
  `metadata.intensityAreas`.
- Values shown on cards (typhoon wind speeds, river reference water
  levels, dam storage, and so on) use only values that actually exist
  in `metadata`. Missing items are omitted, never estimated. When a
  dam's outflow is unknown, the card says "放流状況不明" (discharge
  status unknown) rather than "放流なし" (no discharge).
- Outage cards render the municipality list and service-area totals
  passed in `metadata.outageMunicipalities` / `metadata.outageScope`.
  Aggregating outage events from the same operator into that metadata
  is the caller's responsibility; the sender does not aggregate.

## Image attachment

- All 34 kinds are eligible for attachment, but attachment itself is
  disabled by default (`flashImageAttach` /
  `ATLAS_FLASH_IMAGE_ATTACH`).
- Image attachment applies to event jobs only, not digest jobs.
- PNG conversion needs the optional dependency `@resvg/resvg-js` and a
  CJK font. If either is missing, SVG is attached instead. If image
  generation fails, delivery continues text-only.

## Delivery

- The default delivery mode is dry-run (`deliveryMode` /
  `ATLAS_DELIVERY_MODE`). Jobs consumed in dry-run are not resent after
  switching to live.
