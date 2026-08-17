import { NextRequest, NextResponse } from "next/server";
import {
  sportmonksGetWithResilientIncludes,
  SportmonksApiError,
  sportmonksErrorHttpStatus,
} from "@/lib/sportmonks/client";
import { summarizeFixture } from "@/lib/sportmonks/transform";
import type { SportmonksFixture } from "@/lib/sportmonks/types";

export const dynamic = "force-dynamic";

// GET /api/fixtures?date=YYYY-MM-DD
// Endpoint Sportmonks usado: GET /v3/football/fixtures/date/{date}
// https://docs.sportmonks.com/football/endpoints-and-entities/endpoints/fixtures/get-fixtures-by-date
export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date");

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "Parâmetro 'date' é obrigatório no formato YYYY-MM-DD." },
      { status: 400 }
    );
  }

  const desiredIncludes = ["participants", "league", "state"];

  try {
    const { data, includesUsed, includesUnavailable } =
      await sportmonksGetWithResilientIncludes<SportmonksFixture[]>(
        `/fixtures/date/${date}`,
        desiredIncludes,
        { per_page: "50" }
      );

    const fixtures = (data.data ?? []).map(summarizeFixture);

    return NextResponse.json({
      date,
      endpointUsed: `GET https://api.sportmonks.com/v3/football/fixtures/date/${date}`,
      includesRequested: desiredIncludes,
      includesUsed,
      includesUnavailable,
      count: fixtures.length,
      fixtures,
      rawSample: data, // resposta completa (para inspeção/transparência)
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
