import "server-only";
import { getFixtureMeta } from "./fixtureMetaService";
import { getTeamHistory } from "./teamHistoryService";
import { computeAverages, computeFrequencies, type StatAverage, type FrequencyRow } from "./aggregations";
import { computeGoalTimingBreakdown, type GoalTimingBreakdown } from "./timingAggregations";
import { filterMatchesByVenue, type HistoricalMatch, type VenueFilter } from "./historicalMatch";

const EVOLUTION_LIMITS = [5, 10, 15] as const;

export interface EvolutionEntry {
  limit: (typeof EVOLUTION_LIMITS)[number];
  matchesUsed: number;
  averages: StatAverage[];
}

export interface TeamAnalysisBlock {
  teamId: number;
  teamName: string | null;
  imagePath: string | null;
  venue: "home" | "away";
  limitRequested: number;
  matchesUsed: number;
  totalFinishedAvailable: number;
  /** true quando encontramos MENOS jogos do que o limite pedido (amostra menor que o solicitado) */
  sampleBelowRequested: boolean;
  averages: StatAverage[];
  frequencies: FrequencyRow[];
  goalTiming: GoalTimingBreakdown;
  matches: HistoricalMatch[];
  /**
   * "Evolução Recente": médias recalculadas para os últimos 5/10/15 jogos,
   * SEMPRE a partir de `allFinishedMatches` (já buscado nesta mesma
   * requisição de histórico) — nenhuma chamada nova à Sportmonks é feita
   * para gerar esta comparação, é só reaproveitamento/recorte em memória do
   * mesmo dado já carregado.
   */
  evolution: EvolutionEntry[];
  /**
   * A MESMA equipe (`teamId`), mas no contexto de mando OPOSTO ao desta
   * partida — para o mandante, são os últimos jogos DELE fora de casa; para
   * o visitante, são os últimos jogos DELE em casa. Usado exclusivamente na
   * seção "Casa x Fora" (Bloco F — comparação consolidada da própria
   * equipe em cada contexto de mando), nunca nos gráficos de tendência
   * principais (que continuam usando só `matches`, o contexto correto desta
   * partida). Calculado a partir de `allFinishedMatches`, já em memória —
   * nenhuma chamada nova à Sportmonks.
   */
  matchesOtherVenue: HistoricalMatch[];
}

function buildEvolution(allFinishedMatches: HistoricalMatch[], venue: VenueFilter): EvolutionEntry[] {
  const venueFiltered = filterMatchesByVenue(allFinishedMatches, venue);
  return EVOLUTION_LIMITS.map((limit) => {
    const slice = venueFiltered.slice(0, limit);
    return { limit, matchesUsed: slice.length, averages: computeAverages(slice) };
  });
}

export interface ComparisonRow {
  indicator: string;
  unit: "count" | "percent";
  home: number | null;
  away: number | null;
}

export interface FrequencyComparisonRow {
  label: string;
  home: { occurrences: number; validGames: number; percentage: number | null };
  away: { occurrences: number; validGames: number; percentage: number | null };
}

export interface MatchAnalysisResult {
  fixtureId: number;
  competition: string | null;
  season: string | null;
  round: string | null;
  kickoff: string | null;
  venueName: string | null;
  statusName: string | null;
  limit: number;
  home: TeamAnalysisBlock;
  away: TeamAnalysisBlock;
  comparisonTable: ComparisonRow[];
  frequencyComparison: FrequencyComparisonRow[];
  summarySentences: string[];
  requestsUsed: number;
  cacheHits: { fixtureMeta: boolean; home: boolean; away: boolean };
}

function findAverage(averages: StatAverage[], key: string): StatAverage | undefined {
  return averages.find((a) => a.key === key);
}

function buildComparisonTable(homeAvg: StatAverage[], awayAvg: StatAverage[]): ComparisonRow[] {
  const rows: { indicator: string; key: string; field: "avgFor" | "avgAgainst"; unit: "count" | "percent" }[] = [
    { indicator: "Média de gols marcados", key: "goals", field: "avgFor", unit: "count" },
    { indicator: "Média de gols sofridos", key: "goals", field: "avgAgainst", unit: "count" },
    { indicator: "Média de escanteios a favor", key: "corners", field: "avgFor", unit: "count" },
    { indicator: "Média de escanteios contra", key: "corners", field: "avgAgainst", unit: "count" },
    { indicator: "Média de cartões amarelos", key: "yellow_cards", field: "avgFor", unit: "count" },
    { indicator: "Média de posse de bola", key: "possession", field: "avgFor", unit: "percent" },
  ];

  return rows.map((r) => {
    const h = findAverage(homeAvg, r.key);
    const a = findAverage(awayAvg, r.key);
    return {
      indicator: r.indicator,
      unit: r.unit,
      home: h ? h[r.field] : null,
      away: a ? a[r.field] : null,
    };
  });
}

