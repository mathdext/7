import type { HistoricalMatch } from "./historicalMatch";

/**
 * Quebra de gols por tempo (1º/2º) — SOMENTE gols, por enquanto.
 *
 * Não fazemos essa quebra para escanteios, cartões, faltas, finalizações ou
 * posse: o include "statistics" da Sportmonks entrega esses valores como um
 * total único por partida, sem period/tempo associado. Tentar "estimar"
 * quanto disso aconteceu no 1º ou 2º tempo seria inventar dado que a API
 * não fornece — o que este sistema explicitamente não faz. Só gols têm uma
 * fonte confiável e explicitamente separada por período (o include
 * "scores", com as descrições "1ST_HALF" e "2ND_HALF_ONLY" — ver
 * lib/history/normalizer.ts para os detalhes/armadilha verificada).
 */

export interface HalfSplitMetric {
  /** soma bruta do período, só sobre as partidas com dado disponível */
  total: number;
  /** média por partida — dividida apenas pelas partidas com dado disponível, nunca pelo total da amostra */
  avgPerMatch: number | null;
  /** % do total de gols (1ºT + 2ºT) que ocorreu neste período, calculado sobre a mesma amostra com dado disponível */
  percentageOfGoals: number | null;
}

export interface GoalTimingBreakdown {
  /** quantas partidas foram consideradas na amostra selecionada (5/10/15) */
  matchesConsidered: number;
  /** quantas dessas partidas tinham a quebra 1ºT/2ºT disponível na Sportmonks */
  matchesWithData: number;
  goalsForFirstHalf: HalfSplitMetric;
  goalsForSecondHalf: HalfSplitMetric;
  goalsAgainstFirstHalf: HalfSplitMetric;
  goalsAgainstSecondHalf: HalfSplitMetric;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function buildMetric(total: number, matchesWithData: number, totalBothHalves: number): HalfSplitMetric {
  return {
    total,
    avgPerMatch: matchesWithData > 0 ? round1(total / matchesWithData) : null,
    percentageOfGoals: totalBothHalves > 0 ? round1((total / totalBothHalves) * 100) : null,
  };
}

export function computeGoalTimingBreakdown(matches: HistoricalMatch[]): GoalTimingBreakdown {
  // Uma partida só entra na quebra por tempo se TODOS os 4 valores
  // (1ºT/2ºT, a favor/contra) vieram preenchidos — isto evita misturar,
  // numa mesma soma, uma partida com dado parcial (ex: só 1ºT disponível).
  const matchesWithData = matches.filter(
    (m) =>
      m.goalsForFirstHalf !== null &&
      m.goalsForSecondHalf !== null &&
      m.goalsAgainstFirstHalf !== null &&
      m.goalsAgainstSecondHalf !== null
  );

  const sum = (values: (number | null)[]) =>
    values.reduce((acc: number, v) => acc + (v ?? 0), 0);

  const forFirstTotal = sum(matchesWithData.map((m) => m.goalsForFirstHalf));
  const forSecondTotal = sum(matchesWithData.map((m) => m.goalsForSecondHalf));
  const againstFirstTotal = sum(matchesWithData.map((m) => m.goalsAgainstFirstHalf));
  const againstSecondTotal = sum(matchesWithData.map((m) => m.goalsAgainstSecondHalf));

  const forBothHalvesTotal = forFirstTotal + forSecondTotal;
  const againstBothHalvesTotal = againstFirstTotal + againstSecondTotal;

  return {
    matchesConsidered: matches.length,
    matchesWithData: matchesWithData.length,
    goalsForFirstHalf: buildMetric(forFirstTotal, matchesWithData.length, forBothHalvesTotal),
    goalsForSecondHalf: buildMetric(forSecondTotal, matchesWithData.length, forBothHalvesTotal),
    goalsAgainstFirstHalf: buildMetric(againstFirstTotal, matchesWithData.length, againstBothHalvesTotal),
    goalsAgainstSecondHalf: buildMetric(againstSecondTotal, matchesWithData.length, againstBothHalvesTotal),
  };
}
