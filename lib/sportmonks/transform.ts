import { STAT_CATALOG } from "./statCatalog";
import type { SportmonksFixture, SportmonksParticipant } from "./types";

/** Valor utilitário para deixar explícito, em toda a UI, quando algo é null/ausente. */
export const NOT_AVAILABLE = null;

export interface FixtureSummary {
  id: number;
  leagueName: string | null;
  leagueId: number | null;
  startingAt: string | null;
  homeTeam: string | null;
  awayTeam: string | null;
  statusName: string | null;
  resultInfo: string | null;
}

function findParticipant(
  participants: SportmonksParticipant[] | undefined,
  location: "home" | "away"
): SportmonksParticipant | null {
  if (!participants) return null;
  return participants.find((p) => p.meta?.location === location) ?? null;
}

export function summarizeFixture(fixture: SportmonksFixture): FixtureSummary {
  const home = findParticipant(fixture.participants, "home");
  const away = findParticipant(fixture.participants, "away");

  return {
    id: fixture.id,
    leagueName: fixture.league?.name ?? NOT_AVAILABLE,
    leagueId: fixture.league_id ?? NOT_AVAILABLE,
    startingAt: fixture.starting_at ?? NOT_AVAILABLE,
    homeTeam: home?.name ?? NOT_AVAILABLE,
    awayTeam: away?.name ?? NOT_AVAILABLE,
    statusName: fixture.state?.name ?? fixture.state?.state ?? NOT_AVAILABLE,
    resultInfo: fixture.result_info ?? NOT_AVAILABLE,
  };
}

export interface StatisticRow {
  key: string;
  label: string;
  typeId: number;
  found: boolean;
  home: number | string | null;
  away: number | string | null;
  unit?: "count" | "percent";
}

export interface StructuredFixtureDetails {
  id: number;
  competition: { id: number | null; name: string | null };
  season: { id: number | null; name: string | null };
  round: { id: number | null; name: string | null };
  venue: { id: number | null; name: string | null; city: string | null };
  status: { id: number | null; name: string | null };
  kickoff: string | null;
  homeTeam: { id: number | null; name: string | null };
  awayTeam: { id: number | null; name: string | null };
  finalScore: { home: number | null; away: number | null } | null;
  resultInfo: string | null;
  referees: { id: number; name: string | null; role: string | null }[];
  mainReferee: string | null;
  statistics: StatisticRow[];
  statisticsFound: StatisticRow[];
  statisticsMissing: StatisticRow[];
}

export function buildStructuredFixtureDetails(
  fixture: SportmonksFixture
): StructuredFixtureDetails {
  const home = findParticipant(fixture.participants, "home");
  const away = findParticipant(fixture.participants, "away");

  // mapa participant_id -> home/away, para casos em que a estatística
  // não traz "location" diretamente, só participant_id.
  const participantLocationMap = new Map<number, "home" | "away">();
  if (home) participantLocationMap.set(home.id, "home");
  if (away) participantLocationMap.set(away.id, "away");

  const currentScore = fixture.scores?.find(
    (s) => s.description === "CURRENT"
  );
  let finalScore: { home: number | null; away: number | null } | null = null;
  if (fixture.scores && fixture.scores.length > 0) {
    const homeScoreEntry = fixture.scores.find(
      (s) =>
        (s.description === "CURRENT" || s.description === "2ND_HALF") &&
        (s.score?.participant === "home" ||
          (s.participant_id && participantLocationMap.get(s.participant_id) === "home"))
    );
    const awayScoreEntry = fixture.scores.find(
      (s) =>
        (s.description === "CURRENT" || s.description === "2ND_HALF") &&
        (s.score?.participant === "away" ||
          (s.participant_id && participantLocationMap.get(s.participant_id) === "away"))
    );
    finalScore = {
      home: homeScoreEntry?.score?.goals ?? null,
      away: awayScoreEntry?.score?.goals ?? null,
    };
  }
  void currentScore;

  const statistics: StatisticRow[] = STAT_CATALOG.map((entry) => {
    const matches = (fixture.statistics ?? []).filter(
      (s) => s.type_id === entry.typeId
    );

    const homeStat = matches.find((s) => {
      if (s.location) return s.location === "home";
      if (s.participant_id) return participantLocationMap.get(s.participant_id) === "home";
      return false;
    });
    const awayStat = matches.find((s) => {
      if (s.location) return s.location === "away";
      if (s.participant_id) return participantLocationMap.get(s.participant_id) === "away";
      return false;
    });

    const found = matches.length > 0;

    return {
      key: entry.key,
      label: entry.label,
      typeId: entry.typeId,
      found,
      home: homeStat?.data?.value ?? null,
      away: awayStat?.data?.value ?? null,
      unit: entry.unit,
    };
  });

  return {
    id: fixture.id,
    competition: {
      id: fixture.league?.id ?? fixture.league_id ?? null,
      name: fixture.league?.name ?? null,
    },
    season: {
      id: fixture.season?.id ?? fixture.season_id ?? null,
      name: fixture.season?.name ?? null,
    },
    round: {
      id: fixture.round?.id ?? fixture.round_id ?? null,
      name: fixture.round?.name ?? null,
    },
    venue: {
      id: fixture.venue?.id ?? fixture.venue_id ?? null,
      name: fixture.venue?.name ?? null,
      city: fixture.venue?.city_name ?? null,
    },
    status: {
      id: fixture.state?.id ?? fixture.state_id ?? null,
      name: fixture.state?.name ?? fixture.state?.state ?? null,
    },
    kickoff: fixture.starting_at ?? null,
    homeTeam: { id: home?.id ?? null, name: home?.name ?? null },
    awayTeam: { id: away?.id ?? null, name: away?.name ?? null },
    finalScore,
    resultInfo: fixture.result_info ?? null,
    referees: (fixture.referees ?? []).map((r) => ({
      id: r.referee?.id ?? r.referee_id ?? r.id,
      name: r.referee?.display_name ?? r.referee?.name ?? r.referee?.common_name ?? null,
      role: r.type?.name ?? null,
    })),
    mainReferee:
      (fixture.referees ?? []).find((r) => r.type?.code === "referee" || r.type_id === 6)
        ?.referee?.display_name ?? null,
    statistics,
    statisticsFound: statistics.filter((s) => s.found),
    statisticsMissing: statistics.filter((s) => !s.found),
  };
}
