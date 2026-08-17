"use client";

import type { FrequencyComparisonRow } from "@/lib/history/matchAnalysisService";

function groupByMetric(rows: FrequencyComparisonRow[]) {
  const groups: Record<string, FrequencyComparisonRow[]> = {};
  for (const row of rows) {
    const metric = row.label.includes("gols")
      ? "Gols totais"
      : row.label.includes("escanteios")
      ? "Escanteios totais"
      : "Cartões amarelos totais";
    groups[metric] = groups[metric] ?? [];
    groups[metric].push(row);
  }
  return groups;
}

export function FrequencyComparison({
  rows,
  homeName,
  awayName,
}: {
  rows: FrequencyComparisonRow[];
  homeName: string | null;
  awayName: string | null;
}) {
  const groups = groupByMetric(rows);

  return (
    <div className="space-y-6">
      <p className="text-xs text-slate-500">
        Estes números são <strong>frequências históricas observadas na amostra</strong> — não são
        probabilidade, previsão ou recomendação de aposta.
      </p>
      {Object.entries(groups).map(([metric, metricRows]) => (
        <div key={metric} className="space-y-2">
          <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-400">{metric}</h4>
          <div className="space-y-2">
            {metricRows.map((r) => (
              <div key={r.label} className="rounded-lg border border-white/10 bg-white/5 p-3">
                <p className="mb-2 text-xs font-medium text-slate-300">{r.label.toUpperCase()}</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[11px] text-slate-500">{homeName ?? "Mandante"}</p>
                    <p className="text-sm text-white">
                      {r.home.occurrences}/{r.home.validGames}{" "}
                      {r.home.percentage !== null && (
                        <span className="text-slate-400">— {r.home.percentage}%</span>
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">{awayName ?? "Visitante"}</p>
                    <p className="text-sm text-white">
                      {r.away.occurrences}/{r.away.validGames}{" "}
                      {r.away.percentage !== null && (
                        <span className="text-slate-400">— {r.away.percentage}%</span>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
