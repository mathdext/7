"use client";

import type { TeamAnalysisBlock } from "@/lib/history/matchAnalysisService";
import { HistoricalComparisonChart } from "@/components/charts/HistoricalComparisonChart";
import { SERIES_COLOR } from "@/lib/stats/chartColors";

const EVOLUTION_METRICS: { key: string; label: string; field: "avgFor" | "avgTotal"; unit: "count" | "percent" }[] = [
  { key: "goals", label: "Gols marcados", field: "avgFor", unit: "count" },
  { key: "corners", label: "Escanteios totais", field: "avgTotal", unit: "count" },
  { key: "yellow_cards", label: "Cartões amarelos totais", field: "avgTotal", unit: "count" },
  { key: "possession", label: "Posse de bola", field: "avgFor", unit: "percent" },
];

function TeamEvolution({ block, color, venueLabel }: { block: TeamAnalysisBlock; color: string; venueLabel: string }) {
  return (
    <div className="min-w-0 flex-1 space-y-4 rounded-lg border border-white/10 bg-white/5 p-4">
      <div>
        <p className="text-sm font-semibold text-white">{block.teamName ?? "—"}</p>
        <p className="text-xs text-slate-500">Médias recalculadas para os últimos 5/10/15 jogos {venueLabel}</p>
      </div>
      {EVOLUTION_METRICS.map((metric) => (
        <div key={metric.key} className="space-y-2 border-t border-white/5 pt-3 first:border-t-0 first:pt-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{metric.label}</p>
          <HistoricalComparisonChart
            unit={metric.unit}
            bars={block.evolution.map((e) => {
              const avg = e.averages.find((a) => a.key === metric.key);
              const value = avg ? avg[metric.field] : null;
              return {
                label: `Últimos ${e.limit}`,
                value,
                color,
                note: `${e.matchesUsed}/${e.limit} jogos`,
              };
            })}
          />
        </div>
      ))}
    </div>
  );
}

/**
 * "Evolução Recente" — compara a mesma estatística em janelas de amostra
 * diferentes (5/10/15 últimos jogos), puramente como comparação histórica
 * descritiva (não é tendência, não é previsão). Os dados vêm de
 * `TeamAnalysisBlock.evolution`, já calculado no servidor a partir do mesmo
 * histórico buscado uma única vez (ver `matchAnalysisService.ts`) — nenhuma
 * chamada nova à Sportmonks.
 */
export function EvolutionSection({ home, away }: { home: TeamAnalysisBlock; away: TeamAnalysisBlock }) {
  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Evolução recente</h3>
        <p className="mt-1 text-xs text-slate-500">
          Mesma estatística recalculada para diferentes tamanhos de amostra — mostra apenas como a média
          histórica muda conforme a janela considerada, sem indicar direção futura.
        </p>
      </div>
      <div className="flex flex-col gap-3 md:flex-row">
        <TeamEvolution block={home} color={SERIES_COLOR.home} venueLabel="em casa" />
        <TeamEvolution block={away} color={SERIES_COLOR.away} venueLabel="fora" />
      </div>
    </div>
  );
}
