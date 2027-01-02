// 豚プロの戦績をOP.GG公式MCPサーバーから15分おきに取得し、JSONで配るCloudflare Worker
const MEMBERS = {
  diana: ["Marmot", "END"],
  okashi: ["kuroiokashi", "JP1"],
  batako: ["550円", "7957"],
  yomosue: ["恋する寄生虫", "yomo"],
};
const S = "data.summoner.", G = "data.game_history[].";
const PROFILE = [S + "updated_at", S + "league_stats[].{game_type,win,lose}", S + "league_stats[].tier_info.{tier,division,lp}",
  S + "current_season_high_tiers.rank_entries[].game_type", S + "current_season_high_tiers.rank_entries[].high_rank_info.{tier,division,lp}",
  S + "ranked_most_champions.my_champion_stats[].{champion_name,id,play,win,lose}", S + "ranked_most_champions.my_champion_stats[].basic.{kill,death,assist}"];
const MATCHES = [G + "{id,created_at,game_type,game_length_second}", G + "participants[].{champion_id,champion_name}", G + "participants[].stats.{kill,death,assist,result}"];

// 「class 名: 項目,…」の定義と、Name(値,…) 形式の本文をオブジェクトに直す
export function parse(text) {
  const cut = text.indexOf("\n\n"), fields = {}, src = text.slice(cut + 2).trim();
  for (const line of text.slice(0, cut).split("\n")) {
    const m = line.match(/^class (\w+): (.+)$/);
    if (m) fields[m[1]] = m[2].split(",");
  }
  const re = /\s*(?:("(?:[^"\\]|\\.)*")|(-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?)|(\w+)|([()[\],]))/y;
  const next = () => { const m = re.exec(src); if (!m) throw new Error("parse error"); return m; };
  const list = (end) => {
    const out = [];
    for (let t = next(); t[4] !== end; t = next()) if (t[4] !== ",") out.push(value(t));
    return out;
  };
  const value = (t) => {
    if (t[1]) return JSON.parse(t[1]);
    if (t[2]) return Number(t[2]);
    if (t[4] === "[") return list("]");
    if (t[3] in { null: 1, true: 1, false: 1 }) return JSON.parse(t[3]);
    const names = fields[t[3]];
    if (!names || next()[4] !== "(") throw new Error("unknown type");
    const vals = list(")");
    if (vals.length !== names.length) throw new Error("field count");
    return Object.fromEntries(names.map((n, i) => [n, vals[i]]));
  };
  return value(next());
}

async function call([game_name, tag_line], name, desired_output_fields, extra) {
  const res = await fetch("https://mcp-api.op.gg/mcp", {
    method: "POST", signal: AbortSignal.timeout(25000),
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: {
      game_name, tag_line, region: "JP", lang: "ja_JP", client_app: "PorkProduction/1.0", desired_output_fields, ...extra } } }),
  });
  if (!res.ok) throw new Error("OP.GG " + res.status);
  const { result } = await res.json();
  if (!result || result.isError) throw new Error("OP.GG error");
  return parse(result.content[0].text).data;
}

const solo = (rows) => (rows || []).find((r) => r.game_type === "SOLORANKED") || {};

export async function collect(who) {
  const [p, m] = await Promise.all([call(who, "lol_get_summoner_profile", PROFILE), call(who, "lol_list_summoner_matches", MATCHES, { limit: 20 })]);
  const s = p.summoner, r = solo(s.league_stats);
  return {
    opgg_updated_at: s.updated_at,
    solo: { ...(r.tier_info || {}), win: r.win ?? null, lose: r.lose ?? null },
    peak: solo(s.current_season_high_tiers?.rank_entries).high_rank_info || null,
    champions: (s.ranked_most_champions?.my_champion_stats || []).slice(0, 6).map((c) => ({ id: c.id, name: c.champion_name, play: c.play, win: c.win, ...c.basic })),
    matches: (m.game_history || []).filter((g) => g.participants.length).map((g) => ({ at: g.created_at, type: g.game_type, sec: g.game_length_second,
      id: g.participants[0].champion_id, name: g.participants[0].champion_name, ...g.participants[0].stats })),
    fetched_at: new Date().toISOString(),
  };
}

async function refresh(env) {
  for (const [id, who] of Object.entries(MEMBERS)) {
    try { await env.STATS.put(id, JSON.stringify(await collect(who))); } // 失敗した人は前回のデータを残す
    catch (e) { console.error(id, e.message); }
  }
}

export default {
  scheduled: (event, env, ctx) => ctx.waitUntil(refresh(env)),
  async fetch(req, env) {
    const id = new URL(req.url).pathname.match(/^\/(\w+)\.json$/)?.[1];
    const body = id && Object.hasOwn(MEMBERS, id) ? await env.STATS.get(id) : null;
    const headers = { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=60" };
    return new Response(body || '{"error":"not found"}', { status: body ? 200 : 404, headers });
  },
};
