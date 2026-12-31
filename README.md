# 豚プロ

ダイアナOTPの配信者「ぢあな」のファンページ（ネタ）です。

- ページ: https://im-neko.github.io/PorkProduction/
- 配信: https://twitch.tv/diana_to_unagi

## 戦績の自動更新

GitHub Actionsが30分おきに `scripts/fetch_stats.py` を実行し、[OP.GG公式MCPサーバー](https://github.com/opgginc/opgg-mcp)から取得した `members.json` 全員の戦績を `data/<id>.json` に保存して公開します。APIキーは不要です。

OP.GG側のデータが古い場合は、[OP.GGのページ](https://op.gg/lol/summoners/jp/Marmot-END)で更新すると次回の取得で反映されます。

メンバーを増やすときは、`members.json` にRiot IDを追加すると戦績の取得が始まります（ページ側の表示は別途追加が必要です）。

## 手元で見る

```sh
python3 scripts/fetch_stats.py
python3 -m http.server
```

## 権利について

実在の団体・企業とは関係ありません。キャラクター画像と配信画面の権利は、それぞれの権利者にあります。League of Legendsおよび関連する名称はRiot Games, Inc.の商標または登録商標です。
