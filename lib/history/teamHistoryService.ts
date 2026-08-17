import "server-only";
import { sportmonksGetWithResilientIncludes } from "@/lib/sportmonks/client";
import { memoryCache } from "@/lib/cache/memoryCache";
import { isFinishedState } from "@/lib/sportmonks/fixtureStates";
import type { SportmonksTeam } from "@/lib/sportmonks/types";
import { normalizeFixtureToHistoricalMatch } from "./normalizer";
import type { HistoricalMatch, TeamInfo, VenueFilter } from "./historicalMatch";
import { filterMatchesByVenue } from "./historicalMatch";

const HISTORY_CACHE_TTL_SECONDS = 600; // 10 minutos

/**
 * DECISÃO DE ARQUITETURA: por que `GET /teams/{id}?include=latest.*` em vez
 * de `GET /fixtures/between/{start}/{end}` filtrado por participante?
 *
 * 1. `latest` é uma relação da própria Sportmonks pensada exatamente para
 *    "últimos jogos de um time" — na prática testamos e ela já devolve só
 *    partidas com state_id=5 (Full-Time), ordenadas da mais recente para a
 *    mais antiga, até 40 partidas — mais que suficiente para 5/10/15.
 * 2. `fixtures/between` exige que a gente ADIVINHE uma janela de datas
 *    (quantos meses voltar?) para garantir N jogos finalizados, o que tende
 *    a gerar chamadas extras (over-fetch) ou insuficientes (under-fetch) —
 *    e ainda exige filtrar client-side por participante.
 * 3. Includes aninhados (`latest.statistics.type`, `latest.scores`,
 *    `latest.referees.referee` etc.) funcionam sobre `latest` exatamente
 *    como funcionam sobre `/fixtures/{id}` — ou seja, com UMA ÚNICA
 *    requisição HTTP já trazemos time + até 40 jogos + estatísticas +
 *    placares + árbitros + estádio. Isso é o requisito de performance do
 *    projeto ("não fazer dezenas de requisições") atendido da forma mais
 *    direta possível.
 *
 * Ainda assim, filtramos por `isFinishedState` explicitamente no código
 * abaixo — não confiamos cegamente que `latest` sempre vai devolver só
 * partidas finalizadas em todo caso (ex: uma partida suspensa/aguardando
 * retomada poderia, em tese, aparecer). Defesa em profundidade.
 */
const DESIRED_INCLUDES = [
  "country",
  "activeseasons.league",
  "latest.participants",
  "latest.league",
  "latest.season",
  "latest.round",
  "latest.venue",
  "latest.state",
  "latest.scores",
  "latest.statistics.type",
  "latest.referees.referee",
  "latest.referees.type",
];

export interface TeamHistoryResult {
  team: TeamInfo;
  /** todas as partidas finalizadas normalizadas, já ordenadas da mais recente pra mais antiga */
  allFinishedMatches: HistoricalMatch[];
  /** allFinishedMatches após aplicar o filtro de mandante/visitante e o limite pedido */
  matches: HistoricalMatch[];
  includesUsed: string[];
  includesUnavailable: { include: string; reason: string }[];
  cacheHit: boolean;
  /** requisições HTTP reais feitas à Sportmonks nesta chamada (0 se veio do cache) */
  requestsUsed: number;
}

async function fetchRawTeamHistory(teamId: number): Promise<{
  team: TeamInfo;
  allFinishedMatches: HistoricalMatch[];
  includesUsed: string[];
  includesUnavailable: { include: string; reason: string }[];
  httpRequestsMade: number;
}> {
  const { data, includesUsed, includesUnavailable, httpRequestsMade } =
    await sportmonksGetWithResilientIncludes<SportmonksTeam>(`/teams/${teamId}`, DESIRED_INCLUDES);

  const rawTeam = data.data;

  const team: TeamInfo = {
    id: rawTeam.id,
    name: rawTeam.name ?? null,
    imagePath: rawTeam.image_path ?? null,
    country: rawTeam.country?.name ?? null,
    mainCompetition:
      rawTeam.activeseasons?.find((s) => s.league?.name)?.league?.name ?? null,
  };

  const rawFixtures = rawTeam.latest ?? [];

  const finishedFixtures = rawFixtures.filter((f) => isFinishedState(f.state_id));

  const normalized = finishedFixtures
    .map((f) => normalizeFixtureToHistoricalMatch(f, teamId))
    .filter((m): m is HistoricalMatch => m !== null)
    // defesa extra: garante ordem cronológica decrescente (mais recente primeiro),
    // mesmo que a API já devolva assim.
    .sort((a, b) => {
      const dateA = a.date ? new Date(a.date.replace(" ", "T") + "Z").getTime() : 0;
      const dateB = b.date ? new Date(b.date.replace(" ", "T") + "Z").getTime() : 0;
      return dateB - dateA;
    });

  return { team, allFinishedMatches: normalized, includesUsed, includesUnavailable, httpRequestsMade };
}

/**
 * Retorna o histórico de uma equipe: até `limit` partidas finalizadas mais
 * recentes, opcionalmente filtradas por mandante/visitante.
 *
 * Usa cache em memória por teamId (não por limit/venue) — buscamos sempre o
 * conjunto completo de partidas recentes (até 40) uma vez, e cortamos/filtramos
 * em memória depois. Assim, trocar de "10" pra "15" ou de "geral" pra "mandante"
 * na UI não gera uma nova requisição à Sportmonks dentro da janela de cache.
 */
export async function getTeamHistory(
  teamId: number,
  limit: number,
  venue: VenueFilter = "all"
): Promise<TeamHistoryResult> {
  const cacheKey = `team-history:${teamId}`;

  const { value, hit } = await memoryCache.getOrSet(cacheKey, HISTORY_CACHE_TTL_SECONDS, () =>
    fetchRawTeamHistory(teamId)
  );

  const filtered = filterMatchesByVenue(value.allFinishedMatches, venue);
  const matches = filtered.slice(0, limit);

  return {
    team: value.team,
    allFinishedMatches: value.allFinishedMatches,
    matches,
    includesUsed: value.includesUsed,
    includesUnavailable: value.includesUnavailable,
    cacheHit: hit,
    // Se veio do cache, 0 requisições novas à Sportmonks nesta chamada.
    // Se não veio, reportamos o número real de chamadas HTTP feitas — 1 na
    // maioria dos casos, ou mais se algum include precisou ser removido e a
    // chamada refeita (ver sportmonksGetWithResilientIncludes).
    requestsUsed: hit ? 0 : value.httpRequestsMade,
  };
}
