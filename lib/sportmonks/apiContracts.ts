/**
 * Contratos de resposta das NOSSAS API routes (/api/fixtures e /api/fixtures/[id]),
 * usados pelo frontend. Isto é diferente dos tipos da Sportmonks em si (types.ts).
 */
import type { FixtureSummary, StructuredFixtureDetails } from "./transform";

export interface IncludeUnavailable {
  include: string;
  reason: string;
}

export interface FixturesByDateResponse {
  date: string;
  endpointUsed: string;
  includesRequested: string[];
  includesUsed: string[];
  includesUnavailable: IncludeUnavailable[];
  count: number;
  fixtures: FixtureSummary[];
  rawSample: unknown;
}

export interface FixtureDetailsResponse {
  endpointUsed: string;
  includesRequested: string[];
  includesUsed: string[];
  includesUnavailable: IncludeUnavailable[];
  structured: StructuredFixtureDetails;
  raw: unknown;
}

export interface ApiErrorResponse {
  error: string;
  status?: number;
  sportmonksBody?: unknown;
}
