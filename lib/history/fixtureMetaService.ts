import "server-only";
import { sportmonksGetWithResilientIncludes } from "@/lib/sportmonks/client";
import { memoryCache } from "@/lib/cache/memoryCache";
import { isFinishedState } from "@/lib/sportmonks/fixtureStates";
import type { SportmonksFixture } from "@/lib/sportmonks/types";

const FIXTURE_META_CACHE_TTL_SECONDS = 120; // 2 minutos — metadados mudam pouco, mas status pode mudar

/**
 * Metadados "leves" de um fixture: só o suficiente para identificar
 * automaticamente mandante/visitante e o contexto da partida (competição,
 * temporada, rodada, data, venue). Não busca estatísticas/placar/árbitro
 * desta partida — isso é responsabilidade do estágio 1 (Teste de Integração),
 * não da Análise de Partida, que compara o HISTÓRICO PASSADO dos dois times.
 */
export interface FixtureMeta {
  fixtureId: number;
  competition: string | null;
  competitionId: number | null;
  season: string | null;
  round: string | null;
  kickoff: string | null;
  venueName: string | null;
  statusName: string | null;
  isFinished: boolean;
  homeTeam: { id: number; name: string | null; imagePath: string | null };
  awayTeam: { id: number; name: string | null; imagePath: string | null };
}

const DESIRED_INCLUDES = ["participants", "league", "season", "round", "venue", "state"];

async function fetchFixtureMeta(
  fixtureId: number
): Promise<{ meta: FixtureMeta; includesUnavailable: { include: string; reason: string }[]; httpRequestsMade: number }> {
  const { data, includesUnavailable, httpRequestsMade } =
    await sportmonksGetWithResilientIncludes<SportmonksFixture>(`/fixtures/${fixtureId}`, DESIRED_INCLUDES);

  const fixture = data.data;
  const home = fixture.participants?.find((p) => p.meta?.location === "home") ?? null;
  const away = fixture.participants?.find((p) => p.meta?.location === "away") ?? null;

  const meta: FixtureMeta = {
    fixtureId: fixture.id,
    competition: fixture.league?.name ?? null,
    competitionId: fixture.league?.id ?? fixture.league_id ?? null,
    season: fixture.season?.name ?? null,
    round: fixture.round?.name ?? null,
    kickoff: fixture.starting_at ?? null,
    venueName: fixture.venue?.name ?? null,
    statusName: fixture.state?.name ?? fixture.state?.state ?? null,
    isFinished: isFinishedState(fixture.state_id),
    homeTeam: { id: home?.id ?? 0, name: home?.name ?? null, imagePath: home?.image_path ?? null },
    awayTeam: { id: away?.id ?? 0, name: away?.name ?? null, imagePath: away?.image_path ?? null },
  };

  return { meta, includesUnavailable, httpRequestsMade };
}

export async function getFixtureMeta(fixtureId: number): Promise<{
  meta: FixtureMeta;
  includesUnavailable: { include: string; reason: string }[];
  cacheHit: boolean;
  requestsUsed: number;
}> {
  const cacheKey = `fixture-meta:${fixtureId}`;
  const { value, hit } = await memoryCache.getOrSet(cacheKey, FIXTURE_META_CACHE_TTL_SECONDS, () =>
    fetchFixtureMeta(fixtureId)
  );
  return {
    meta: value.meta,
    includesUnavailable: value.includesUnavailable,
    cacheHit: hit,
    requestsUsed: hit ? 0 : value.httpRequestsMade,
  };
}
