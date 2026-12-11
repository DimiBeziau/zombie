import fs from "node:fs/promises";
import path from "node:path";
import { getUser } from "@/lib/session";
import { UPLOADS_DIR } from "@/lib/uploads";

export async function GET(_: Request, ctx: { params: Promise<{ name: string }> }) {
  if (!(await getUser())) return new Response("Non autorisé", { status: 401 });
  const { name } = await ctx.params;
  if (!/^[0-9a-f-]{36}\.webp$/.test(name)) return new Response("Introuvable", { status: 404 });
  try {
    const buf = await fs.readFile(path.join(UPLOADS_DIR, name));
    return new Response(new Uint8Array(buf), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Introuvable", { status: 404 });
  }
}
