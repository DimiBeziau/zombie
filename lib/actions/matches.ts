"use server";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema, sqlite } from "@/lib/db";
import { canSeeMatch } from "@/lib/data";
import { requireUser } from "@/lib/session";
import { matchSchema } from "@/lib/validation";

const { matches, matchPlayers, maps, users } = schema;
export type ActionResult = { error?: string; id?: number };

function allowedMap(userId: number, mapId: number) {
  const m = db.select().from(maps).where(eq(maps.id, mapId)).get();
  return m && (m.createdBy === null || m.createdBy === userId) ? m : null;
}

function parse(json: string) {
  try {
    return matchSchema.safeParse(JSON.parse(json));
  } catch {
    return { success: false as const, error: new z.ZodError([{ code: "custom", message: "Données invalides", path: [] }]) };
  }
}

/** Normalise les coéquipiers : pas de doublon, pas le créateur, comptes existants uniquement. */
function cleanTeammates(creatorId: number, input: z.infer<typeof matchSchema>["teammates"]) {
  const ids = [...new Set(input.map((t) => t.userId).filter((x): x is number => !!x && x !== creatorId))];
  const existing = new Set(ids.length ? db.select({ id: users.id }).from(users).where(inArray(users.id, ids)).all().map((u) => u.id) : []);
  const seen = new Set<number>();
  const out: { userId?: number; guestName?: string; deaths?: number }[] = [];
  for (const t of input) {
    if (t.userId) {
      if (t.userId === creatorId || !existing.has(t.userId) || seen.has(t.userId)) continue;
      seen.add(t.userId);
      out.push({ userId: t.userId, deaths: t.deaths });
    } else if (t.guestName) out.push({ guestName: t.guestName, deaths: t.deaths });
  }
  return out;
}

export async function createMatchAction(json: string): Promise<ActionResult> {
  const user = await requireUser();
  const p = parse(json);
  if (!p.success) return { error: p.error.issues[0].message };
  const d = p.data;
  if (!allowedMap(user.id, d.mapId)) return { error: "Map introuvable." };
  const mates = cleanTeammates(user.id, d.teammates);
  const id = sqlite.transaction(() => {
    const m = db
      .insert(matches)
      .values({
        mapId: d.mapId, createdBy: user.id, date: d.date, round: d.round, type: d.type,
        playerCount: d.playerCount ?? mates.length + 1, notes: d.notes || null,
      })
      .returning({ id: matches.id })
      .get();
    db.insert(matchPlayers).values({ matchId: m.id, userId: user.id, deaths: d.myDeaths ?? null, status: "accepted" }).run();
    for (const t of mates)
      db.insert(matchPlayers)
        .values({ matchId: m.id, userId: t.userId ?? null, guestName: t.guestName ?? null, deaths: t.deaths ?? null, status: t.userId ? "pending" : "accepted" })
        .run();
    return m.id;
  })();
  revalidatePath("/", "layout");
  return { id };
}

export async function updateMatchAction(matchId: number, json: string): Promise<ActionResult> {
  const user = await requireUser();
  const m = canSeeMatch(user.id, matchId);
  if (!m || m.createdBy !== user.id) return { error: "Action non autorisée." };
  const p = parse(json);
  if (!p.success) return { error: p.error.issues[0].message };
  const d = p.data;
  if (!allowedMap(user.id, d.mapId)) return { error: "Map introuvable." };
  const mates = cleanTeammates(user.id, d.teammates);
  sqlite.transaction(() => {
    db.update(matches)
      .set({ mapId: d.mapId, date: d.date, round: d.round, type: d.type, playerCount: d.playerCount ?? mates.length + 1, notes: d.notes || null })
      .where(eq(matches.id, matchId))
      .run();
    db.update(matchPlayers).set({ deaths: d.myDeaths ?? null }).where(and(eq(matchPlayers.matchId, matchId), eq(matchPlayers.userId, user.id))).run();
    const current = db.select().from(matchPlayers).where(eq(matchPlayers.matchId, matchId)).all().filter((r) => r.userId !== user.id);
    const keep = new Set<number>();
    for (const t of mates) {
      const row = t.userId ? current.find((r) => r.userId === t.userId) : current.find((r) => !r.userId && r.guestName === t.guestName && !keep.has(r.id));
      if (row) {
        keep.add(row.id);
        // Un compte ne peut pas voir ses morts écrasées si la ligne a été acceptée : on garde la valeur existante si non fournie.
        db.update(matchPlayers).set({ deaths: t.deaths ?? row.deaths }).where(eq(matchPlayers.id, row.id)).run();
      } else {
        db.insert(matchPlayers)
          .values({ matchId, userId: t.userId ?? null, guestName: t.guestName ?? null, deaths: t.deaths ?? null, status: t.userId ? "pending" : "accepted" })
          .run();
      }
    }
    const drop = current.filter((r) => !keep.has(r.id) && !mates.some((t) => t.userId && t.userId === r.userId)).map((r) => r.id);
    if (drop.length) db.delete(matchPlayers).where(inArray(matchPlayers.id, drop)).run();
  })();
  revalidatePath("/", "layout");
  return { id: matchId };
}

export async function deleteMatchAction(matchId: number) {
  const user = await requireUser();
  const m = db.select().from(matches).where(eq(matches.id, matchId)).get();
  if (!m || m.createdBy !== user.id) return;
  db.delete(matches).where(eq(matches.id, matchId)).run();
  revalidatePath("/", "layout");
  redirect("/history");
}

export async function respondInvitationAction(matchId: number, accept: boolean) {
  const user = await requireUser();
  db.update(matchPlayers)
    .set({ status: accept ? "accepted" : "declined" })
    .where(and(eq(matchPlayers.matchId, matchId), eq(matchPlayers.userId, user.id), eq(matchPlayers.status, "pending")))
    .run();
  revalidatePath("/", "layout");
}

export async function updateMyDeathsAction(matchId: number, deaths: number | null): Promise<ActionResult> {
  const user = await requireUser();
  const v = z.number().int().min(0).max(9999).nullable().safeParse(deaths);
  if (!v.success) return { error: "Nombre de morts invalide." };
  db.update(matchPlayers).set({ deaths: v.data }).where(and(eq(matchPlayers.matchId, matchId), eq(matchPlayers.userId, user.id))).run();
  revalidatePath("/", "layout");
  return {};
}

/** Un participant (non créateur) se retire de la partie. */
export async function leaveMatchAction(matchId: number) {
  const user = await requireUser();
  const m = db.select().from(matches).where(eq(matches.id, matchId)).get();
  if (!m || m.createdBy === user.id) return;
  db.delete(matchPlayers).where(and(eq(matchPlayers.matchId, matchId), eq(matchPlayers.userId, user.id))).run();
  revalidatePath("/", "layout");
  redirect("/history");
}
