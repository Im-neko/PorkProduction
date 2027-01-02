# 豚プロ

ダイアナOTPの配信者「ぢあな」のファンページ（ネタ）です。

- ページ: https://porkproduction.pages.dev/
- 配信: https://twitch.tv/diana_to_unagi

## 戦績の自動更新

Cloudflare Worker `porkproduction-stats`（`worker/stats.js`）が15分おきに[OP.GG公式MCPサーバー](https://github.com/opgginc/opgg-mcp)から戦績を取得し、KVに保存して `https://porkproduction-stats.neko-domains.workers.dev/<id>.json` で配ります。APIキーは不要です。

ページは、Worker、GitHub Pages上の `data/<id>.json`、同梱の `data/<id>.json` の順に読み込みます。GitHub Actionsの `scripts/fetch_stats.py` は予備で、定期実行の間隔は数時間空くことがあります。

OP.GG側のデータが古い場合は、OP.GGのページで「更新」を押すと、次の取得で反映されます。

メンバーを増やすときは、`worker/stats.js` の `MEMBERS` と `members.json` の両方にRiot IDを追加し、Workerをデプロイし直します。

## 手元で見る

```sh
python3 scripts/fetch_stats.py
python3 -m http.server
```

## 権利について

実在の団体・企業とは関係ありません。キャラクター画像と配信画面の権利は、それぞれの権利者にあります。League of Legendsおよび関連する名称はRiot Games, Inc.の商標または登録商標です。
