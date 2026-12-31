# Changelog

## [Unreleased]

- ドキュメントを日本語正本へ統一した: `docs/dependencies.md`・`docs/known-limitations.md`・`docs/self-hosted-tiles.md` は日本語版を正本ファイル名、英語版を `.en.md` とし、言語切替・参照リンクを更新した（旧 `.ja.md` は廃止）

### Changed

- 📌 READMEを日本語正本に統一した（日本語を `README.md`、英語を `README.en.md` とし、相互リンクと参照を更新）。

- Pin dependencies with `package-lock.json`, switch CI/publish to
  `npm ci`, add Dependabot (weekly, minor/patch grouped) and a CI
  dependency audit guarded by a lockfile-size check, plus dependency
  update/rollback docs. Override `tmp` to `^0.2.7` so the audit
  passes at the high severity level.
- Document safe defaults (dry-run delivery, flash image attachment
  off by default for all 34 kinds, PNG/SVG fallback) and add
  `docs/known-limitations.md`.
- Outage card: prefer the aggregated `change` over `status`
  (`active`/`resolved`), keep `change: 'unknown'` as unknown instead
  of re-deriving it from household counts, read
  `outageScope.companyName` / `outageScope.reportedAt`, and raise the
  municipality cap to 500 to match the aggregator so the
  "ほか○市区町村" count is not understated.
- Typhoon, river, and dam cards now surface their metadata
  (typhoon name/number and max/gust wind, station/river names and
  flood-danger level, dam name/river, storage level, inflow and
  outflow) in the primary metric or fact chips.
- Dam discharge is no longer asserted as "放流なし" when the outflow
  is unknown (`discharging: false` with no outflow now renders as
  "放流状況不明").
- Flash QA normal cases for typhoon, river, dam, and power outage
  now carry representative metadata.

## 0.1.0

- Initial release.
