"use client";

import type { ComparisonRow } from "@/lib/history/matchAnalysisService";

function fmt(value: number | null, unit: "count" | "percent"): string {
  if (value === null) return "—";
  return unit === "percent" ? `${value}%` : String(value);
}

export function ComparisonTable({
  rows,
  homeName,
  awayName,
}: {
  rows: ComparisonRow[];
  homeName: string | null;
  awayName: string | null;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-white/10">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead className="bg-white/5 text-slate-300">
          <tr>
            <th className="px-3 py-2 font-medium">Indicador</th>
            <th className="px-3 py-2 font-medium">{homeName ?? "Mandante"}</th>
            <th className="px-3 py-2 font-medium">{awayName ?? "Visitante"}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {rows.map((r) => (
            <tr key={r.indicator}>
              <td className="px-3 py-2 text-slate-300">{r.indicator}</td>
              <td className="px-3 py-2 font-medium text-white">{fmt(r.home, r.unit)}</td>
              <td className="px-3 py-2 font-medium text-white">{fmt(r.away, r.unit)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
