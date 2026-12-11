"use client";
import { useState, useTransition } from "react";
import { deleteMatchAction, leaveMatchAction, updateMyDeathsAction } from "@/lib/actions/matches";

export function DeleteButton({ id }: { id: number }) {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  if (!confirm) return <button className="btn-ghost w-full text-red-300" onClick={() => setConfirm(true)}>Supprimer la partie</button>;
  return (
    <div className="grid grid-cols-2 gap-2">
      <button className="btn-ghost" onClick={() => setConfirm(false)}>Annuler</button>
      <button className="btn" disabled={pending} onClick={() => start(() => deleteMatchAction(id))}>Confirmer</button>
    </div>
  );
}

export function LeaveButton({ id }: { id: number }) {
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  if (!confirm) return <button className="btn-ghost w-full text-red-300" onClick={() => setConfirm(true)}>Me retirer de la partie</button>;
  return (
    <div className="grid grid-cols-2 gap-2">
      <button className="btn-ghost" onClick={() => setConfirm(false)}>Annuler</button>
      <button className="btn" disabled={pending} onClick={() => start(() => leaveMatchAction(id))}>Confirmer</button>
    </div>
  );
}

export function MyDeaths({ id, initial }: { id: number; initial: number | null }) {
  const [v, setV] = useState(initial?.toString() ?? "");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <div className="card flex items-end gap-3 p-3">
      <div className="flex-1">
        <label className="label" htmlFor="my-deaths">Mes morts</label>
        <input id="my-deaths" className="input" inputMode="numeric" pattern="[0-9]*" value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, ""))} />
      </div>
      <button
        className="btn"
        disabled={pending}
        onClick={() => start(async () => {
          const r = await updateMyDeathsAction(id, v === "" ? null : Number(v));
          setMsg(r.error ?? "Enregistré");
        })}
      >OK</button>
      {msg && <span role="status" className="sr-only">{msg}</span>}
    </div>
  );
}
