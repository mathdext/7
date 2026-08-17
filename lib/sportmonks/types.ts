/**
 * Tipos "soltos" (loose) para as respostas da Sportmonks.
 *
 * Propositalmente usamos `unknown`/campos opcionais em vez de tipos rígidos,
 * porque neste estágio o objetivo é DESCOBRIR o que a API realmente retorna,
 * não assumir uma forma fixa. Preferimos checar em runtime a inventar shape.
 */

export interface SportmonksParticipant {
  id: number;
  name: string;
  image_path?: string | null;
  short_code?: string | null;
  meta?: {
    location?: "home" | "away" | string;
    winner?: boolean | null;
    position?: number | null;
  };
  [key: string]: unknown;
}

export interface SportmonksLeague {
  id: number;
  name: string;
  image_path?: string | null;
  [key: string]: unknown;
}

export interface SportmonksSeason {
  id: number;
  name: string;
  [key: string]: unknown;
}

export interface SportmonksRound {
  id: number;
  name: string;
  [key: string]: unknown;
}

export interface SportmonksVenue {
  id: number;
  name: string;
  city_name?: string | null;
  [key: string]: unknown;
}

export interface SportmonksState {
  id: number;
  state?: string;
  name?: string;
  short_name?: string;
  [key: string]: unknown;
}

export interface SportmonksScore {
  id: number;
  fixture_id: number;
  type_id: number;
  participant_id?: number;
  description?: string;
  score?: {
    goals?: number;
    participant?: "home" | "away" | string;
  };
  [key: string]: unknown;
}

export interface SportmonksStatisticType {
  id: number;
  name?: string;
  code?: string;
  stat_group?: string | null;
  [key: string]: unknown;
}

export interface SportmonksStatistic {
  id?: number;
  fixture_id?: number;
  type_id: number;
  participant_id?: number;
  location?: "home" | "away" | string;
  data?: {
    value?: number | string;
    [key: string]: unknown;
  };
  type?: SportmonksStatisticType;
  [key: string]: unknown;
}

export interface SportmonksReferee {
  id: number;
  fixture_id?: number;
  referee_id?: number;
  type_id?: number;
  /** só vem quando incluímos "referees.referee" */
  referee?: {
    id: number;
    name?: string;
    common_name?: string;
    display_name?: string;
    firstname?: string;
    lastname?: string;
    [key: string]: unknown;
  };
  /** só vem quando incluímos "referees.type" (papel: Referee, 1st Assistant, 4th Official...) */
  type?: {
    id: number;
    name?: string;
    code?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface SportmonksFixture {
  id: number;
  sport_id?: number;
  league_id?: number;
  season_id?: number;
  round_id?: number;
  venue_id?: number;
  state_id?: number;
  name?: string;
  starting_at?: string;
  result_info?: string | null;
  leg?: string;
  participants?: SportmonksParticipant[];
  league?: SportmonksLeague;
  season?: SportmonksSeason;
  round?: SportmonksRound;
  venue?: SportmonksVenue;
  state?: SportmonksState;
  scores?: SportmonksScore[];
  statistics?: SportmonksStatistic[];
  referees?: SportmonksReferee[];
  [key: string]: unknown;
}

export interface SportmonksCountry {
  id: number;
  name: string;
  image_path?: string | null;
  [key: string]: unknown;
}

export interface SportmonksActiveSeason {
  id: number;
  name?: string;
  league_id?: number;
  /** só vem quando incluímos "activeseasons.league" */
  league?: SportmonksLeague;
  [key: string]: unknown;
}

export interface SportmonksTeam {
  id: number;
  name: string;
  short_code?: string | null;
  image_path?: string | null;
  founded?: number | null;
  last_played_at?: string | null;
  country_id?: number;
  /** só vem quando incluímos "country" */
  country?: SportmonksCountry;
  /** só vem quando incluímos "activeseasons" ou "activeseasons.league" */
  activeseasons?: SportmonksActiveSeason[];
  /**
   * só vem quando incluímos "latest.<...>" — contém as partidas mais recentes
   * JÁ FINALIZADAS do time (a Sportmonks já filtra para jogos passados/concluídos).
   */
  latest?: SportmonksFixture[];
  [key: string]: unknown;
}
