import { NextRequest, NextResponse } from "next/server";
import { getMatchAnalysis } from "@/lib/history/matchAnalysisService";
import { SportmonksApiError, sportmonksErrorHttpStatus } from "@/lib/sportmonks/client";

export const dynamic = "force-dynamic";

const ALLOWED_LIMITS = [5, 10, 15];

// GET /api/matches/:fixtureId/analysis?limit=10
// Endpoints Sportmonks usados:
//  - GET /v3/football/fixtures/{id}  (identifica mandante/visitante/competição/temporada/rodada)
//  - GET /v3/football/teams/{id}?include=latest.*  (1x para o mandante, 1x para o visitante — reaproveita cache se já consultados)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ fixtureId: string }> }
) {
  const { fixtureId } = await params;

  if (!/^\d+$/.test(fixtureId)) {
    return NextResponse.json({ error: "fixtureId inválido." }, { status: 400 });
  }

  const limitParam = Number(request.nextUrl.searchParams.get("limit") ?? "10");
  const limit = ALLOWED_LIMITS.includes(limitParam) ? limitParam : 10;

  try {
    const analysis = await getMatchAnalysis(Number(fixtureId), limit);
    return NextResponse.json({
      endpointsUsed: [
        `GET https://api.sportmonks.com/v3/football/fixtures/${fixtureId}`,
        `GET https://api.sportmonks.com/v3/football/teams/${analysis.home.teamId}?include=latest.*`,
        `GET https://api.sportmonks.com/v3/football/teams/${analysis.away.teamId}?include=latest.*`,
      ],
      analysis,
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
