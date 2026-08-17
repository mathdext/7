import { STAT_CATALOG } from "@/lib/sportmonks/statCatalog";
import type { SportmonksFixture, SportmonksParticipant } from "@/lib/sportmonks/types";
import type { HistoricalMatch, MatchResult, VenueType } from "./historicalMatch";

function findParticipant(
  participants: SportmonksParticipant[] | undefined,
  predicate: (p: SportmonksParticipant) => boolean
): SportmonksParticipant | null {
  if (!participants) return null;
  return participants.find(predicate) ?? null;
}

/** Busca o valor de um type_id de estatística para um lado (home/away) específico. */
function readStat(
  fixture: SportmonksFixture,
  typeId: number,
  location: VenueType,
  participantLocationMap: Map<number, VenueType>
): number | null {
  const match = (fixture.statistics ?? []).find((s) => {
    if (s.type_id !== typeId) return false;
    if (s.location) return s.location === location;
    if (s.participant_id) return participantLocationMap.get(s.participant_id) === location;
    return false;
  });
  const raw = match?.data?.value;
  if (raw === undefined || raw === null) return null;
  const num = typeof raw === "number" ? raw : Number(raw);
  return Number.isNaN(num) ? null : num;
}

function sumIfBothPresent(a: number | null, b: number | null): number | null {
  if (a === null || b === null) return null;
  return a + b;
}

/**
 * Lê o placar de UM período específico do include "scores", pela descrição
 * exata que a Sportmonks usa ("1ST_HALF", "2ND_HALF_ONLY", "CURRENT"...).
 *
 * ARMADILHA VERIFICADA EMPIRICAMENTE (não documentada com clareza pela
 * Sportmonks): a descrição "2ND_HALF" (sem "_ONLY") NÃO é "gols marcados
 * apenas no 2º tempo" — testamos 7 partidas reais e, em todas, o valor de
 * "2ND_HALF" foi IDÊNTICO ao de "CURRENT" (ou seja, é só mais um alias para
 * o placar final da partida). Quem representa exclusivamente os gols do 2º
 * tempo é a descrição "2ND_HALF_ONLY", e confirmamos em todas as amostras
 * que "1ST_HALF" + "2ND_HALF_ONLY" = "CURRENT". Por isso, só usamos
 * "1ST_HALF" e "2ND_HALF_ONLY" para a quebra por tempo — nunca "2ND_HALF".
 *
 * Esses valores vêm prontos e já separados por período diretamente do
 * include "scores" (dado agregado por partida). Não usamos o include
 * "events"/timeline (que traz eventos individuais com minuto exato) para
 * isso — misturar as duas fontes seria combinar um dado agregado por
 * período com eventos pontuais com timestamp, que são coisas diferentes.
 */
function readScoreByDescription(
  fixture: SportmonksFixture,
  description: string,
  location: VenueType,
  participantLocationMap: Map<number, VenueType>
): number | null {
  const entry = (fixture.scores ?? []).find((s) => {
    if (s.description !== description) return false;
    if (s.score?.participant) return s.score.participant === location;
    if (s.participant_id) return participantLocationMap.get(s.participant_id) === location;
    return false;
  });
  return entry?.score?.goals ?? null;
}

/**
 * Normaliza um fixture bruto da Sportmonks (já com os includes necessários)
 * para a estrutura própria HistoricalMatch, da perspectiva de `teamId`.
 *
 * Retorna `null` se o fixture não envolve `teamId` como participante — isso
 * não deveria acontecer quando os dados vêm de `team.latest`, mas é uma
 * checagem defensiva barata que evita normalizar lixo.
 */
