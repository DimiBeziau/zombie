"use client";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function RoundsChart({ data }: { data: { date: string; round: number; map: string }[] }) {
  if (data.length < 2) return <p className="p-6 text-center text-sm text-muted">Pas encore assez de parties pour tracer une courbe.</p>;
  const pts = data.map((d, i) => ({ ...d, i: i + 1, label: new Date(d.date + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) }));
  return (
    <div className="h-56 w-full" role="img" aria-label="Évolution des manches atteintes dans le temps">
      <ResponsiveContainer>
        <LineChart data={pts} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid stroke="#262c27" vertical={false} />
          <XAxis dataKey="label" stroke="#8b968a" tick={{ fontSize: 11 }} minTickGap={24} />
          <YAxis stroke="#8b968a" tick={{ fontSize: 11 }} allowDecimals={false} />
          <Tooltip contentStyle={{ background: "#101311", border: "1px solid #262c27", borderRadius: 12 }} labelStyle={{ color: "#e9efe6" }}
            formatter={(v, _n, p) => [`Manche ${v}`, (p.payload as { map: string }).map]} />
          <Line type="monotone" dataKey="round" stroke="#7dff2e" strokeWidth={2.5} dot={{ r: 3, fill: "#c1121f", stroke: "#c1121f" }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
