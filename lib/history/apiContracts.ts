import type { HistoricalMatch, TeamInfo, VenueFilter } from "./historicalMatch";
import type { StatAverage, FrequencyRow } from "./aggregations";
import type { IncludeUnavailable } from "@/lib/sportmonks/apiContracts";

export interface TeamSearchResultItem {
  id: number;
  name: string;
  imagePath: string | null;
  country: string | null;
  mainCompetition: string | null;
}

export interface TeamSearchResponse {
  query: string;
  endpointUsed: string;
  count: number;
  results: TeamSearchResultItem[];
  includesUnavailable: IncludeUnavailable[];
  cacheHit: boolean;
}

export interface TeamHistoryResponse {
  endpointUsed: string;
  includesUsed: string[];
  includesUnavailable: IncludeUnavailable[];
  cacheHit: boolean;
  requestsUsed: number;
  team: TeamInfo;
  limitRequested: number;
  venueFilter: VenueFilter;
  totalFinishedMatchesAvailable: number;
  matchesReturned: number;
  matches: HistoricalMatch[];
  averages: StatAverage[];
  frequencies: FrequencyRow[];
}

export interface ApiErrorResponse {
  error: string;
  status?: number;
  sportmonksBody?: unknown;
}
