# 地図タイルの自前配信（オフライン／LAN）

[English](self-hosted-tiles.md) | [日本語](self-hosted-tiles.ja.md)

ATLASは地図タイルを自前で配信できるため、コンソールの地図は外部のタイル提供元へ接続しなくても動きます。オフラインやLAN内での利用、提供元の規約が運用に合わない場合に使えます。タイルデータはATLASに同梱されていません（容量とライセンスのため）。ライセンス上利用できる出典からタイルを生成または入手し、ATLASへ指定してください。

## 設定

```sh
# XYZタイルのディレクトリ、または単一の .mbtiles ファイル:
ATLAS_MAP_TILE_SOURCE=/srv/atlas/tiles        # または /srv/atlas/japan.mbtiles
# 地図に表示する帰属表示（多くのデータライセンスで必須）。
# 設定するとMBTilesメタデータの帰属表示を上書きします。
ATLAS_MAP_TILE_SOURCE_ATTRIBUTION="© OpenStreetMap contributors"
```

`ATLAS_MAP_TILE_SOURCE` を設定すると、コンソール地図に「自前ホスト（オフライン）」レイヤーが現れて既定レイヤーになります（`ATLAS_MAP_TILE_LAYER` で明示的に別レイヤーを選んだ場合を除く）。タイルは `GET /tiles/{z}/{x}/{y}.png` で配信され、ETag／`Cache-Control` による再検証に対応します。タイルが無い場合は404を返し、タイルが1枚も読み込めなければ地図は模式図表示へフォールバックします。タイルはコンソール自体と同様に認証なしで配信されます。コンソールへ到達できる全員に見せてよいタイルだけを置いてください。設定した出典が存在しない／不正な場合は、明示的なエラーで起動に失敗します。

対応形式:

| 形式 | レイアウト | 備考 |
|---|---|---|
| ディレクトリ | `{z}/{x}/{y}.png\|jpg\|jpeg\|webp` | 多くの生成ツールが出力する形式。rsyncや確認が容易だが、ファイル数は多い |
| MBTiles | 単一のSQLiteファイル | コピー／バックアップが1ファイルで済む。`metadata` が形式・帰属・ズーム範囲を持ち、TMSの行反転はATLAS側で処理する |

PMTilesには対応していません。rangeリクエストによるディレクトリ解析（またはクライアントライブラリ）が必要で、主な利点である単一ファイルは、SQLiteを使うサーバーではMBTilesで既に満たされているためです。

## ライセンスのあるデータからタイルを作る

まずデータ出典を選んでください。できることはライセンスで決まります。

- **OpenStreetMapデータ**は © OpenStreetMap contributors、[ODbL](https://www.openstreetmap.org/copyright) です。帰属表示が必須で、派生データベースには継承（share-alike）義務があります。`tile.openstreetmap.org` をスクレイピングせず、抽出データ（例: [Geofabrik](https://download.geofabrik.de/asia/japan.html) の日本分）をダウンロードしてください。提供元タイルの大量ダウンロードは [OSMタイル利用ポリシー](https://operations.osmfoundation.org/policies/tiles/) でも地理院タイルの規約でも禁止されています。データから自分のタイルを生成してください。
- **国土地理院（GSI）データ**: 地理院タイル／データは[地理院タイル利用規約](https://maps.gsi.go.jp/development/ichiran.html)と[国土地理院コンテンツ利用規約](https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html)に基づいて利用できます（帰属表示「国土地理院」。一部のデータセットでは出典明示や派生成果物への承認が必要です）。地理院タイルを大量にダウンロードして再配信するのは想定された使い方ではありません。公開データ（基盤地図情報など）を使うか、ATLASが既に対応しているオンラインの地理院レイヤーを使い続けてください。
- **Natural Earth**はパブリックドメインで帰属表示も不要ですが、小縮尺の参照用地理情報であり、街路レベルの地図ではありません。

OSMベースの典型的な生成手順（自分のマシンで実行。容量は日本抽出分、ズーム5〜14がこのコンソールでは実用範囲）:

1. **tilemaker**（ベクタータイル→MBTiles。その後描画またはベクター配信）: `tilemaker --input japan.osm.pbf --output japan.mbtiles` は*ベクター*MBTiles（PBF）を生成しますが、このコンソールは描画しません。ベクター描画も併用する場合に使ってください。
2. **Planetiler**も同様に、OSM抽出分から数分でベクターMBTiles／PMTilesを生成します。ベクターである点の注意は同じです。
3. **ラスタータイルを直接生成**: 自分で管理するスタイル＋描画ツール、例えば MapLibre GL Native／`tileserver-gl`（MBTilesからラスター配信）、または権利を持つ地理参照ラスターから `gdal2tiles.py` でディレクトリツリーを生成します（自分の陰影起伏図／オルソ画像、QGISで描画した基盤地図情報など）。出力はXYZ `{z}/{x}/{y}.png`（またはjpg/webp）である必要があります。
4. **tippecanoe**はGeoJSONからベクタータイルセットを作ります。オーバーレイデータ向けで、単独では背景地図になりません。

何で生成する場合も、データライセンスの帰属表示を `ATLAS_MAP_TILE_SOURCE_ATTRIBUTION`（またはMBTiles `metadata` の `attribution` 行）に保持して地図に表示し、派生タイルデータベースを再配布する場合は継承条件を守ってください。

## 容量の目安

タイル数はズームレベルごとに×4になります。日本のz5〜12は10⁵枚程度（PNGで数百MB）、z14では10⁶枚を超えます。大きなセットにはMBTilesを推奨し、ズームはコンソールに必要な範囲（概観〜市街地レベル）に絞り、写真系レイヤーではjpg/webpも検討してください。サーバーはタイルをオンデマンドで読むため、索引や事前読み込みは不要です。
