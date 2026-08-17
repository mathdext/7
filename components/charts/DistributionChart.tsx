"use client";

import { formatNumberPtBr } from "@/lib/stats/format";

export interface DistributionBar {
  label: string;
  total: number;
  percentage: number | null;
}

/**
 * Barra de distribuição/frequência por faixas — componente genérico
 * reutilizado em dois lugares:
 *   1. Quebra de gols por tempo (1º/2º tempo) — `computeGoalTimingBreakdown`
 *      (lib/history/timingAggregations.ts).
 *   2. Histograma de distribuição por faixas (Estágio 5) — `computeDistribution`
 *      (lib/stats/distribution.ts).
 * Recebe só números já agregados, nunca dados brutos da Sportmonks.
 * Puramente descritivo: mostra "o que aconteceu" (contagem, % dentro da
 * amostra), sem nenhuma interpretação, previsão ou linguagem de
 * probabilidade — o percentual é sempre frequência OBSERVADA na amostra.
 */
export function DistributionChart({
  title,
  bars,
  color,
  available,
  total,
}: {
  title: string;
  bars: DistributionBar[];
  color: string;
  /** opcional: "dados disponíveis: available/total" exibido sob o título */
  available?: number;
  total?: number;
}) {
  const maxPct = Math.max(...bars.map((b) => b.percentage ?? 0), 1);

  return (
    <div className="space-y-2">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{title}</p>
        {available !== undefined && total !== undefined && (
          <p className="text-[10px] text-slate-600">Dados disponíveis: {available}/{total}</p>
        )}
      </div>
      <div className="space-y-2">
        {bars.map((b) => (
          <div key={b.label} className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>{b.label}</span>
              <span className="text-slate-200">
                {b.total} {b.percentage !== null ? `· ${formatNumberPtBr(b.percentage, 1)}%` : ""}
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-white/5">
              <div
                className="h-3 rounded-full"
                style={{
                  width: b.percentage !== null ? `${Math.max(2, (b.percentage / maxPct) * 100)}%` : "0%",
                  backgroundColor: color,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
