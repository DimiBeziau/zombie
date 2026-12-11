"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Art } from "@/components/art";
import { createCustomMapAction } from "@/lib/actions/maps";
import { createMatchAction, updateMatchAction } from "@/lib/actions/matches";

type G = { id: number; name: string; year: number; logo: string | null };
type M = { id: number; gameId: number; name: string; logo: string | null; createdBy: number | null };
import type { Mate } from "@/lib/match-initial";
import { today, type MatchFormInitial } from "@/lib/match-initial";
export type { MatchFormInitial };

export function MatchForm({ games, maps: initialMaps, initial, matchId }: { games: G[]; maps: M[]; initial: MatchFormInitial; matchId?: number }) {
  const router = useRouter();
  const [maps, setMaps] = useState(initialMaps);
  const [f, setF] = useState(initial);
  const initialGame = maps.find((m) => m.id === initial.mapId)?.gameId ?? games[games.length - 1]?.id;
  const [gameId, setGameId] = useState<number>(initialGame);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const set = <K extends keyof MatchFormInitial>(k: K, v: MatchFormInitial[K]) => setF((s) => ({ ...s, [k]: v }));
  const digits = (v: string) => v.replace(/\D/g, "").slice(0, 4);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!f.mapId) return setError("Choisis une map.");
    if (!f.round) return setError("Indique la manche atteinte.");
    const payload = JSON.stringify({
      mapId: f.mapId, date: f.date, round: f.round, type: f.type, playerCount: f.playerCount, notes: f.notes || undefined,
      myDeaths: f.myDeaths,
      teammates: f.teammates.map((t) => (t.guest ? { guestName: t.name, deaths: t.deaths } : { userId: t.userId, deaths: t.deaths })),
    });
    start(async () => {
      const r = matchId ? await updateMatchAction(matchId, payload) : await createMatchAction(payload);
      if (r.error) return setError(r.error);
      router.push(`/match/${r.id}`);
      router.refresh();
    });
  }

  const gameMaps = maps.filter((m) => m.gameId === gameId);

  return (
    <form onSubmit={submit} className="space-y-6">
      <section>
        <p className="label">1 · Jeu</p>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {games.map((g) => (
            <button type="button" key={g.id} onClick={() => setGameId(g.id)} aria-pressed={g.id === gameId}
              className={`w-28 shrink-0 overflow-hidden rounded-xl border-2 text-left ${g.id === gameId ? "border-toxic" : "border-line opacity-70"}`}>
              <Art src={g.logo} name={g.name} className="h-16 w-full" textClass="text-base" />
              <span className="block px-2 py-1 text-[11px] text-muted">{g.year}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <p className="label">2 · Map</p>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {gameMaps.map((m) => (
            <button type="button" key={m.id} onClick={() => set("mapId", m.id)} aria-pressed={m.id === f.mapId}
              className={`overflow-hidden rounded-xl border-2 ${m.id === f.mapId ? "border-toxic shadow-[0_0_18px_rgba(125,255,46,.25)]" : "border-line"}`}>
              <Art src={m.logo} name={m.name} className="h-24 w-full" />
              <span className="block truncate bg-surface px-2 py-1.5 text-left text-xs font-semibold">{m.name}{m.createdBy ? " ★" : ""}</span>
            </button>
          ))}
          <AddMap gameId={gameId} onAdded={(m) => { setMaps((x) => [...x, m]); set("mapId", m.id); }} />
        </div>
      </section>

      <section className="grid grid-cols-[1fr_auto] items-end gap-3">
        <div>
          <label className="label" htmlFor="round">3 · Manche atteinte</label>
          <div className="flex items-center gap-2">
            <button type="button" className="btn-ghost h-16 w-16 text-2xl" aria-label="Moins" onClick={() => set("round", String(Math.max(1, Number(f.round || 1) - 1)))}>−</button>
            <input id="round" className="input font-title h-16 text-center text-4xl text-toxic" inputMode="numeric" pattern="[0-9]*" placeholder="0" value={f.round} onChange={(e) => set("round", digits(e.target.value))} required />
            <button type="button" className="btn-ghost h-16 w-16 text-2xl" aria-label="Plus" onClick={() => set("round", String(Number(f.round || 0) + 1))}>+</button>
          </div>
        </div>
        <div className="w-24">
          <label className="label" htmlFor="my-deaths">Mes morts</label>
          <input id="my-deaths" className="input h-16 text-center text-2xl" inputMode="numeric" pattern="[0-9]*" placeholder="–" value={f.myDeaths} onChange={(e) => set("myDeaths", digits(e.target.value))} />
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div>
          <p className="label">Type</p>
          <div className="grid grid-cols-2 gap-1.5">
            {(["public", "private"] as const).map((t) => (
              <button type="button" key={t} aria-pressed={f.type === t} onClick={() => set("type", t)} className={`min-h-12 rounded-xl border-2 text-sm font-bold ${f.type === t ? "border-toxic text-toxic" : "border-line text-muted"}`}>
                {t === "public" ? "Public" : "Privé"}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="date">Date</label>
          <input id="date" type="date" className="input" value={f.date} max={today()} onChange={(e) => set("date", e.target.value)} required />
        </div>
      </section>

      <section>
        <p className="label">Nombre de joueurs</p>
        <div className="grid grid-cols-5 gap-1.5">
          {["", "1", "2", "3", "4"].map((n) => (
            <button type="button" key={n || "auto"} aria-pressed={f.playerCount === n} onClick={() => set("playerCount", n)} className={`min-h-12 rounded-xl border-2 text-sm font-bold ${f.playerCount === n ? "border-toxic text-toxic" : "border-line text-muted"}`}>
              {n === "" ? "Auto" : n === "4" ? "4+" : n}
            </button>
          ))}
        </div>
      </section>

      <Teammates mates={f.teammates} onChange={(t) => set("teammates", t)} />

      <section>
        <label className="label" htmlFor="notes">Notes (facultatif)</label>
        <textarea id="notes" className="input min-h-24 py-3" maxLength={1000} value={f.notes} onChange={(e) => set("notes", e.target.value)} />
      </section>

      {error && <p role="alert" className="rounded-lg border border-blood-dark bg-blood/10 px-3 py-2 text-sm text-red-300">{error}</p>}
      <button className="btn h-14 w-full text-lg" disabled={pending}>{pending ? "Enregistrement…" : matchId ? "Enregistrer les modifications" : "Enregistrer la partie"}</button>
    </form>
  );
}

function AddMap({ gameId, onAdded }: { gameId: number; onAdded: (m: M) => void }) {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="grid min-h-32 place-items-center rounded-xl border-2 border-dashed border-line text-sm text-muted">
        <span><span className="block text-2xl">+</span>Map manquante</span>
      </button>
    );
  return (
    <div className="card col-span-2 space-y-2 p-3 sm:col-span-3">
      <input name="name" form="none" id="cm-name" className="input" placeholder="Nom de la map" maxLength={40} />
      <input id="cm-img" type="file" accept="image/*" className="block w-full text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-surface-2 file:px-3 file:py-2 file:text-ink" />
      {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Annuler</button>
        <button type="button" className="btn" disabled={pending} onClick={() => {
          const fd = new FormData();
          fd.set("gameId", String(gameId));
          fd.set("name", (document.getElementById("cm-name") as HTMLInputElement).value);
          const file = (document.getElementById("cm-img") as HTMLInputElement).files?.[0];
          if (file) fd.set("image", file);
          start(async () => {
            const r = await createCustomMapAction(fd);
            if (r.error || !r.map) return setErr(r.error ?? "Erreur");
            onAdded(r.map); setOpen(false); setErr("");
          });
        }}>Ajouter</button>
      </div>
    </div>
  );
}

function Teammates({ mates, onChange }: { mates: Mate[]; onChange: (m: Mate[]) => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<{ id: number; username: string }[]>([]);
  const seq = useRef(0);
  useEffect(() => {
    if (!q.trim()) { setResults([]); return; }
    const n = ++seq.current;
    const t = setTimeout(async () => {
      const r = await fetch(`/api/users/search?q=${encodeURIComponent(q.trim())}`);
      if (r.ok && n === seq.current) setResults(await r.json());
    }, 200);
    return () => clearTimeout(t);
  }, [q]);

  const add = (m: Omit<Mate, "key" | "deaths">) => { onChange([...mates, { ...m, key: crypto.randomUUID(), deaths: "" }]); setQ(""); setResults([]); };
  const shown = results.filter((r) => !mates.some((m) => m.userId === r.id));

  return (
    <section>
      <label className="label" htmlFor="mate-q">Coéquipiers</label>
      <div className="space-y-2">
        {mates.map((m) => (
          <div key={m.key} className="card flex items-center gap-2 p-2">
            <div className="min-w-0 flex-1 pl-2">
              <p className="truncate font-semibold">{m.name}</p>
              <p className="text-xs text-muted">{m.guest ? "Invité" : "Reçoit une invitation"}</p>
            </div>
            <input aria-label={`Morts de ${m.name}`} className="input w-20 text-center" inputMode="numeric" placeholder="Morts" value={m.deaths}
              onChange={(e) => onChange(mates.map((x) => (x.key === m.key ? { ...x, deaths: e.target.value.replace(/\D/g, "").slice(0, 4) } : x)))} />
            <button type="button" aria-label={`Retirer ${m.name}`} className="btn-ghost w-12 px-0" onClick={() => onChange(mates.filter((x) => x.key !== m.key))}>✕</button>
          </div>
        ))}
        <div className="relative">
          <input id="mate-q" className="input" placeholder="Rechercher un pseudo ou saisir un invité" autoComplete="off" value={q} maxLength={30} onChange={(e) => setQ(e.target.value)} />
          {q.trim() && (
            <ul className="card absolute inset-x-0 z-10 mt-1 overflow-hidden shadow-xl">
              {shown.map((r) => (
                <li key={r.id}><button type="button" className="min-h-12 w-full px-4 text-left hover:bg-surface-2" onClick={() => add({ userId: r.id, name: r.username, guest: false })}>{r.username}</button></li>
              ))}
              <li><button type="button" className="min-h-12 w-full px-4 text-left text-toxic hover:bg-surface-2" onClick={() => add({ name: q.trim(), guest: true })}>+ Ajouter « {q.trim()} » comme invité</button></li>
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
