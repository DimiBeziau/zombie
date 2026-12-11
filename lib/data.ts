import "server-only";
import { and, asc, desc, eq, inArray, like, ne, or, sql } from "drizzle-orm";
import { db, schema, sqlite } from "@/lib/db";

const { matches, matchPlayers, maps, games, users } = schema;

/** Parties visibles par un utilisateur : créées par lui, ou auxquelles il participe (hors refusées). */
export function canSeeMatch(userId: number, matchId: number) {
  const m = db.select().from(matches).where(eq(matches.id, matchId)).get();
  if (!m) return null;
  if (m.createdBy === userId) return m;
  const p = db
    .select()
    .from(matchPlayers)
    .where(and(eq(matchPlayers.matchId, matchId), eq(matchPlayers.userId, userId), ne(matchPlayers.status, "declined")))
    .get();
  return p ? m : null;
}

export function getCatalog(userId: number) {
  const g = db.select().from(games).orderBy(asc(games.year)).all();
  const m = db
    .select()
    .from(maps)
    .where(or(sql`${maps.createdBy} IS NULL`, eq(maps.createdBy, userId)))
    .orderBy(asc(maps.sortOrder), asc(maps.name))
    .all();
  return { games: g, maps: m };
}

export type MatchListItem = {
  id: number;
  date: string;
  round: number;
  type: "public" | "private";
  playerCount: number | null;
  mapName: string;
  mapLogo: string | null;
  mapSlug: string;
  gameName: string;
  gameSlug: string;
  creator: string;
  isMine: boolean;
  myStatus: "pending" | "accepted" | "declined" | null;
  myDeaths: number | null;
};

export function listMatches(userId: number, opts: { limit?: number; offset?: number } = {}): MatchListItem[] {
  const rows = sqlite
    .prepare(
      `SELECT m.id, m.date, m.round, m.type, m.player_count AS playerCount, mp.name AS mapName, mp.logo AS mapLogo,
              mp.slug AS mapSlug, g.name AS gameName, g.slug AS gameSlug, u.username AS creator,
              (m.created_by = @uid) AS isMine, me.status AS myStatus, me.deaths AS myDeaths
         FROM matches m
         JOIN maps mp ON mp.id = m.map_id
         JOIN games g ON g.id = mp.game_id
         JOIN users u ON u.id = m.created_by
         LEFT JOIN match_players me ON me.match_id = m.id AND me.user_id = @uid
        WHERE (m.created_by = @uid OR me.status IN ('accepted','pending'))
        ORDER BY m.date DESC, m.id DESC
        LIMIT @limit OFFSET @offset`,
    )
    .all({ uid: userId, limit: opts.limit ?? 50, offset: opts.offset ?? 0 }) as (Omit<MatchListItem, "isMine"> & { isMine: number })[];
  return rows.map((r) => ({ ...r, isMine: !!r.isMine }));
}

export function getMatchDetail(userId: number, matchId: number) {
  const m = canSeeMatch(userId, matchId);
  if (!m) return null;
  const map = db.select().from(maps).where(eq(maps.id, m.mapId)).get()!;
  const game = db.select().from(games).where(eq(games.id, map.gameId)).get()!;
  const creator = db.select({ username: users.username }).from(users).where(eq(users.id, m.createdBy)).get()!;
  const players = db
    .select({
      id: matchPlayers.id,
      userId: matchPlayers.userId,
      guestName: matchPlayers.guestName,
      deaths: matchPlayers.deaths,
      status: matchPlayers.status,
      username: users.username,
    })
    .from(matchPlayers)
    .leftJoin(users, eq(users.id, matchPlayers.userId))
    .where(eq(matchPlayers.matchId, matchId))
    .orderBy(asc(matchPlayers.id))
    .all();
  return { match: m, map, game, creator: creator.username, players, isCreator: m.createdBy === userId };
}

export function pendingInvitations(userId: number) {
  return sqlite
    .prepare(
      `SELECT m.id AS matchId, m.date, m.round, mp.name AS mapName, g.name AS gameName, u.username AS creator
         FROM match_players me
         JOIN matches m ON m.id = me.match_id
         JOIN maps mp ON mp.id = m.map_id
         JOIN games g ON g.id = mp.game_id
         JOIN users u ON u.id = m.created_by
        WHERE me.user_id = ? AND me.status = 'pending'
        ORDER BY m.date DESC`,
    )
    .all(userId) as { matchId: number; date: string; round: number; mapName: string; gameName: string; creator: string }[];
}

export function pendingCount(userId: number) {
  return (
    sqlite.prepare(`SELECT COUNT(*) AS c FROM match_players WHERE user_id = ? AND status = 'pending'`).get(userId) as { c: number }
  ).c;
}

export function searchUsers(userId: number, q: string) {
  const term = q.replace(/[%_\\]/g, "").trim();
  if (term.length < 1) return [];
  return db
    .select({ id: users.id, username: users.username })
    .from(users)
    .where(and(like(users.username, `${term}%`), ne(users.id, userId)))
    .orderBy(asc(users.username))
    .limit(8)
    .all();
}

export { desc, inArray };
