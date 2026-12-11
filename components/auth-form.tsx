"use client";
import Link from "next/link";
import { useActionState } from "react";
import type { FormState } from "@/lib/actions/auth";

export function AuthForm({ mode, action, registrationOpen = true }: { mode: "login" | "register"; action: (s: FormState, fd: FormData) => Promise<FormState>; registrationOpen?: boolean }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const login = mode === "login";
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-10">
      <h1 className="font-title text-center text-6xl text-blood drop-shadow-[0_0_18px_rgba(193,18,31,.6)]">Zombie</h1>
      <p className="mb-8 mt-1 text-center text-sm text-muted">Le carnet de bord de tes parties Zombies</p>
      <form action={formAction} className="card space-y-4 p-5">
        <div>
          <label className="label" htmlFor="username">Pseudo</label>
          <input id="username" name="username" className="input" autoComplete="username" autoCapitalize="none" required minLength={login ? 1 : 3} maxLength={20} />
        </div>
        <div>
          <label className="label" htmlFor="password">Mot de passe</label>
          <input id="password" name="password" type="password" className="input" autoComplete={login ? "current-password" : "new-password"} required minLength={login ? 1 : 8} />
        </div>
        {state?.error && <p role="alert" className="rounded-lg border border-blood-dark bg-blood/10 px-3 py-2 text-sm text-red-300">{state.error}</p>}
        <button className="btn w-full" disabled={pending}>{pending ? "…" : login ? "Se connecter" : "Créer mon compte"}</button>
      </form>
      {(login ? registrationOpen : true) && (
        <p className="mt-5 text-center text-sm text-muted">
          {login ? "Pas encore de compte ?" : "Déjà un compte ?"}{" "}
          <Link href={login ? "/register" : "/login"} className="font-semibold text-toxic">{login ? "S'inscrire" : "Se connecter"}</Link>
        </p>
      )}
    </main>
  );
}
