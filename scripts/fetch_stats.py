"""members.json の全員の戦績をOP.GG公式MCPサーバーから取得し、data/<id>.json に保存する（標準ライブラリのみ）。"""
import ast
import json
import pathlib
import re
import sys
import urllib.request
from datetime import datetime, timedelta, timezone

ENDPOINT = "https://mcp-api.op.gg/mcp"
ROOT = pathlib.Path(__file__).resolve().parent.parent

PROFILE_FIELDS = [
    "data.summoner.updated_at",
    "data.summoner.league_stats[].{game_type,win,lose}",
    "data.summoner.league_stats[].tier_info.{tier,division,lp}",
    "data.summoner.current_season_high_tiers.rank_entries[].game_type",
    "data.summoner.current_season_high_tiers.rank_entries[].high_rank_info.{tier,division,lp}",
    "data.summoner.ranked_most_champions.my_champion_stats[].{champion_name,id,play,win,lose}",
    "data.summoner.ranked_most_champions.my_champion_stats[].basic.{kill,death,assist}",
]
MATCH_FIELDS = [
    "data.game_history[].{id,created_at,game_type,game_length_second}",
    "data.game_history[].participants[].{champion_id,champion_name}",
    "data.game_history[].participants[].stats.{kill,death,assist,result}",
]


def parse(text):
    """「class 名: 項目,…」の定義と、Name(値,…) 形式の本文を dict に直す。"""
    head, body = text.split("\n\n", 1)
    fields = {}
    for line in head.splitlines():
        m = re.match(r"class (\w+): (.+)", line)
        if m:
            fields[m[1]] = m[2].split(",")

    def conv(n):
        if isinstance(n, ast.Call):
            return dict(zip(fields[n.func.id], map(conv, n.args), strict=True))
        if isinstance(n, ast.List):
            return [conv(e) for e in n.elts]
        if isinstance(n, ast.Name):
            return {"null": None, "true": True, "false": False}[n.id]
        return ast.literal_eval(n)

    return conv(ast.parse(body.strip(), mode="eval").body)


def call(player, tool, fields, **extra):
    args = {**player, "lang": "ja_JP", "client_app": "PorkProduction/1.0",
            "desired_output_fields": fields, **extra}
    payload = {"jsonrpc": "2.0", "id": 1, "method": "tools/call",
               "params": {"name": tool, "arguments": args}}
    req = urllib.request.Request(ENDPOINT, json.dumps(payload).encode(), {
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream"})
    with urllib.request.urlopen(req, timeout=60) as res:
        result = json.load(res)["result"]
    if result.get("isError"):
        raise RuntimeError(result)
    return parse(result["content"][0]["text"])["data"]


def solo(rows):
    return next((r for r in rows or [] if r["game_type"] == "SOLORANKED"), {})


def update(player, out):
    s = call(player, "lol_get_summoner_profile", PROFILE_FIELDS)["summoner"]
    games = call(player, "lol_list_summoner_matches", MATCH_FIELDS, limit=20)["game_history"]
    rank = solo(s.get("league_stats"))
    high = solo((s.get("current_season_high_tiers") or {}).get("rank_entries"))
    champs = (s.get("ranked_most_champions") or {}).get("my_champion_stats") or []
    data = {
        "opgg_updated_at": s.get("updated_at"),
        "solo": {**(rank.get("tier_info") or {}), "win": rank.get("win"), "lose": rank.get("lose")},
        "peak": high.get("high_rank_info"),
        "champions": [{"id": c["id"], "name": c["champion_name"], "play": c["play"],
                       "win": c["win"], **c["basic"]} for c in champs[:6]],
        "matches": [{"at": g["created_at"], "type": g["game_type"], "sec": g["game_length_second"],
                     "id": p["champion_id"], "name": p["champion_name"], **p["stats"]}
                    for g in games or [] for p in g["participants"][:1]],
    }
    old = json.loads(out.read_text("utf-8")) if out.exists() else {}
    if {k: v for k, v in old.items() if k != "fetched_at"} == data:
        return "変更なし"
    data["fetched_at"] = datetime.now(timezone(timedelta(hours=9))).isoformat(timespec="seconds")
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", "utf-8")
    return "更新しました"


def main():
    failed = False
    for m in json.loads((ROOT / "members.json").read_text("utf-8")):
        try:
            result = update(m["riot"], ROOT / "data" / f"{m['id']}.json")
        except Exception as e:  # 1人の失敗でほかの人の更新を止めない
            failed, result = True, f"失敗: {e!r}"
        print(f"{m['name']}: {result}")
    sys.exit(failed)


if __name__ == "__main__":
    main()