export function normalizeFixtureToHistoricalMatch(
  fixture: SportmonksFixture,
  teamId: number
): HistoricalMatch | null {
  const team = findParticipant(fixture.participants, (p) => p.id === teamId);
  if (!team) return null;

  const opponent = findParticipant(fixture.participants, (p) => p.id !== teamId);

  const rawLocation = team.meta?.location;
  const venueType: VenueType | null =
    rawLocation === "home" || rawLocation === "away" ? rawLocation : null;
  const isHome = venueType === null ? null : venueType === "home";
  const opponentVenueType: VenueType | null =
    venueType === "home" ? "away" : venueType === "away" ? "home" : null;

  const participantLocationMap = new Map<number, VenueType>();
  if (venueType) participantLocationMap.set(team.id, venueType);
  if (opponent && opponentVenueType) participantLocationMap.set(opponent.id, opponentVenueType);

  // --- placar (goalsFor/Against) via include "scores", description CURRENT ---
  let goalsFor: number | null = null;
  let goalsAgainst: number | null = null;
  if (venueType) {
    const currentScores = (fixture.scores ?? []).filter((s) => s.description === "CURRENT");
    const forEntry = currentScores.find((s) => {
      if (s.score?.participant) return s.score.participant === venueType;
      if (s.participant_id) return participantLocationMap.get(s.participant_id) === venueType;
      return false;
    });
    const againstEntry = currentScores.find((s) => {
      if (s.score?.participant) return s.score.participant === opponentVenueType;
      if (s.participant_id) return participantLocationMap.get(s.participant_id) === opponentVenueType;
      return false;
    });
    goalsFor = forEntry?.score?.goals ?? null;
    goalsAgainst = againstEntry?.score?.goals ?? null;
  }

  // Gols por tempo — ver comentário de readScoreByDescription sobre por que
  // usamos "1ST_HALF"/"2ND_HALF_ONLY" e nunca "2ND_HALF".
  let goalsForFirstHalf: number | null = null;
  let goalsForSecondHalf: number | null = null;
  let goalsAgainstFirstHalf: number | null = null;
  let goalsAgainstSecondHalf: number | null = null;
  if (venueType && opponentVenueType) {
    goalsForFirstHalf = readScoreByDescription(fixture, "1ST_HALF", venueType, participantLocationMap);
    goalsForSecondHalf = readScoreByDescription(fixture, "2ND_HALF_ONLY", venueType, participantLocationMap);
    goalsAgainstFirstHalf = readScoreByDescription(fixture, "1ST_HALF", opponentVenueType, participantLocationMap);
    goalsAgainstSecondHalf = readScoreByDescription(
      fixture,
      "2ND_HALF_ONLY",
      opponentVenueType,
      participantLocationMap
    );
  }

  // Resultado (WIN/DRAW/LOSS) da perspectiva da equipe analisada.
  // Só é calculado quando temos os dois placares — nunca "chuta" um resultado.
  let result: MatchResult | null = null;
  if (goalsFor !== null && goalsAgainst !== null) {
    result = goalsFor > goalsAgainst ? "WIN" : goalsFor < goalsAgainst ? "LOSS" : "DRAW";
  }

  // --- estatísticas via include "statistics.type" ---
  function statFor(typeId: number): number | null {
    if (!venueType) return null;
    return readStat(fixture, typeId, venueType, participantLocationMap);
  }
  function statAgainst(typeId: number): number | null {
    if (!opponentVenueType) return null;
    return readStat(fixture, typeId, opponentVenueType, participantLocationMap);
  }

  const byKey = Object.fromEntries(STAT_CATALOG.map((e) => [e.key, e.typeId]));

  const cornersFor = statFor(byKey["corners"]);
  const cornersAgainst = statAgainst(byKey["corners"]);
  const yellowCardsFor = statFor(byKey["yellow_cards"]);
  const yellowCardsAgainst = statAgainst(byKey["yellow_cards"]);
  const redCardsFor = statFor(byKey["red_cards"]);
  const redCardsAgainst = statAgainst(byKey["red_cards"]);
  const foulsFor = statFor(byKey["fouls"]);
  const foulsAgainst = statAgainst(byKey["fouls"]);
  const shotsFor = statFor(byKey["shots_total"]);
  const shotsAgainst = statAgainst(byKey["shots_total"]);
  const shotsOnTargetFor = statFor(byKey["shots_on_target"]);
  const shotsOnTargetAgainst = statAgainst(byKey["shots_on_target"]);
  const possessionFor = statFor(byKey["ball_possession"]);
  const possessionAgainst = statAgainst(byKey["ball_possession"]);
  const xgFor = statFor(byKey["expected_goals"]);
  const xgAgainst = statAgainst(byKey["expected_goals"]);

  // --- árbitro principal (type_id 6 / code "referee") ---
  const mainRefereeEntry = (fixture.referees ?? []).find(
    (r) => r.type?.code === "referee" || r.type_id === 6
  );
  const referee =
    mainRefereeEntry?.referee?.display_name ??
    mainRefereeEntry?.referee?.name ??
    mainRefereeEntry?.referee?.common_name ??
    null;

  return {
    fixtureId: fixture.id,
    date: fixture.starting_at ?? null,
    competition: fixture.league?.name ?? null,
    competitionId: fixture.league?.id ?? fixture.league_id ?? null,
    season: fixture.season?.name ?? null,
    seasonId: fixture.season?.id ?? fixture.season_id ?? null,
    round: fixture.round?.name ?? null,

    teamId,
    teamName: team.name ?? null,
    opponentId: opponent?.id ?? null,
    opponentName: opponent?.name ?? null,

    isHome,
    venueType,
    result,

    goalsFor,
    goalsAgainst,

    goalsForFirstHalf,
    goalsForSecondHalf,
    goalsAgainstFirstHalf,
    goalsAgainstSecondHalf,

    cornersFor,
    cornersAgainst,
    cornersTotal: sumIfBothPresent(cornersFor, cornersAgainst),

    yellowCardsFor,
    yellowCardsAgainst,
    yellowCardsTotal: sumIfBothPresent(yellowCardsFor, yellowCardsAgainst),

    redCardsFor,
    redCardsAgainst,
    redCardsTotal: sumIfBothPresent(redCardsFor, redCardsAgainst),

    foulsFor,
    foulsAgainst,
    foulsTotal: sumIfBothPresent(foulsFor, foulsAgainst),

    shotsFor,
    shotsAgainst,

    shotsOnTargetFor,
    shotsOnTargetAgainst,

    possessionFor,
    possessionAgainst,

    xgFor,
    xgAgainst,

    referee,
    venueName: fixture.venue?.name ?? null,
    statusName: fixture.state?.name ?? fixture.state?.state ?? null,
  };
}
