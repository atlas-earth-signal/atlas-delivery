# 既知の制限（delivery）

[English](known-limitations.md) | [日本語](known-limitations.ja.md)

速報カード描画と通知配信に関する既知の制限です。

## 速報カード

- 観測点ごとの震度セルは描画しません。取り込み側が構造化された観測点震度を持たないためです。都道府県が色付けされるのは、出典が `metadata.intensityAreas` に地域別震度を提供する場合のみです。
- カードに載せる諸元（台風の風速、河川の基準水位、ダムの貯水量など）は `metadata` に実在する値だけを使います。値が無い項目は省略し、推定で補いません。ダムの放流量が不明な場合は「放流なし」とは表示せず「放流状況不明」とします。
- 停電カードは `metadata.outageMunicipalities` / `metadata.outageScope` に渡された市区町村一覧と管内集計を描画します。同じ事業者の停電イベントを集約してこの metadata を作るのは呼び出し側の責務で、配信側（sender）は集約を行いません。

## 画像添付

- 添付対象は全34種別ですが、添付自体は既定で無効です（`flashImageAttach` / `ATLAS_FLASH_IMAGE_ATTACH`）。
- 画像添付はイベントジョブのみで、ダイジェストジョブには添付しません。
- PNG化には任意依存 `@resvg/resvg-js` とCJKフォントが必要です。どちらかが無い場合はSVGを添付します。画像生成に失敗した場合はテキストのみで配信を続けます。

## 配信

- 配信モードの既定は dry-run です（`deliveryMode` / `ATLAS_DELIVERY_MODE`）。dry-run で消化済みのジョブは、後から live に切り替えても再送されません。
