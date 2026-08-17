import "server-only";
import {
  sportmonksGetWithResilientIncludes,
  SportmonksApiError,
} from "@/lib/sportmonks/client";
import { memoryCache } from "@/lib/cache/memoryCache";
import type { SportmonksTeam } from "@/lib/sportmonks/types";

export interface TeamSearchResultItem {
  id: number;
  name: string;
  imagePath: string | null;
  country: string | null;
  mainCompetition: string | null;
}

const SEARCH_CACHE_TTL_SECONDS = 300; // 5 minutos

/**
 * Busca equipes por nome (qualquer equipe disponível na Sportmonks — nada
 * fixo/hardcoded). Endpoint: GET /teams/search/{query}
 *
 * Um único request já traz, via includes, país e competição principal
 * (a liga da temporada ativa mais recente), o suficiente para o usuário
 * desambiguar entre times de mesmo nome em países diferentes.
 */
export async function searchTeams(query: string): Promise<{
  results: TeamSearchResultItem[];
  includesUnavailable: { include: string; reason: string }[];
  cacheHit: boolean;
}> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { results: [], includesUnavailable: [], cacheHit: false };
  }

  const cacheKey = `team-search:${trimmed.toLowerCase()}`;

  const { value, hit } = await memoryCache.getOrSet(
    cacheKey,
    SEARCH_CACHE_TTL_SECONDS,
    async () => {
      try {
        const { data, includesUnavailable } = await sportmonksGetWithResilientIncludes<
          SportmonksTeam[]
        >(`/teams/search/${encodeURIComponent(trimmed)}`, ["country", "activeseasons.league"]);

        const results: TeamSearchResultItem[] = (data.data ?? []).map((team) => {
          const activeSeason = team.activeseasons?.find((s) => s.league?.name);
          return {
            id: team.id,
            name: team.name,
            imagePath: team.image_path ?? null,
            country: team.country?.name ?? null,
            mainCompetition: activeSeason?.league?.name ?? null,
          };
        });

        return { results, includesUnavailable };
      } catch (err) {
        // "nenhum resultado" não é um erro de sistema — devolve lista vazia.
        if (err instanceof SportmonksApiError && (err.status === 404 || err.status === 422)) {
          return { results: [], includesUnavailable: [] };
        }
        throw err;
      }
    }
  );

  return { ...value, cacheHit: hit };
}
