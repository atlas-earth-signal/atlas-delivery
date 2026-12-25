# earth-signal-delivery

[English](README.md) | [日本語](README.ja.md)

災害情報の速報カード画像生成と通知配信のライブラリです。地震の震度分布図を含む速報カード、Discord向け埋め込み・ライブ投稿、Webhook配信、承認・ダイジェスト集約を提供します。

## クイックスタート

```sh
npm install @atlas-earth-signal/earth-signal-delivery
```

カード画像のQAは `npm run flash-qa:check` と `npm run embed-qa:check` で実行できます。

## 設定

安全側の既定値になっています。実配信と画像添付は明示的に有効化するまで行われません。設定は core の `AtlasConfig`（環境変数はその読み込み側）で指定します。

| 設定 | 環境変数 | 既定値 | 内容 |
| --- | --- | --- | --- |
| `deliveryMode` | `ATLAS_DELIVERY_MODE` | `dry-run` | 送信せず判定だけを記録します。実配信は `live` を明示し、配信先（Webhook / Bot）の設定が必要です |
| `flashImageAttach` | `ATLAS_FLASH_IMAGE_ATTACH` | off | 速報画像の添付。対象は全34種別（`FLASH_IMAGE_KINDS`）ですが、添付自体は既定で無効です |
| `flashImagePng` | `ATLAS_FLASH_IMAGE_PNG` | `auto` | PNG化を試み、できない場合はSVGを添付します。`off` では常にSVGです |
| `flashFontPath` | `ATLAS_FLASH_FONT_PATH` | 未設定 | PNG化に使うCJKフォントのファイル／ディレクトリ。未設定時はシステムフォントを探索します |

- 画像添付はイベントジョブのみが対象で、ダイジェストジョブには画像を添付しません。
- PNG化には任意依存 `@resvg/resvg-js` とCJKフォントが必要です。どちらかが無い場合はSVGへフォールバックし、画像生成自体に失敗した場合はテキストのみで配信を続けます（配信は止めません）。
- dry-run ではジョブは `dry-run` として記録され、送信されません。後から live に切り替えても、dry-run で消化済みのジョブは再送されません。

既知の制限は [docs/known-limitations.ja.md](docs/known-limitations.ja.md)、地図タイルの自前配信は [docs/self-hosted-tiles.ja.md](docs/self-hosted-tiles.ja.md) を参照してください。

## 開発・テスト

```sh
npm ci
npm run verify
```

Node.js 22 以上が必要です。

依存関係の更新・戻し手順は [docs/dependencies.ja.md](docs/dependencies.ja.md) を参照してください。

## ライセンス

MIT License（`LICENSE` 参照）。第三者ライセンスは `THIRD_PARTY_LICENSES.md` に記載しています。