function buildFrequencyComparison(homeFreq: FrequencyRow[], awayFreq: FrequencyRow[]): FrequencyComparisonRow[] {
  return homeFreq.map((hf) => {
    const af = awayFreq.find((f) => f.key === hf.key);
    return {
      label: hf.label,
      home: { occurrences: hf.occurrences, validGames: hf.validGames, percentage: hf.percentage },
      away: af
        ? { occurrences: af.occurrences, validGames: af.validGames, percentage: af.percentage }
        : { occurrences: 0, validGames: 0, percentage: null },
    };
  });
}

function buildSummarySentences(
  limit: number,
  homeName: string | null,
  awayName: string | null,
  homeAvg: StatAverage[],
  awayAvg: StatAverage[]
): string[] {
  const sentences: string[] = [];
  const home = homeName ?? "o mandante";
  const away = awayName ?? "o visitante";

  function addPair(key: string, label: string, unit: "count" | "percent") {
    const h = findAverage(homeAvg, key);
    const a = findAverage(awayAvg, key);
    const unitSuffix = unit === "percent" ? "%" : "";
    if (h?.avgFor !== null && h?.avgFor !== undefined) {
      sentences.push(
        `Nos últimos ${limit} jogos como mandante, ${home} apresentou média de ${h.avgFor}${unitSuffix} ${label}.`
      );
    }
    if (a?.avgFor !== null && a?.avgFor !== undefined) {
      sentences.push(
        `Nos últimos ${limit} jogos como visitante, ${away} apresentou média de ${a.avgFor}${unitSuffix} ${label}.`
      );
    }
  }

  addPair("goals", "gols marcados", "count");
  addPair("corners", "escanteios a favor", "count");
  addPair("yellow_cards", "cartões amarelos", "count");
  addPair("possession", "de posse de bola", "percent");

  return sentences;
}

export async function getMatchAnalysis(fixtureId: number, limit: number): Promise<MatchAnalysisResult> {
  const { meta, cacheHit: metaCacheHit, requestsUsed: metaRequests } = await getFixtureMeta(fixtureId);

  // As duas buscas de histórico rodam em paralelo — e cada uma reaproveita o
  // cache por teamId já usado pela Análise da Equipe e pelo badge de
  // cobertura em "Jogos de Hoje". Se os dois times já foram consultados
  // antes (dentro do TTL), isto não gera NENHUMA chamada nova à Sportmonks.
  const [homeResult, awayResult] = await Promise.all([
    getTeamHistory(meta.homeTeam.id, limit, "home"),
    getTeamHistory(meta.awayTeam.id, limit, "away"),
  ]);

  const homeAverages = computeAverages(homeResult.matches);
  const awayAverages = computeAverages(awayResult.matches);
  const homeFrequencies = computeFrequencies(homeResult.matches);
  const awayFrequencies = computeFrequencies(awayResult.matches);

  const home: TeamAnalysisBlock = {
    teamId: meta.homeTeam.id,
    teamName: meta.homeTeam.name,
    imagePath: meta.homeTeam.imagePath,
    venue: "home",
    limitRequested: limit,
    matchesUsed: homeResult.matches.length,
    totalFinishedAvailable: homeResult.allFinishedMatches.filter((m) => m.venueType === "home").length,
    sampleBelowRequested: homeResult.matches.length < limit,
    averages: homeAverages,
    frequencies: homeFrequencies,
    goalTiming: computeGoalTimingBreakdown(homeResult.matches),
    matches: homeResult.matches,
    evolution: buildEvolution(homeResult.allFinishedMatches, "home"),
    matchesOtherVenue: filterMatchesByVenue(homeResult.allFinishedMatches, "away").slice(0, limit),
  };

  const away: TeamAnalysisBlock = {
    teamId: meta.awayTeam.id,
    teamName: meta.awayTeam.name,
    imagePath: meta.awayTeam.imagePath,
    venue: "away",
    limitRequested: limit,
    matchesUsed: awayResult.matches.length,
    totalFinishedAvailable: awayResult.allFinishedMatches.filter((m) => m.venueType === "away").length,
    sampleBelowRequested: awayResult.matches.length < limit,
    averages: awayAverages,
    frequencies: awayFrequencies,
    goalTiming: computeGoalTimingBreakdown(awayResult.matches),
    matches: awayResult.matches,
    evolution: buildEvolution(awayResult.allFinishedMatches, "away"),
    matchesOtherVenue: filterMatchesByVenue(awayResult.allFinishedMatches, "home").slice(0, limit),
  };

  return {
    fixtureId,
    competition: meta.competition,
    season: meta.season,
    round: meta.round,
    kickoff: meta.kickoff,
    venueName: meta.venueName,
    statusName: meta.statusName,
    limit,
    home,
    away,
    comparisonTable: buildComparisonTable(homeAverages, awayAverages),
    frequencyComparison: buildFrequencyComparison(homeFrequencies, awayFrequencies),
    summarySentences: buildSummarySentences(limit, meta.homeTeam.name, meta.awayTeam.name, homeAverages, awayAverages),
    requestsUsed: metaRequests + homeResult.requestsUsed + awayResult.requestsUsed,
    cacheHits: { fixtureMeta: metaCacheHit, home: homeResult.cacheHit, away: awayResult.cacheHit },
  };
}
