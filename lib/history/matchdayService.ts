import "server-only";
import { sportmonksGetWithResilientIncludes } from "@/lib/sportmonks/client";
import { memoryCache } from "@/lib/cache/memoryCache";
import { isFinishedState } from "@/lib/sportmonks/fixtureStates";
import { getTeamCoverage, combineFixtureCoverage, type FixtureCoverageBadge } from "./coverageService";
import type { SportmonksFixture } from "@/lib/sportmonks/types";

const MATCHDAY_CACHE_TTL_SECONDS = 120;

export interface MatchdayFixture {
  fixtureId: number;
  competition: string | null;
  kickoff: string | null;
  statusName: string | null;
  isFinished: boolean;
  homeTeam: { id: number; name: string | null; imagePath: string | null };
  awayTeam: { id: number; name: string | null; imagePath: string | null };
  coverage: FixtureCoverageBadge;
}

async function fetchRawFixturesForDate(date: string): Promise<{
  fixtures: MatchdayFixture[];
  listRequestsUsed: number;
}> {
  const { data, httpRequestsMade } = await sportmonksGetWithResilientIncludes<SportmonksFixture[]>(
    `/fixtures/date/${date}`,
    ["participants", "league", "state"],
    { per_page: "50" }
  );

  const fixtures = (data.data ?? []).map((f) => {
    const home = f.participants?.find((p) => p.meta?.location === "home") ?? null;
    const away = f.participants?.find((p) => p.meta?.location === "away") ?? null;
    return {
      fixtureId: f.id,
      competition: f.league?.name ?? null,
      kickoff: f.starting_at ?? null,
      statusName: f.state?.name ?? f.state?.state ?? null,
      isFinished: isFinishedState(f.state_id),
      homeTeam: { id: home?.id ?? 0, name: home?.name ?? null, imagePath: home?.image_path ?? null },
      awayTeam: { id: away?.id ?? 0, name: away?.name ?? null, imagePath: away?.image_path ?? null },
      coverage: "red" as FixtureCoverageBadge, // placeholder, preenchido depois
    };
  });

  return { fixtures, listRequestsUsed: httpRequestsMade };
}

/**
 * Busca os jogos de uma data + classifica a cobertura de dados de cada um.
 *
 * Estratégia de requisições:
 * 1. Uma chamada para listar os fixtures do dia.
 * 2. Uma chamada de histórico por EQUIPE ÚNICA envolvida nesses fixtures
 *    (deduplicado — se duas partidas do dia compartilhassem uma equipe,
 *    o que não deveria acontecer numa mesma rodada, ainda assim só
 *    consultaríamos 1 vez). Essas chamadas reaproveitam o MESMO cache
 *    (por teamId) usado pela Análise da Equipe e pela Análise da Partida —
 *    ou seja, isto pré-aquece o cache para quando o usuário clicar em
 *    ANALISAR, ao invés de gerar trabalho descartável.
 */
export async function getMatchday(date: string): Promise<{
  fixtures: MatchdayFixture[];
  requestsUsed: number;
  teamsChecked: number;
  cacheHitsForTeams: number;
}> {
  const cacheKey = `matchday-list:${date}`;
  const { value: listValue, hit: listCacheHit } = await memoryCache.getOrSet(
    cacheKey,
    MATCHDAY_CACHE_TTL_SECONDS,
    () => fetchRawFixturesForDate(date)
  );
  const listRequestsUsed = listCacheHit ? 0 : listValue.listRequestsUsed;

  const uniqueTeamIds = Array.from(
    new Set(listValue.fixtures.flatMap((f) => [f.homeTeam.id, f.awayTeam.id]).filter((id) => id > 0))
  );

  const coverageResults = await Promise.all(
    uniqueTeamIds.map(async (teamId) => {
      const { coverage, requestsUsed, cacheHit } = await getTeamCoverage(teamId);
      return { teamId, coverage, requestsUsed, cacheHit };
    })
  );

  const coverageByTeam = new Map(coverageResults.map((r) => [r.teamId, r.coverage]));

  const fixtures: MatchdayFixture[] = listValue.fixtures.map((f) => {
    const homeCoverage = coverageByTeam.get(f.homeTeam.id)?.level ?? "none";
    const awayCoverage = coverageByTeam.get(f.awayTeam.id)?.level ?? "none";
    return { ...f, coverage: combineFixtureCoverage(homeCoverage, awayCoverage) };
  });

  const teamRequestsUsed = coverageResults.reduce((sum, r) => sum + r.requestsUsed, 0);
  const cacheHitsForTeams = coverageResults.filter((r) => r.cacheHit).length;

  return {
    fixtures,
    requestsUsed: listRequestsUsed + teamRequestsUsed,
    teamsChecked: uniqueTeamIds.length,
    cacheHitsForTeams,
  };
}
