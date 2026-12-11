export function Tile({ label, value, accent }: { label: string; value: React.ReactNode; accent?: boolean }) {
  return (
    <div className="card p-3.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</p>
      <p className={`font-title mt-1 text-4xl leading-none ${accent ? "text-toxic" : "text-ink"}`}>{value ?? "–"}</p>
    </div>
  );
}
