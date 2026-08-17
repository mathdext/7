/**
 * Estrutura própria do sistema para representar uma partida histórica de uma
 * equipe, já normalizada a partir da resposta bruta da Sportmonks.
 *
 * Princípio inegociável desta camada: se o dado não veio da API, o campo é
 * `null`. Nunca `0`, nunca inventado, nunca "estimado". Isso é o que permite
 * que a camada de médias/frequências (lib/history/aggregations.ts) saiba
 * distinguir "sofreu 0 faltas" de "não temos dado de faltas para este jogo".
 */

export type VenueType = "home" | "away";
export type MatchResult = "WIN" | "DRAW" | "LOSS";

export interface HistoricalMatch {
  fixtureId: number;
  date: string | null;
  competition: string | null;
  competitionId: number | null;
  season: string | null;
  seasonId: number | null;
  round: string | null;

  teamId: number;
  teamName: string | null;
  opponentId: number | null;
  opponentName: string | null;

  /** true = a equipe analisada jogou em casa; false = fora. */
  isHome: boolean | null;
  /** Equivalente a isHome, mas como enum — algumas partes da UI/exports preferem string. */
  venueType: VenueType | null;

  /** WIN/DRAW/LOSS da perspectiva da equipe analisada (teamId). null se não dá pra calcular. */
  result: MatchResult | null;

  goalsFor: number | null;
  goalsAgainst: number | null;

  /**
   * Gols por tempo — vêm EXCLUSIVAMENTE do include "scores" da Sportmonks,
   * usando as descrições "1ST_HALF" e "2ND_HALF_ONLY" (valores explícitos e
   * já separados por período que o próprio provedor entrega — nós não
   * subtraímos nem inferimos nada). Ver comentário detalhado em
   * lib/history/normalizer.ts sobre por que NÃO usamos a descrição
   * "2ND_HALF" (que, apesar do nome, repete o placar final da partida).
   * null quando a Sportmonks não devolveu esses períodos para o jogo.
   */
  goalsForFirstHalf: number | null;
  goalsForSecondHalf: number | null;
  goalsAgainstFirstHalf: number | null;
  goalsAgainstSecondHalf: number | null;

  cornersFor: number | null;
  cornersAgainst: number | null;
  cornersTotal: number | null;

  yellowCardsFor: number | null;
  yellowCardsAgainst: number | null;
  yellowCardsTotal: number | null;

  redCardsFor: number | null;
  redCardsAgainst: number | null;
  redCardsTotal: number | null;

  foulsFor: number | null;
  foulsAgainst: number | null;
  foulsTotal: number | null;

  shotsFor: number | null;
  shotsAgainst: number | null;

  shotsOnTargetFor: number | null;
  shotsOnTargetAgainst: number | null;

  possessionFor: number | null;
  possessionAgainst: number | null;

  xgFor: number | null;
  xgAgainst: number | null;

  referee: string | null;
  venueName: string | null;
  statusName: string | null;
}

export interface TeamInfo {
  id: number;
  name: string | null;
  imagePath: string | null;
  country: string | null;
  mainCompetition: string | null;
}

/** Filtro de mandante/visitante — a arquitetura já suporta os 3 modos pedidos. */
export type VenueFilter = "all" | "home" | "away";

export function filterMatchesByVenue(
  matches: HistoricalMatch[],
  venue: VenueFilter
): HistoricalMatch[] {
  if (venue === "all") return matches;
  return matches.filter((m) => m.venueType === venue);
}
