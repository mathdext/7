"use client";

import type { FrequencyRow } from "@/lib/history/aggregations";

function groupByMetric(rows: FrequencyRow[]) {
  const groups: Record<string, FrequencyRow[]> = {};
  for (const row of rows) {
    const metric = row.key.split("_over_")[0];
    groups[metric] = groups[metric] ?? [];
    groups[metric].push(row);
  }
  return groups;
}

const GROUP_TITLES: Record<string, string> = {
  goals_total: "Gols totais",
  corners_total: "Escanteios totais",
  yellow_cards_total: "Cartões amarelos totais",
};

export function FrequenciesPanel({ frequencies }: { frequencies: FrequencyRow[] }) {
  const groups = groupByMetric(frequencies);

  return (
    <div className="space-y-6">
      <p className="text-xs text-slate-500">
        Estes números são <strong>frequências históricas observadas na amostra</strong> — não são
        probabilidade, previsão, recomendação ou chance de aposta.
      </p>
      {Object.entries(groups).map(([metric, rows]) => (
        <div key={metric} className="space-y-2">
          <h4 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
            {GROUP_TITLES[metric] ?? metric}
          </h4>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {rows.map((r) => (
              <div key={r.key} className="rounded-lg border border-white/10 bg-white/5 p-3 text-center">
                <p className="text-xs text-slate-400">{r.label}</p>
                <p className="mt-1 text-lg font-semibold text-white">
                  {r.percentage !== null ? `${r.percentage}%` : "—"}
                </p>
                <p className="text-xs text-slate-500">
                  {r.occurrences}/{r.validGames}
                </p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
