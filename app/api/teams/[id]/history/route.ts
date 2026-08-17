import { NextRequest, NextResponse } from "next/server";
import { getTeamHistory } from "@/lib/history/teamHistoryService";
import { computeAverages, computeFrequencies } from "@/lib/history/aggregations";
import { SportmonksApiError, sportmonksErrorHttpStatus } from "@/lib/sportmonks/client";
import type { VenueFilter } from "@/lib/history/historicalMatch";

export const dynamic = "force-dynamic";

const ALLOWED_LIMITS = [5, 10, 15];
const ALLOWED_VENUES: VenueFilter[] = ["all", "home", "away"];

// GET /api/teams/:id/history?limit=10&venue=all
// Endpoint Sportmonks usado: GET /v3/football/teams/{id}?include=latest.<...>
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "team_id inválido." }, { status: 400 });
  }

  const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? "10");
  const limit = ALLOWED_LIMITS.includes(limitParam) ? limitParam : 10;

  const venueParam = (request.nextUrl.searchParams.get("venue") ?? "all") as VenueFilter;
  const venue = ALLOWED_VENUES.includes(venueParam) ? venueParam : "all";

  try {
    const result = await getTeamHistory(Number(id), limit, venue);

    const averages = computeAverages(result.matches);
    const frequencies = computeFrequencies(result.matches);

    return NextResponse.json({
      endpointUsed: `GET https://api.sportmonks.com/v3/football/teams/${id}`,
      includesUsed: result.includesUsed,
      includesUnavailable: result.includesUnavailable,
      cacheHit: result.cacheHit,
      requestsUsed: result.requestsUsed,
      team: result.team,
      limitRequested: limit,
      venueFilter: venue,
      totalFinishedMatchesAvailable: result.allFinishedMatches.length,
      matchesReturned: result.matches.length,
      matches: result.matches,
      averages,
      frequencies,
    });
  } catch (err) {
    if (err instanceof SportmonksApiError) {
      return NextResponse.json(
        { error: err.message, status: err.status, sportmonksBody: err.body },
        { status: sportmonksErrorHttpStatus(err.status) }
      );
    }
    const message = err instanceof Error ? err.message : "Erro desconhecido.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
