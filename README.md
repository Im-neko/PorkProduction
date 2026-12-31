# 豚プロ

ダイアナOTPの配信者「ぢあな」のファンページ（ネタ）です。

- ページ: https://porkproduction.pages.dev/
- 配信: https://twitch.tv/diana_to_unagi

## 戦績の自動更新

GitHub Actionsが30分おきに `scripts/fetch_stats.py` を実行し、[OP.GG公式MCPサーバー](https://github.com/opgginc/opgg-mcp)から取得した `members.json` 全員の戦績を `data/<id>.json` に保存して公開します。APIキーは不要です。

ページ本体はCloudflare Pages（pages.dev）で公開し、戦績だけはGitHub Pages上の `data/<id>.json` を読み込みます。戦績が変わるたびにCloudflareでデプロイし直す必要はありません。github.ioを開くとpages.devへ転送されます。

OP.GG側のデータが古い場合は、[OP.GGのページ](https://op.gg/lol/summoners/jp/Marmot-END)で更新すると次回の取得で反映されます。

メンバーを増やすときは、`members.json` にRiot IDを追加すると戦績の取得が始まります（ページ側の表示は別途追加が必要です）。

## 手元で見る

```sh
python3 scripts/fetch_stats.py
python3 -m http.server
```

## 権利について

実在の団体・企業とは関係ありません。キャラクター画像と配信画面の権利は、それぞれの権利者にあります。League of Legendsおよび関連する名称はRiot Games, Inc.の商標または登録商標です。
