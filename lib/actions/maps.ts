"use server";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/lib/db";
import { slugify } from "@/lib/catalog";
import { requireUser } from "@/lib/session";
import { customMapSchema } from "@/lib/validation";
import { UPLOADS_DIR } from "@/lib/uploads";

export async function createCustomMapAction(fd: FormData): Promise<{ error?: string; map?: typeof schema.maps.$inferSelect }> {
  const user = await requireUser();
  const p = customMapSchema.safeParse({ gameId: fd.get("gameId"), name: fd.get("name") });
  if (!p.success) return { error: p.error.issues[0].message };
  const game = db.select().from(schema.games).where(eq(schema.games.id, p.data.gameId)).get();
  if (!game) return { error: "Jeu introuvable." };
  const slug = `${slugify(p.data.name)}-${user.id}`;
  const dup = db.select().from(schema.maps).where(and(eq(schema.maps.gameId, game.id), eq(schema.maps.slug, slug))).get();
  if (dup) return { error: "Tu as déjà une map avec ce nom." };

  let logo: string | null = null;
  const file = fd.get("image");
  if (file instanceof File && file.size > 0) {
    if (file.size > 5 * 1024 * 1024) return { error: "Image trop lourde (5 Mo max)." };
    try {
      const out = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000 })
        .rotate()
        .resize(640, 360, { fit: "cover" })
        .webp({ quality: 80 })
        .toBuffer();
      const name = `${randomUUID()}.webp`;
      await fs.mkdir(UPLOADS_DIR, { recursive: true });
      await fs.writeFile(path.join(UPLOADS_DIR, name), out);
      logo = `/api/uploads/${name}`;
    } catch {
      return { error: "Image illisible (JPEG, PNG ou WebP)." };
    }
  }
  const map = db
    .insert(schema.maps)
    .values({ gameId: game.id, slug, name: p.data.name, logo, sortOrder: 1000, createdBy: user.id })
    .returning()
    .get();
  revalidatePath("/new");
  return { map };
}
