"use client";

import type { TeamAnalysisBlock } from "@/lib/history/matchAnalysisService";
import { STAT_SERIES_DEFINITIONS, buildStatTimeSeries } from "@/lib/stats/timeSeries";
import { StatisticsSummary } from "@/components/charts/StatisticsSummary";
import type { HistoricalMatch } from "@/lib/history/historicalMatch";

const SPLIT_SERIES_KEYS = ["goals_total", "corners_total", "yellow_cards_total", "possession_for"];
const DEFINITIONS = STAT_SERIES_DEFINITIONS.filter((d) => SPLIT_SERIES_KEYS.includes(d.key));

function TeamSplit({
  teamName,
  homeMatches,
  homeMatchesUsed,
  awayMatches,
  awayMatchesUsed,
}: {
  teamName: string | null;
  homeMatches: HistoricalMatch[];
  homeMatchesUsed: number;
  awayMatches: HistoricalMatch[];
  awayMatchesUsed: number;
}) {
  return (
    <div className="min-w-0 flex-1 space-y-4 rounded-lg border border-white/10 bg-white/5 p-4">
      <p className="text-sm font-semibold text-white">{teamName ?? "—"}</p>
      {DEFINITIONS.map((def) => {
        const homeValues = buildStatTimeSeries(homeMatches, def).map((p) => p.value);
        const awayValues = buildStatTimeSeries(awayMatches, def).map((p) => p.value);
        return (
          <div key={def.key} className="space-y-3 border-t border-white/5 pt-3 first:border-t-0 first:pt-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{def.label}</p>
            <div className="space-y-3">
              <div>
                <p className="mb-1 text-[10px] uppercase tracking-wide text-slate-500">Em casa</p>
                <StatisticsSummary unit={def.unit} values={homeValues} totalMatches={homeMatchesUsed} />
              </div>
              <div>
                <p className="mb-1 text-[10px] uppercase tracking-wide text-slate-500">Fora</p>
                <StatisticsSummary unit={def.unit} values={awayValues} totalMatches={awayMatchesUsed} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Bloco F — Comparação Casa x Fora. Para CADA equipe (mandante e visitante
 * desta partida), compara o desempenho histórico da própria equipe jogando
 * em casa vs. jogando fora — dois contextos de mando da MESMA equipe, nunca
 * mandante-vs-visitante (essa comparação já existe nos Blocos A-C). Usa
 * `matches` (contexto desta partida) e `matchesOtherVenue` (contexto
 * oposto, mesma equipe) — os dois já vêm prontos da API, sem nenhuma
 * chamada nova à Sportmonks. Nenhuma conclusão automática é gerada sobre
 * qual contexto é "melhor".
 */
export function HomeAwaySplitSection({ home, away }: { home: TeamAnalysisBlock; away: TeamAnalysisBlock }) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Comparação casa x fora</h3>
        <p className="mt-1 text-xs text-slate-500">
          Desempenho histórico de cada equipe em cada contexto de mando (independente desta partida) — só
          descreve diferenças observadas, sem indicar qual contexto é melhor.
        </p>
      </div>
      <div className="flex flex-col gap-4 md:flex-row">
        <TeamSplit
          teamName={home.teamName}
          homeMatches={home.matches}
          homeMatchesUsed={home.matchesUsed}
          awayMatches={home.matchesOtherVenue}
          awayMatchesUsed={home.matchesOtherVenue.length}
        />
        <TeamSplit
          teamName={away.teamName}
          homeMatches={away.matchesOtherVenue}
          homeMatchesUsed={away.matchesOtherVenue.length}
          awayMatches={away.matches}
          awayMatchesUsed={away.matchesUsed}
        />
      </div>
    </div>
  );
}
