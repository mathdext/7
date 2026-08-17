import { NextRequest, NextResponse } from "next/server";
import {
  sportmonksGetWithResilientIncludes,
  SportmonksApiError,
  sportmonksErrorHttpStatus,
} from "@/lib/sportmonks/client";
import { buildStructuredFixtureDetails } from "@/lib/sportmonks/transform";
import type { SportmonksFixture } from "@/lib/sportmonks/types";

export const dynamic = "force-dynamic";

// GET /api/fixtures/:id
// Endpoint Sportmonks usado: GET /v3/football/fixtures/{id}
// https://docs.sportmonks.com/football/endpoints-and-entities/endpoints/fixtures/get-fixture-by-id
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "ID de partida inválido." }, { status: 400 });
  }

  const desiredIncludes = [
    "participants",
    "league",
    "season",
    "round",
    "venue",
    "state",
    "scores",
    "statistics.type",
    "referees.referee",
    "referees.type",
  ];

  try {
    const { data, includesUsed, includesUnavailable } =
      await sportmonksGetWithResilientIncludes<SportmonksFixture>(
        `/fixtures/${id}`,
        desiredIncludes
      );

    const fixture = data.data;
    const structured = buildStructuredFixtureDetails(fixture);

    return NextResponse.json({
      endpointUsed: `GET https://api.sportmonks.com/v3/football/fixtures/${id}`,
      includesRequested: desiredIncludes,
      includesUsed,
      includesUnavailable,
      structured,
      raw: data, // resposta bruta completa, para "exibir claramente o que a API retorna"
    });
  } catch (err) {
    if (err instanceof SportmonksApiError) {
      return NextResponse.json(
        {
          error: err.message,
          status: err.status,
          sportmonksBody: err.body,
        },
        { status: sportmonksErrorHttpStatus(err.status) }
      );
    }
    const message = err instanceof Error ? err.message : "Erro desconhecido.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
