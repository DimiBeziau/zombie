import Link from "next/link";
import { notFound } from "next/navigation";
import { Art } from "@/components/art";
import { DeleteButton, LeaveButton, MyDeaths } from "@/components/match-actions";
import { fmtDate } from "@/components/match-card";
import { getMatchDetail } from "@/lib/data";
import { requireUser } from "@/lib/session";

const STATUS = { pending: "En attente", accepted: "Confirmé", declined: "Refusé" } as const;

export default async function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const d = Number.isInteger(id) ? getMatchDetail(user.id, id) : null;
  if (!d) notFound();
  const me = d.players.find((p) => p.userId === user.id);
  return (
    <div className="space-y-4">
      <Link href="/history" className="text-sm text-muted">← Historique</Link>
      <Art src={d.map.logo} name={d.map.name} className="h-44 w-full rounded-2xl" textClass="text-3xl" />
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-title text-4xl">{d.map.name}</h1>
          <p className="text-sm text-muted">{d.game.name} · {fmtDate(d.match.date)} · {d.match.type === "public" ? "Public" : "Privé"}</p>
          <p className="text-xs text-muted">Créée par {d.creator}</p>
        </div>
        <div className="text-center"><p className="font-title text-6xl leading-none text-toxic">{d.match.round}</p><p className="text-[10px] uppercase tracking-wider text-muted">manche</p></div>
      </div>
      {d.match.notes && <p className="card whitespace-pre-wrap p-3 text-sm">{d.match.notes}</p>}
      <section className="space-y-2">
        <h2 className="font-title text-2xl">Joueurs{d.match.playerCount ? ` (${d.match.playerCount})` : ""}</h2>
        {d.players.map((p) => (
          <div key={p.id} className="card flex items-center justify-between p-3">
            <div>
              <p className="font-semibold">{p.username ?? p.guestName}{p.userId === user.id && " (moi)"}</p>
              <p className="text-xs text-muted">{p.userId ? STATUS[p.status] : "Invité"}</p>
            </div>
            <p className="text-right"><span className="font-title text-3xl">{p.deaths ?? "–"}</span> <span className="text-xs text-muted">morts</span></p>
          </div>
        ))}
      </section>
      {d.isCreator ? (
        <div className="space-y-2">
          <Link href={`/match/${id}/edit`} className="btn-ghost w-full">Modifier</Link>
          <DeleteButton id={id} />
        </div>
      ) : (
        <div className="space-y-2">
          {me?.status === "accepted" && <MyDeaths id={id} initial={me.deaths} />}
          <LeaveButton id={id} />
        </div>
      )}
    </div>
  );
}
