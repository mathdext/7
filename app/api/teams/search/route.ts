import { NextRequest, NextResponse } from "next/server";
import { searchTeams } from "@/lib/history/teamSearchService";
import { SportmonksApiError, sportmonksErrorHttpStatus } from "@/lib/sportmonks/client";

export const dynamic = "force-dynamic";

// GET /api/teams/search?q=Corinthians
// Endpoint Sportmonks usado: GET /v3/football/teams/search/{query}
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";

  if (q.trim().length < 2) {
    return NextResponse.json(
      { error: "Digite ao menos 2 caracteres para buscar uma equipe." },
      { status: 400 }
    );
  }

  try {
    const { results, includesUnavailable, cacheHit } = await searchTeams(q);
    return NextResponse.json({
      query: q,
      endpointUsed: `GET https://api.sportmonks.com/v3/football/teams/search/${encodeURIComponent(q)}`,
      count: results.length,
      results,
      includesUnavailable,
      cacheHit,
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
