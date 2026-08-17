"use client";

import type { TeamAnalysisBlock } from "@/lib/history/matchAnalysisService";
import type { HalfSplitMetric } from "@/lib/history/timingAggregations";
import { DistributionChart } from "@/components/charts/DistributionChart";
import { SERIES_COLOR } from "@/lib/stats/chartColors";

function MetricRow({ label, metric }: { label: string; metric: HalfSplitMetric }) {
  const noData = metric.avgPerMatch === null;
  return (
    <div className="flex items-center justify-between rounded-md border border-white/10 bg-black/20 px-3 py-2">
      <span className="text-xs text-slate-400">{label}</span>
      {noData ? (
        <span className="text-xs text-slate-500">Indisponível</span>
      ) : (
        <span className="text-sm text-white">
          {metric.total} no total · média {metric.avgPerMatch}
          {metric.percentageOfGoals !== null && (
            <span className="text-slate-400"> · {metric.percentageOfGoals}%</span>
          )}
        </span>
      )}
    </div>
  );
}

function TeamTimingCard({ block }: { block: TeamAnalysisBlock }) {
  const t = block.goalTiming;
  const venueLabel = block.venue === "home" ? "como mandante" : "como visitante";
  const color = block.venue === "home" ? SERIES_COLOR.home : SERIES_COLOR.away;

  return (
    <div className="min-w-0 flex-1 space-y-3 rounded-lg border border-white/10 bg-white/5 p-4">
      <div>
        <p className="text-sm font-semibold text-white">{block.teamName ?? "—"}</p>
        <p className="text-xs text-slate-500">
          Quebra por tempo disponível em {t.matchesWithData}/{t.matchesConsidered} jogos {venueLabel}
        </p>
      </div>

      {t.matchesWithData === 0 ? (
        <p className="text-xs text-slate-500">
          A Sportmonks não retornou o placar por tempo (1º/2º) para nenhuma partida desta amostra.
        </p>
      ) : (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Gols marcados</p>
            <MetricRow label="1º tempo" metric={t.goalsForFirstHalf} />
            <MetricRow label="2º tempo" metric={t.goalsForSecondHalf} />
          </div>
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Gols sofridos</p>
            <MetricRow label="1º tempo" metric={t.goalsAgainstFirstHalf} />
            <MetricRow label="2º tempo" metric={t.goalsAgainstSecondHalf} />
          </div>
          <div className="grid gap-3 pt-1 sm:grid-cols-2">
            <DistributionChart
              title="Gols marcados"
              color={color}
              bars={[
                { label: "1º tempo", total: t.goalsForFirstHalf.total, percentage: t.goalsForFirstHalf.percentageOfGoals },
                { label: "2º tempo", total: t.goalsForSecondHalf.total, percentage: t.goalsForSecondHalf.percentageOfGoals },
              ]}
            />
            <DistributionChart
              title="Gols sofridos"
              color={color}
              bars={[
                { label: "1º tempo", total: t.goalsAgainstFirstHalf.total, percentage: t.goalsAgainstFirstHalf.percentageOfGoals },
                { label: "2º tempo", total: t.goalsAgainstSecondHalf.total, percentage: t.goalsAgainstSecondHalf.percentageOfGoals },
              ]}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function GoalTimingSection({ home, away }: { home: TeamAnalysisBlock; away: TeamAnalysisBlock }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
        Distribuição de gols por tempo
      </h3>
      <p className="text-xs text-slate-500">
        Percentual = participação de cada tempo no total de gols da amostra (marcados ou sofridos,
        separadamente). Só é calculado quando a Sportmonks devolve o placar por tempo para a
        partida — nenhum valor é estimado. Nenhuma outra estatística (escanteios, cartões, faltas,
        finalizações, posse) tem quebra por tempo disponível na Sportmonks para o plano atual.
      </p>
      <div className="flex flex-col gap-3 md:flex-row">
        <TeamTimingCard block={home} />
        <TeamTimingCard block={away} />
      </div>
    </div>
  );
}
