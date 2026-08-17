"use client";

import type { TeamAnalysisBlock } from "@/lib/history/matchAnalysisService";
import { STAT_SERIES_DEFINITIONS, buildStatTimeSeries } from "@/lib/stats/timeSeries";
import { computeDistribution } from "@/lib/stats/distribution";
import { DistributionChart } from "@/components/charts/DistributionChart";
import { SERIES_COLOR } from "@/lib/stats/chartColors";

const DISTRIBUTION_SERIES_KEYS = [
  "goals_total",
  "goals_for",
  "goals_against",
  "corners_total",
  "corners_for",
  "corners_against",
  "yellow_cards_total",
];

const DEFINITIONS = STAT_SERIES_DEFINITIONS.filter((d) => DISTRIBUTION_SERIES_KEYS.includes(d.key));

/**
 * Bloco D — Distribuição. Histograma de faixas (ver `lib/stats/distribution.ts`
 * para a regra de construção das faixas, determinística e igual para todas
 * as estatísticas) para as estatísticas numéricas principais. Os percentuais
 * são sempre "frequência observada nesta amostra" — nunca probabilidade.
 */
export function DistributionSection({ home, away }: { home: TeamAnalysisBlock; away: TeamAnalysisBlock }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Distribuição</h3>
        <p className="mt-1 text-xs text-slate-500">
          Frequência histórica observada por faixa de valor, na amostra selecionada acima. As faixas são
          calculadas por uma regra determinística (mesma regra para todas as estatísticas — ver o rodapé de
          cada gráfico). Estes percentuais descrevem apenas o que já aconteceu na amostra — não são
          probabilidade nem previsão.
        </p>
      </div>

      {DEFINITIONS.map((def) => {
        const homeValues = buildStatTimeSeries(home.matches, def).map((p) => p.value);
        const awayValues = buildStatTimeSeries(away.matches, def).map((p) => p.value);
        const homeDist = computeDistribution(homeValues, home.matchesUsed);
        const awayDist = computeDistribution(awayValues, away.matchesUsed);

        return (
          <div key={def.key} className="space-y-3 rounded-lg border border-white/10 bg-white/[0.02] p-4">
            <p className="text-sm font-semibold text-white">{def.label}</p>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-medium text-slate-300">{home.teamName ?? "Mandante"} (em casa)</p>
                {homeDist ? (
                  <DistributionChart
                    title={def.shortLabel}
                    color={SERIES_COLOR.home}
                    bars={homeDist.buckets.map((b) => ({ label: b.label, total: b.count, percentage: b.percentage }))}
                    available={homeDist.available}
                    total={homeDist.total}
                  />
                ) : (
                  <p className="text-xs text-slate-500">Dados insuficientes (0/{home.matchesUsed}).</p>
                )}
              </div>
              <div>
                <p className="mb-2 text-xs font-medium text-slate-300">{away.teamName ?? "Visitante"} (fora)</p>
                {awayDist ? (
                  <DistributionChart
                    title={def.shortLabel}
                    color={SERIES_COLOR.away}
                    bars={awayDist.buckets.map((b) => ({ label: b.label, total: b.count, percentage: b.percentage }))}
                    available={awayDist.available}
                    total={awayDist.total}
                  />
                ) : (
                  <p className="text-xs text-slate-500">Dados insuficientes (0/{away.matchesUsed}).</p>
                )}
              </div>
            </div>
            <p className="text-[10px] leading-snug text-slate-600">
              Faixas: valores individuais a partir do mínimo observado na amostra, agrupando o restante numa
              faixa final aberta quando a amplitude é grande (regra em lib/stats/distribution.ts). Percentual
              = frequência observada dentro da amostra — não é probabilidade.
            </p>
          </div>
        );
      })}
    </div>
  );
}
