"use server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { db, schema } from "@/lib/db";
import { loginSchema, registerSchema } from "@/lib/validation";

export type FormState = { error?: string } | undefined;

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Pseudo ou mot de passe manquant." };
  try {
    await signIn("credentials", { ...parsed.data, redirect: false });
  } catch (e) {
    if (e instanceof AuthError) return { error: "Pseudo ou mot de passe incorrect." };
    throw e;
  }
  redirect("/");
}

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  if (process.env.REGISTRATION_ENABLED === "false") return { error: "Les inscriptions sont fermées." };
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { username, password } = parsed.data;
  const taken = db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.username, username)).get();
  if (taken) return { error: "Ce pseudo est déjà pris." };
  try {
    db.insert(schema.users).values({ username, passwordHash: await bcrypt.hash(password, 12) }).run();
  } catch {
    return { error: "Ce pseudo est déjà pris." };
  }
  try {
    await signIn("credentials", { username, password, redirect: false });
  } catch {
    return { error: "Compte créé, mais la connexion a échoué. Connecte-toi." };
  }
  redirect("/");
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}
