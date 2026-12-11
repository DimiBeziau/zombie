import Link from "next/link";
import { Invitations } from "@/components/invitations";
import { MatchCard } from "@/components/match-card";
import { Tile } from "@/components/stat-tile";
import { listMatches, pendingInvitations } from "@/lib/data";
import { requireUser } from "@/lib/session";
import { getHomeSummary } from "@/lib/stats";

export default async function Home() {
  const user = await requireUser();
  const s = getHomeSummary(user.id);
  const recent = listMatches(user.id, { limit: 5 });
  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm text-muted">Salut,</p>
        <h1 className="font-title text-5xl text-toxic">{user.username}</h1>
      </header>
      <Invitations items={pendingInvitations(user.id)} />
      <Link href="/new" className="btn w-full text-lg">+ Nouvelle partie</Link>
      <section className="grid grid-cols-2 gap-3">
        <Tile label="Parties" value={s.games} />
        <Tile label="Record" value={s.best} accent />
        <Tile label="Manche moyenne" value={s.avgRound} />
        <Tile label="Morts (moy.)" value={s.avgDeaths} />
      </section>
      <section className="space-y-2">
        <div className="flex items-end justify-between">
          <h2 className="font-title text-2xl">Dernières parties</h2>
          <Link href="/history" className="text-sm text-toxic">Tout voir</Link>
        </div>
        {recent.length ? recent.map((m) => <MatchCard key={m.id} m={m} />) : (
          <div className="card p-6 text-center text-muted">Aucune partie pour l'instant.<br />Enregistre ta première manche !</div>
        )}
      </section>
    </div>
  );
}
