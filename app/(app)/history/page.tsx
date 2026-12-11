import Link from "next/link";
import { MatchCard } from "@/components/match-card";
import { listMatches } from "@/lib/data";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Historique" };
const PAGE = 20;

export default async function History({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const user = await requireUser();
  const page = Math.max(1, Number((await searchParams).p) || 1);
  const rows = listMatches(user.id, { limit: PAGE + 1, offset: (page - 1) * PAGE });
  const more = rows.length > PAGE;
  return (
    <div className="space-y-3">
      <h1 className="font-title text-4xl">Historique</h1>
      {rows.length === 0 && <div className="card p-6 text-center text-muted">Rien ici pour le moment.</div>}
      {rows.slice(0, PAGE).map((m) => <MatchCard key={m.id} m={m} />)}
      <div className="flex justify-between pt-2">
        {page > 1 ? <Link className="btn-ghost" href={`/history?p=${page - 1}`}>← Précédent</Link> : <span />}
        {more && <Link className="btn-ghost" href={`/history?p=${page + 1}`}>Suivant →</Link>}
      </div>
    </div>
  );
}
