import Link from "next/link";
import { Art } from "@/components/art";
import type { MatchListItem } from "@/lib/data";

export const fmtDate = (d: string) => new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });

export function MatchCard({ m }: { m: MatchListItem }) {
  return (
    <Link href={`/match/${m.id}`} className="card flex items-center gap-3 p-2.5 active:scale-[.99]">
      <Art src={m.mapLogo} name={m.mapName} className="h-16 w-24 shrink-0 rounded-lg" textClass="text-xs" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{m.mapName}</p>
        <p className="truncate text-xs text-muted">{m.gameName} · {fmtDate(m.date)}</p>
        <p className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
          <span className="rounded bg-surface-2 px-1.5 py-0.5 text-muted">{m.type === "public" ? "Public" : "Privé"}</span>
          {!m.isMine && <span className="rounded bg-surface-2 px-1.5 py-0.5 text-muted">par {m.creator}</span>}
          {m.myStatus === "pending" && <span className="rounded bg-blood/20 px-1.5 py-0.5 text-red-300">En attente</span>}
        </p>
      </div>
      <div className="pr-2 text-center">
        <p className="font-title text-4xl leading-none text-toxic">{m.round}</p>
        <p className="text-[10px] uppercase tracking-wider text-muted">manche</p>
      </div>
    </Link>
  );
}
