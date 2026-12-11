import { NextResponse } from "next/server";
import { searchUsers } from "@/lib/data";
import { getUser } from "@/lib/session";

export async function GET(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const q = new URL(req.url).searchParams.get("q") ?? "";
  return NextResponse.json(searchUsers(user.id, q.slice(0, 20)));
}
