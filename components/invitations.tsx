"use client";
import { useTransition } from "react";
import { respondInvitationAction } from "@/lib/actions/matches";
import { fmtDate } from "@/components/match-card";

type Inv = { matchId: number; date: string; round: number; mapName: string; gameName: string; creator: string };

export function Invitations({ items }: { items: Inv[] }) {
  const [pending, start] = useTransition();
  if (!items.length) return null;
  return (
    <section aria-label="Invitations" className="space-y-2">
      <h2 className="font-title text-xl text-blood">Invitations ({items.length})</h2>
      {items.map((i) => (
        <div key={i.matchId} className="card border-blood-dark p-3">
          <p className="text-sm"><b className="text-toxic">{i.creator}</b> t'a ajouté à une partie</p>
          <p className="text-xs text-muted">{i.mapName} · {i.gameName} · manche {i.round} · {fmtDate(i.date)}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button disabled={pending} className="btn" onClick={() => start(() => respondInvitationAction(i.matchId, true))}>Accepter</button>
            <button disabled={pending} className="btn-ghost" onClick={() => start(() => respondInvitationAction(i.matchId, false))}>Refuser</button>
          </div>
        </div>
      ))}
    </section>
  );
}
