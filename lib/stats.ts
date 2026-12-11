import "server-only";
import { sqlite } from "@/lib/db";

export type StatFilters = { gameId?: number; mapId?: number; type?: "public" | "private"; period?: "7" | "30" | "90" | "365" | "all"; withUser?: number };

/** Base commune : uniquement les parties acceptées de l'utilisateur (le créateur a toujours sa ligne acceptée). */
function base(userId: number, f: StatFilters) {
  const where = ["me.user_id = @uid", "me.status = 'accepted'"];
  const params: Record<string, unknown> = { uid: userId };
  if (f.gameId) { where.push("mp.game_id = @gameId"); params.gameId = f.gameId; }
  if (f.mapId) { where.push("m.map_id = @mapId"); params.mapId = f.mapId; }
  if (f.type) { where.push("m.type = @type"); params.type = f.type; }
  if (f.period && f.period !== "all") {
    where.push("m.date >= date('now', @since)");
    params.since = `-${Number(f.period)} days`;
  }
  if (f.withUser) {
    where.push("EXISTS (SELECT 1 FROM match_players o WHERE o.match_id = m.id AND o.user_id = @withUser AND o.status = 'accepted')");
    params.withUser = f.withUser;
  }
  const from = `FROM match_players me
    JOIN matches m ON m.id = me.match_id
    JOIN maps mp ON mp.id = m.map_id
    JOIN games g ON g.id = mp.game_id`;
  return { from, where: where.join(" AND "), params };
}

const AGG = `COUNT(*) AS games, MAX(m.round) AS best, ROUND(AVG(m.round), 1) AS avgRound,
  COALESCE(SUM(me.deaths), 0) AS deaths, ROUND(AVG(me.deaths), 1) AS avgDeaths,
  ROUND(1.0 * SUM(me.deaths) / NULLIF(SUM(CASE WHEN me.deaths IS NOT NULL THEN m.round END), 0), 2) AS deathsPerRound`;

type Agg = { games: number; best: number | null; avgRound: number | null; deaths: number; avgDeaths: number | null; deathsPerRound: number | null };

export function getStats(userId: number, f: StatFilters = {}) {
  const { from, where, params } = base(userId, f);
  const all = (sql: string) => sqlite.prepare(sql).all(params);

  const total = sqlite.prepare(`SELECT ${AGG} ${from} WHERE ${where}`).get(params) as Agg;
  const byGame = all(`SELECT g.id, g.name, g.slug, g.logo, ${AGG} ${from} WHERE ${where} GROUP BY g.id ORDER BY g.year`) as (Agg & { id: number; name: string; slug: string; logo: string | null })[];
  const byMap = all(`SELECT mp.id, mp.name, mp.logo, g.name AS gameName, ${AGG} ${from} WHERE ${where} GROUP BY mp.id ORDER BY best DESC, games DESC`) as (Agg & { id: number; name: string; logo: string | null; gameName: string })[];
  const byType = all(`SELECT m.type AS key, ${AGG} ${from} WHERE ${where} GROUP BY m.type`) as (Agg & { key: string })[];
  const bySize = all(
    `SELECT CASE WHEN COALESCE(m.player_count,1) <= 1 THEN 'solo' ELSE 'multi' END AS key, ${AGG} ${from} WHERE ${where} GROUP BY key`,
  ) as (Agg & { key: string })[];
  const byCount = all(
    `SELECT MIN(COALESCE(m.player_count,1), 4) AS key, ${AGG} ${from} WHERE ${where} GROUP BY key ORDER BY key`,
  ) as (Agg & { key: number })[];
  const timeline = all(`SELECT m.date AS date, m.round AS round, mp.name AS map ${from} WHERE ${where} ORDER BY m.date, m.id`) as { date: string; round: number; map: string }[];

  // Coéquipiers avec compte, indépendamment du filtre withUser (sinon la liste se réduirait à lui-même).
  const { from: f2, where: w2, params: p2 } = base(userId, { ...f, withUser: undefined });
  const teammates = sqlite
    .prepare(
      `SELECT u.id, u.username, COUNT(*) AS games, MAX(m.round) AS best, ROUND(AVG(m.round),1) AS avgRound
         ${f2}
         JOIN match_players o ON o.match_id = m.id AND o.user_id IS NOT NULL AND o.user_id != @uid AND o.status = 'accepted'
         JOIN users u ON u.id = o.user_id
        WHERE ${w2}
        GROUP BY u.id ORDER BY games DESC, u.username`,
    )
    .all(p2) as { id: number; username: string; games: number; best: number; avgRound: number }[];

  return { total, byGame, byMap, byType, bySize, byCount, timeline, teammates };
}

export function getHomeSummary(userId: number) {
  const { from, where, params } = base(userId, {});
  return sqlite.prepare(`SELECT ${AGG} ${from} WHERE ${where}`).get(params) as Agg;
}
