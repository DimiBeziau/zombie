import { Suspense } from "react";
import { Art } from "@/components/art";
import { RoundsChart } from "@/components/stats-chart";
import { StatsFilters } from "@/components/stats-filters";
import { Tile } from "@/components/stat-tile";
import { getCatalog } from "@/lib/data";
import { requireUser } from "@/lib/session";
import { getStats, type StatFilters } from "@/lib/stats";

export const metadata = { title: "Stats" };

const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

type Row = { games: number; best: number | null; avgRound: number | null; avgDeaths: number | null; deathsPerRound?: number | null };
const Line = ({ label, r }: { label: string; r?: Row }) => (
  <div className="flex items-center justify-between py-2.5 text-sm">
    <span className="font-semibold">{label}</span>
    {r ? <span className="text-muted"><b className="text-ink">{r.games}</b> parties · record <b className="text-toxic">{r.best}</b> · moy. {r.avgRound} · {r.avgDeaths ?? "–"} morts{r.deathsPerRound != null && <> · <b className="text-ink">{r.deathsPerRound}</b>/manche</>}</span> : <span className="text-muted">–</span>}
  </div>
);

export default async function Stats({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const period = ["7", "30", "90", "365"].includes(sp.period ?? "") ? (sp.period as StatFilters["period"]) : "all";
  const f: StatFilters = { gameId: num(sp.game), mapId: num(sp.map), type: sp.type === "public" || sp.type === "private" ? sp.type : undefined, period, withUser: num(sp.with) };
  const s = getStats(user.id, f);
  const { games, maps } = getCatalog(user.id);
  const mate = f.withUser ? s.teammates.find((t) => t.id === f.withUser) : undefined;
  const t = s.total;
  const byType = (k: string) => s.byType.find((x) => x.key === k);
  const bySize = (k: string) => s.bySize.find((x) => x.key === k);

  return (
    <div className="space-y-6">
      <h1 className="font-title text-4xl">Statistiques</h1>
      <Suspense>
        <StatsFilters
          games={games.map((g) => ({ value: String(g.id), label: g.name }))}
          maps={maps.map((m) => ({ value: String(m.id), label: m.name, gameId: String(m.gameId) }))}
          teammates={s.teammates.map((x) => ({ value: String(x.id), label: `${x.username} (${x.games})` }))}
        />
      </Suspense>

      {t.games === 0 ? (
        <div className="card p-8 text-center text-muted">Aucune partie ne correspond à ces filtres.</div>
      ) : (
        <>
          {mate && (
            <div className="card border-toxic-dim p-4 text-center">
              Avec <b className="text-toxic">{mate.username}</b> : <b>{mate.games}</b> parties, record <b className="text-toxic">{mate.best}</b>, manche moyenne {mate.avgRound}
            </div>
          )}
          <section className="grid grid-cols-2 gap-3">
            <Tile label="Parties" value={t.games} />
            <Tile label="Record" value={t.best} accent />
            <Tile label="Manche moyenne" value={t.avgRound} />
            <Tile label="Morts total" value={t.deaths} />
            <Tile label="Morts / partie" value={t.avgDeaths} />
            <Tile label="Morts / manche" value={t.deathsPerRound} accent />
          </section>

          <section className="card p-4">
            <h2 className="font-title mb-2 text-2xl">Évolution</h2>
            <RoundsChart data={s.timeline} />
          </section>

          <section className="card divide-y divide-line p-4">
            <h2 className="font-title pb-2 text-2xl">Public / privé</h2>
            <Line label="Public" r={byType("public")} />
            <Line label="Privé" r={byType("private")} />
            <h2 className="font-title pb-2 pt-4 text-2xl">Solo / multi</h2>
            <Line label="Solo" r={bySize("solo")} />
            <Line label="Multi" r={bySize("multi")} />
            {s.byCount.map((c) => <Line key={c.key} label={`${c.key === 4 ? "4+" : c.key} joueur${c.key > 1 ? "s" : ""}`} r={c} />)}
          </section>

          <section className="space-y-2">
            <h2 className="font-title text-2xl">Par jeu</h2>
            {s.byGame.map((g) => (
              <div key={g.id} className="card p-3"><Line label={g.name} r={g} /></div>
            ))}
          </section>

          <section className="space-y-2">
            <h2 className="font-title text-2xl">Par map</h2>
            {s.byMap.map((m) => (
              <div key={m.id} className="card flex items-center gap-3 p-2.5">
                <Art src={m.logo} name={m.name} className="h-14 w-20 shrink-0 rounded-lg" textClass="text-[10px]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{m.name}</p>
                  <p className="text-xs text-muted">{m.gameName} · {m.games} parties · moy. {m.avgRound} · {m.avgDeaths ?? "–"} morts/partie{m.deathsPerRound != null && ` · ${m.deathsPerRound}/manche`}</p>
                </div>
                <p className="font-title text-3xl text-toxic">{m.best}</p>
              </div>
            ))}
          </section>

          {s.teammates.length > 0 && (
            <section className="card divide-y divide-line p-4">
              <h2 className="font-title pb-2 text-2xl">Mes coéquipiers</h2>
              {s.teammates.map((x) => <Line key={x.id} label={x.username} r={{ games: x.games, best: x.best, avgRound: x.avgRound, avgDeaths: null }} />)}
            </section>
          )}
        </>
      )}
    </div>
  );
}
