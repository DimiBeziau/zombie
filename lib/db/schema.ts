import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`);

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: createdAt(),
});

export const games = sqliteTable("games", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  year: integer("year").notNull(),
  logo: text("logo"),
});

export const maps = sqliteTable(
  "maps",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    logo: text("logo"),
    sortOrder: integer("sort_order").notNull().default(0),
    /** null = map du catalogue, sinon map personnalisée visible uniquement de son créateur. */
    createdBy: integer("created_by").references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [uniqueIndex("maps_game_slug_idx").on(t.gameId, t.slug), index("maps_game_idx").on(t.gameId)],
);

export const matches = sqliteTable(
  "matches",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    mapId: integer("map_id")
      .notNull()
      .references(() => maps.id),
    createdBy: integer("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** YYYY-MM-DD */
    date: text("date").notNull(),
    round: integer("round").notNull(),
    type: text("type", { enum: ["public", "private"] }).notNull().default("public"),
    playerCount: integer("player_count"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [
    index("matches_map_idx").on(t.mapId),
    index("matches_creator_idx").on(t.createdBy),
    index("matches_date_idx").on(t.date),
    index("matches_type_idx").on(t.type),
  ],
);

export const matchPlayers = sqliteTable(
  "match_players",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    matchId: integer("match_id")
      .notNull()
      .references(() => matches.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
    guestName: text("guest_name"),
    deaths: integer("deaths"),
    status: text("status", { enum: ["pending", "accepted", "declined"] })
      .notNull()
      .default("accepted"),
  },
  (t) => [
    index("mp_match_idx").on(t.matchId),
    index("mp_user_status_idx").on(t.userId, t.status),
    uniqueIndex("mp_match_user_idx").on(t.matchId, t.userId),
  ],
);

export type User = typeof users.$inferSelect;
export type Game = typeof games.$inferSelect;
export type GameMap = typeof maps.$inferSelect;
export type Match = typeof matches.$inferSelect;
export type MatchPlayer = typeof matchPlayers.$inferSelect;
