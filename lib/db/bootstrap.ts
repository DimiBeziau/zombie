import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";
import { CATALOG, slugify } from "../catalog";
import { openStandalone } from "./standalone";
import * as s from "./schema";

/** Chemin public d'un logo s'il existe sur disque, sinon null (le composant génère un visuel de secours). */
function logoPath(kind: "games" | "maps", slug: string) {
  for (const ext of ["webp", "svg"]) {
    const p = `/logos/${kind}/${slug}.${ext}`;
    if (fs.existsSync(path.join(process.cwd(), "public", p))) return p;
  }
  return null;
}

export function bootstrap() {
  const { sqlite, db } = openStandalone();
  try {
    migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });

    for (const g of CATALOG) {
      const logo = logoPath("games", g.slug);
      const existing = db.select().from(s.games).where(eq(s.games.slug, g.slug)).get();
      const gameId = existing
        ? (db.update(s.games).set({ name: g.name, year: g.year, logo }).where(eq(s.games.id, existing.id)).run(), existing.id)
        : db.insert(s.games).values({ slug: g.slug, name: g.name, year: g.year, logo }).returning({ id: s.games.id }).get().id;

      g.maps.forEach((name, i) => {
        const slug = slugify(name);
        const mlogo = logoPath("maps", `${g.slug}--${slug}`);
        const row = db.select().from(s.maps).where(eq(s.maps.slug, slug)).all().find((m) => m.gameId === gameId);
        if (row) db.update(s.maps).set({ name, sortOrder: i, logo: mlogo }).where(eq(s.maps.id, row.id)).run();
        else db.insert(s.maps).values({ gameId, slug, name, sortOrder: i, logo: mlogo }).run();
      });
    }

    if (process.env.SEED_DEMO !== "false") seedDemo(db);
  } finally {
    sqlite.close();
  }
}

function seedDemo(db: ReturnType<typeof openStandalone>["db"]) {
  if (db.select().from(s.users).where(eq(s.users.username, "demo")).get()) return;
  const hash = bcrypt.hashSync("demo1234", 10);
  const demo = db.insert(s.users).values({ username: "demo", passwordHash: hash }).returning().get();
  const cousin = db.insert(s.users).values({ username: "cousin", passwordHash: hash }).returning().get();
  const allMaps = db.select().from(s.maps).all();
  const pick = (slug: string) => allMaps.find((m) => m.slug === slug)!;
  const samples: [string, string, number, "public" | "private", number, number, boolean][] = [
    ["liberty-falls", "2026-10-02", 24, "public", 1, 12, false],
    ["terminus", "2026-10-09", 31, "private", 2, 18, true],
    ["citadelle-des-morts", "2026-10-20", 18, "public", 1, 9, false],
    ["liberty-falls", "2026-11-03", 35, "private", 2, 14, true],
    ["ashes-of-the-damned", "2026-11-18", 27, "public", 3, 20, false],
    ["terminus", "2026-12-01", 42, "private", 2, 22, true],
    ["kino-der-toten", "2026-12-05", 30, "public", 1, 15, false],
  ];
  for (const [slug, date, round, type, count, deaths, withCousin] of samples) {
    const m = db.insert(s.matches).values({ mapId: pick(slug).id, createdBy: demo.id, date, round, type, playerCount: count }).returning().get();
    db.insert(s.matchPlayers).values({ matchId: m.id, userId: demo.id, deaths, status: "accepted" }).run();
    if (withCousin) db.insert(s.matchPlayers).values({ matchId: m.id, userId: cousin.id, deaths: Math.max(0, deaths - 6), status: "accepted" }).run();
  }
}
