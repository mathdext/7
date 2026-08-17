import type { MatchdayFixture } from "./matchdayService";

export interface MatchdayResponse {
  date: string;
  endpointsUsed: string[];
  count: number;
  fixtures: MatchdayFixture[];
  requestsUsed: number;
  teamsChecked: number;
  cacheHitsForTeams: number;
}

export interface MatchAnalysisApiResponse {
  endpointsUsed: string[];
  analysis: import("./matchAnalysisService").MatchAnalysisResult;
}
