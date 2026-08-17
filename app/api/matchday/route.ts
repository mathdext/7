import { NextRequest, NextResponse } from "next/server";
import { getMatchday } from "@/lib/history/matchdayService";
import { SportmonksApiError, sportmonksErrorHttpStatus } from "@/lib/sportmonks/client";

export const dynamic = "force-dynamic";

// GET /api/matchday?date=YYYY-MM-DD
// Endpoints Sportmonks usados:
//  - GET /v3/football/fixtures/date/{date}  (lista de jogos do dia)
//  - GET /v3/football/teams/{id}?include=latest.*  (1x por equipe única do dia, para o badge de cobertura)
export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date");

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "Parâmetro 'date' é obrigatório no formato YYYY-MM-DD." },
      { status: 400 }
    );
  }

  try {
    const result = await getMatchday(date);
    return NextResponse.json({
      date,
      endpointsUsed: [
        `GET https://api.sportmonks.com/v3/football/fixtures/date/${date}`,
        "GET https://api.sportmonks.com/v3/football/teams/{id}?include=latest.* (1x por equipe única do dia)",
      ],
      count: result.fixtures.length,
      fixtures: result.fixtures,
      requestsUsed: result.requestsUsed,
      teamsChecked: result.teamsChecked,
      cacheHitsForTeams: result.cacheHitsForTeams,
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
