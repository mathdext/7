"use client";

import type { StatAverage } from "@/lib/history/aggregations";

function fmt(value: number | null, unit: "count" | "percent"): string {
  if (value === null) return "—";
  return unit === "percent" ? `${value}%` : String(value);
}

export function AveragesPanel({ averages }: { averages: StatAverage[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {averages.map((a) => {
        const noData = a.availableFor === 0 && a.availableAgainst === 0;
        return (
          <div key={a.key} className="rounded-lg border border-white/10 bg-white/5 p-4">
            <p className="text-sm font-semibold text-white">{a.label}</p>
            {noData ? (
              <p className="mt-2 text-xs text-slate-500">
                Dados indisponíveis: 0/{a.sampleSize} partidas com esta estatística.
              </p>
            ) : (
              <div className="mt-2 space-y-1 text-sm text-slate-300">
                <p>
                  A favor: <span className="text-white">{fmt(a.avgFor, a.unit)}</span>{" "}
                  <span className="text-xs text-slate-500">
                    ({a.availableFor}/{a.sampleSize} partidas com dados)
                  </span>
                </p>
                <p>
                  Contra: <span className="text-white">{fmt(a.avgAgainst, a.unit)}</span>{" "}
                  <span className="text-xs text-slate-500">
                    ({a.availableAgainst}/{a.sampleSize} partidas com dados)
                  </span>
                </p>
                {a.avgTotal !== null && (
                  <p>
                    Total: <span className="text-white">{fmt(a.avgTotal, a.unit)}</span>{" "}
                    <span className="text-xs text-slate-500">
                      ({a.availableTotal}/{a.sampleSize} partidas com os dois lados disponíveis)
                    </span>
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
