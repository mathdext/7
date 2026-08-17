/**
 * Catálogo das estatísticas que o projeto final precisa.
 *
 * Cada item mapeia para um `type_id` real da Sportmonks API 3.0
 * (endpoint /core/types, filtrado por grupo "fixture"/"statistic").
 * Os IDs abaixo foram confirmados na documentação oficial em:
 * https://docs.sportmonks.com/football/tutorials-and-guides/tutorials/statistics/statistics-types
 *
 * IMPORTANTE: isto é apenas o CATÁLOGO do que vamos procurar na resposta.
 * Se um type_id não aparecer nos dados retornados pela API para uma
 * partida específica, o sistema NUNCA inventa o valor — ele reporta
 * explicitamente que aquela estatística não foi encontrada.
 */

export interface StatCatalogEntry {
  /** chave interna usada no sistema final */
  key: string;
  /** rótulo em português exibido na tela */
  label: string;
  /** type_id correspondente na Sportmonks */
  typeId: number;
  /** código/nome técnico usado pela Sportmonks, para referência */
  sportmonksCode: string;
  /** unidade de exibição, quando aplicável */
  unit?: "count" | "percent";
}

export const STAT_CATALOG: StatCatalogEntry[] = [
  { key: "goals", label: "Gols", typeId: 52, sportmonksCode: "goals", unit: "count" },
  { key: "corners", label: "Escanteios", typeId: 34, sportmonksCode: "corners", unit: "count" },
  { key: "yellow_cards", label: "Cartões amarelos", typeId: 84, sportmonksCode: "yellowcards", unit: "count" },
  { key: "red_cards", label: "Cartões vermelhos", typeId: 83, sportmonksCode: "redcards", unit: "count" },
  { key: "fouls", label: "Faltas", typeId: 56, sportmonksCode: "fouls", unit: "count" },
  { key: "shots_total", label: "Finalizações", typeId: 42, sportmonksCode: "shots-total", unit: "count" },
  { key: "shots_on_target", label: "Finalizações no alvo", typeId: 86, sportmonksCode: "shots-on-target", unit: "count" },
  { key: "ball_possession", label: "Posse de bola", typeId: 45, sportmonksCode: "ball-possession", unit: "percent" },
  { key: "expected_goals", label: "xG (gols esperados)", typeId: 5304, sportmonksCode: "expected-goals", unit: "count" },
];

/** Campos que não vêm do include "statistics", mas de outras partes da resposta. */
export const NON_STATISTIC_FIELDS = [
  { key: "result", label: "Resultado da partida", source: "scores / result_info" },
  { key: "home_team", label: "Mandante", source: "participants (meta.location = home)" },
  { key: "away_team", label: "Visitante", source: "participants (meta.location = away)" },
  { key: "kickoff", label: "Data e horário", source: "starting_at" },
  { key: "competition", label: "Competição", source: "league" },
  { key: "season", label: "Temporada", source: "season" },
  { key: "round", label: "Rodada", source: "round" },
  { key: "referee", label: "Árbitro", source: "referees" },
];
