import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

export type SessionUser = { id: number; username: string };

export async function getUser(): Promise<SessionUser | null> {
  const s = await auth();
  const id = (s?.user as { id?: number } | undefined)?.id;
  if (!s?.user || !id) return null;
  return { id, username: s.user.name ?? "" };
}

/** À appeler dans chaque page, server action et route : jamais se fier au client. */
export async function requireUser(): Promise<SessionUser> {
  const u = await getUser();
  if (!u) redirect("/login");
  return u;
}
