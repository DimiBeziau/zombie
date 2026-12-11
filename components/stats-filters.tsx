"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

type Opt = { value: string; label: string };

export function StatsFilters({ games, maps, teammates }: { games: Opt[]; maps: (Opt & { gameId: string })[]; teammates: Opt[] }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const get = (k: string) => sp.get(k) ?? "";
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp.toString());
    if (v) n.set(k, v); else n.delete(k);
    if (k === "game") n.delete("map");
    router.replace(`${path}?${n.toString()}`, { scroll: false });
  };
  const shownMaps = get("game") ? maps.filter((m) => m.gameId === get("game")) : maps;
  const Sel = ({ k, label, all, opts }: { k: string; label: string; all: string; opts: Opt[] }) => (
    <label className="block">
      <span className="label">{label}</span>
      <select className="input appearance-none" value={get(k)} onChange={(e) => set(k, e.target.value)}>
        <option value="">{all}</option>
        {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
  return (
    <div className="card grid grid-cols-2 gap-3 p-3">
      <Sel k="game" label="Jeu" all="Tous" opts={games} />
      <Sel k="map" label="Map" all="Toutes" opts={shownMaps} />
      <Sel k="type" label="Type" all="Tous" opts={[{ value: "public", label: "Public" }, { value: "private", label: "Privé" }]} />
      <Sel k="period" label="Période" all="Tout" opts={[{ value: "7", label: "7 jours" }, { value: "30", label: "30 jours" }, { value: "90", label: "3 mois" }, { value: "365", label: "1 an" }]} />
      {teammates.length > 0 && <div className="col-span-2"><Sel k="with" label="Avec le coéquipier" all="Personne en particulier" opts={teammates} /></div>}
    </div>
  );
}
