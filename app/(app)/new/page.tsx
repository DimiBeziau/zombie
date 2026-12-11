import { MatchForm } from "@/components/match-form";
import { emptyInitial } from "@/lib/match-initial";
import { getCatalog } from "@/lib/data";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Nouvelle partie" };

export default async function NewMatch() {
  const user = await requireUser();
  const { games, maps } = getCatalog(user.id);
  return (
    <div className="space-y-4">
      <h1 className="font-title text-4xl">Nouvelle partie</h1>
      <MatchForm games={games} maps={maps} initial={emptyInitial()} />
    </div>
  );
}
