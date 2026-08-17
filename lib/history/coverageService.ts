import "server-only";
import { getTeamHistory } from "./teamHistoryService";
import type { HistoricalMatch } from "./historicalMatch";

/**
 * Classificação de cobertura de dados por equipe/partida.
 *
 * IMPORTANTE: isto não "inventa" cobertura — é uma leitura objetiva de
 * quantos jogos finalizados a Sportmonks realmente devolveu para o time
 * (via team.latest, já usado pelo motor histórico) e em quantos desses
 * jogos as estatísticas "ricas" (escanteios + cartões) vieram preenchidas.
 * Os limiares abaixo são uma decisão de engenharia, documentada aqui —
 * não um valor mágico escondido.
 */

export const COVERAGE_BASELINE_MATCHES = 10;
/** fração mínima dos últimos jogos (até o baseline) com escanteios+cartões preenchidos para considerar "cobertura plena" */
const RICH_STATS_MIN_RATIO = 0.7;

export type CoverageLevel = "none" | "partial" | "full";
export type FixtureCoverageBadge = "green" | "yellow" | "red";

export interface TeamCoverage {
  teamId: number;
  finishedMatchesAvailable: number; // até 40, vindo de team.latest
  matchesConsidered: number; // min(baseline, finishedMatchesAvailable)
  richStatsMatches: number; // dentre os "matchesConsidered", quantos têm corners E yellowCards não-nulos
  richStatsRatio: number | null;
  level: CoverageLevel;
}

function hasRichStats(m: HistoricalMatch): boolean {
  return m.cornersFor !== null && m.cornersAgainst !== null && m.yellowCardsFor !== null && m.yellowCardsAgainst !== null;
}

export async function getTeamCoverage(teamId: number): Promise<{
  coverage: TeamCoverage;
  requestsUsed: number;
  cacheHit: boolean;
}> {
  // Reaproveita EXATAMENTE o mesmo cache/serviço da Análise da Equipe e da
  // Análise da Partida — teamHistory é cacheado por teamId, então checar
  // cobertura aqui "esquenta" o cache para quando o usuário clicar em
  // ANALISAR, e não gera nenhuma chamada extra depois.
  const result = await getTeamHistory(teamId, COVERAGE_BASELINE_MATCHES, "all");

  const finishedMatchesAvailable = result.allFinishedMatches.length;
  const matchesConsidered = Math.min(COVERAGE_BASELINE_MATCHES, finishedMatchesAvailable);
  const consideredMatches = result.allFinishedMatches.slice(0, matchesConsidered);
  const richStatsMatches = consideredMatches.filter(hasRichStats).length;
  const richStatsRatio = matchesConsidered > 0 ? richStatsMatches / matchesConsidered : null;

  let level: CoverageLevel;
  if (finishedMatchesAvailable === 0) {
    level = "none";
  } else if (finishedMatchesAvailable < COVERAGE_BASELINE_MATCHES || richStatsRatio === null || richStatsRatio < RICH_STATS_MIN_RATIO) {
    level = "partial";
  } else {
    level = "full";
  }

  return {
    coverage: { teamId, finishedMatchesAvailable, matchesConsidered, richStatsMatches, richStatsRatio, level },
    requestsUsed: result.requestsUsed,
    cacheHit: result.cacheHit,
  };
}

export function combineFixtureCoverage(home: CoverageLevel, away: CoverageLevel): FixtureCoverageBadge {
  if (home === "none" || away === "none") return "red";
  if (home === "partial" || away === "partial") return "yellow";
  return "green";
}

export const COVERAGE_BADGE_LABELS: Record<FixtureCoverageBadge, string> = {
  green: "🟢 ANÁLISE DISPONÍVEL",
  yellow: "🟡 DADOS LIMITADOS",
  red: "🔴 FORA DE COBERTURA",
};
