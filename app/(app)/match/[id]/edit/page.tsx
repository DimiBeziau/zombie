import { notFound } from "next/navigation";
import { MatchForm } from "@/components/match-form";
import type { MatchFormInitial } from "@/lib/match-initial";
import { getCatalog, getMatchDetail } from "@/lib/data";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Modifier la partie" };

export default async function EditMatch({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const id = Number((await params).id);
  const d = Number.isInteger(id) ? getMatchDetail(user.id, id) : null;
  if (!d || !d.isCreator) notFound();
  const { games, maps } = getCatalog(user.id);
  const me = d.players.find((p) => p.userId === user.id);
  const initial: MatchFormInitial = {
    mapId: d.match.mapId, date: d.match.date, round: String(d.match.round), type: d.match.type,
    playerCount: d.match.playerCount && d.match.playerCount <= 4 ? String(d.match.playerCount) : "",
    notes: d.match.notes ?? "", myDeaths: me?.deaths?.toString() ?? "",
    teammates: d.players.filter((p) => p.userId !== user.id).map((p) => ({
      key: String(p.id), userId: p.userId ?? undefined, name: p.username ?? p.guestName ?? "?", guest: !p.userId, deaths: p.deaths?.toString() ?? "",
    })),
  };
  return (
    <div className="space-y-4">
      <h1 className="font-title text-4xl">Modifier la partie</h1>
      <MatchForm games={games} maps={maps} initial={initial} matchId={id} />
    </div>
  );
}
