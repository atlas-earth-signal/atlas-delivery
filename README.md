# earth-signal-delivery

災害情報の速報カード画像生成と通知配信のライブラリです。
地震の震度分布図を含む速報カード、Discord向け埋め込み・ライブ投稿、
Webhook配信、承認・ダイジェスト集約を提供します。

## 使い方

```sh
npm install @atlas-earth-signal/earth-signal-delivery
```

カード画像のQAは `npm run flash-qa:check` と
`npm run embed-qa:check` で実行できます。

## 開発

```sh
npm ci
npm run verify
```

Node.js 22 以上が必要です。ライセンスは MIT です。
