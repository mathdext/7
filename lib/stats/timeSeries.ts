import type { HistoricalMatch } from "@/lib/history/historicalMatch";

/**
 * Camada que transforma `HistoricalMatch[]` (já normalizado, sem nenhuma
 * chamada nova à Sportmonks) em séries temporais partida-a-partida para os
 * gráficos de Tendência + Variabilidade. Puramente derivada de dados já
 * carregados — arquitetura pensada para permitir adicionar mais estatísticas
 * no futuro só acrescentando uma entrada em `STAT_SERIES_DEFINITIONS`.
 */

export type StatUnit = "count" | "percent";

export interface StatSeriesDefinition {
  key: string;
  /** rótulo em maiúsculas usado nos cabeçalhos dos painéis (ex: "ESCANTEIOS TOTAIS") */
  label: string;
  /** rótulo curto usado em eixos/legendas */
  shortLabel: string;
  unit: StatUnit;
  getValue: (m: HistoricalMatch) => number | null;
}

export const STAT_SERIES_DEFINITIONS: StatSeriesDefinition[] = [
  { key: "goals_for", label: "Gols marcados", shortLabel: "Gols marcados", unit: "count", getValue: (m) => m.goalsFor },
  { key: "goals_against", label: "Gols sofridos", shortLabel: "Gols sofridos", unit: "count", getValue: (m) => m.goalsAgainst },
  {
    key: "goals_total",
    label: "Gols totais na partida",
    shortLabel: "Gols totais",
    unit: "count",
    getValue: (m) => (m.goalsFor !== null && m.goalsAgainst !== null ? m.goalsFor + m.goalsAgainst : null),
  },
  { key: "corners_for", label: "Escanteios a favor", shortLabel: "Escanteios a favor", unit: "count", getValue: (m) => m.cornersFor },
  { key: "corners_against", label: "Escanteios contra", shortLabel: "Escanteios contra", unit: "count", getValue: (m) => m.cornersAgainst },
  { key: "corners_total", label: "Escanteios totais", shortLabel: "Escanteios totais", unit: "count", getValue: (m) => m.cornersTotal },
  { key: "yellow_cards_total", label: "Cartões amarelos (total da partida)", shortLabel: "Cartões amarelos", unit: "count", getValue: (m) => m.yellowCardsTotal },
  { key: "possession_for", label: "Posse de bola", shortLabel: "Posse de bola", unit: "percent", getValue: (m) => m.possessionFor },
];

export interface TimeSeriesPoint {
  fixtureId: number;
  /** índice sequencial entre os pontos COM dado disponível (0 = mais antigo) */
  index: number;
  date: string | null;
  opponentName: string | null;
  value: number;
}

/**
 * Constrói a série temporal cronológica (mais antiga → mais recente) de uma
 * estatística a partir de `matches` (que chega das camadas de histórico
 * SEMPRE ordenado do mais recente para o mais antigo — ver
 * `teamHistoryService.ts`). Partidas sem o dado disponível são OMITIDAS da
 * série (nunca viram 0, nunca são interpoladas) — o índice sequencial é
 * recalculado só sobre os pontos que sobram, o que é o que a regressão em
 * `lib/stats/statistics.ts` usa como eixo X. Ver o comentário de
 * `linearRegression` para a justificativa de usar índice sequencial em vez
 * de data real como escala.
 */
export function buildStatTimeSeries(
  matches: HistoricalMatch[],
  definition: StatSeriesDefinition
): TimeSeriesPoint[] {
  // matches vem mais-recente-primeiro; invertemos para ordem cronológica.
  const chronological = [...matches].reverse();

  const points: TimeSeriesPoint[] = [];
  for (const m of chronological) {
    const value = definition.getValue(m);
    if (value === null) continue; // nunca tratar ausência como 0
    points.push({
      fixtureId: m.fixtureId,
      index: points.length,
      date: m.date,
      opponentName: m.opponentName,
      value,
    });
  }
  return points;
}
