"use client";

import { useState } from "react";
import { FixturesList } from "@/components/FixturesList";
import { FixtureDetailsPanel, OfficialsList } from "@/components/FixtureDetailsPanel";
import { StatisticsPanel } from "@/components/StatisticsPanel";
import { RawJsonViewer } from "@/components/RawJsonViewer";
import { IncludesWarning } from "@/components/IncludesWarning";
import Link from "next/link";
import type {
  FixturesByDateResponse,
  FixtureDetailsResponse,
  ApiErrorResponse,
} from "@/lib/sportmonks/apiContracts";

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function Home() {
  const [date, setDate] = useState(todayIso());

  const [fixturesResp, setFixturesResp] = useState<FixturesByDateResponse | null>(null);
  const [loadingFixtures, setLoadingFixtures] = useState(false);
  const [fixturesError, setFixturesError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detailsResp, setDetailsResp] = useState<FixtureDetailsResponse | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  async function handleSearch() {
    setLoadingFixtures(true);
    setFixturesError(null);
    setFixturesResp(null);
    setSelectedId(null);
    setDetailsResp(null);
    setDetailsError(null);

    try {
      const res = await fetch(`/api/fixtures?date=${date}`);
      const body = await res.json();
      if (!res.ok) {
        throw new Error((body as ApiErrorResponse).error ?? `Erro HTTP ${res.status}`);
      }
      setFixturesResp(body as FixturesByDateResponse);
    } catch (err) {
      setFixturesError(err instanceof Error ? err.message : "Erro desconhecido.");
    } finally {
      setLoadingFixtures(false);
    }
  }

  async function handleSelectFixture(id: number) {
    setSelectedId(id);
    setLoadingDetails(true);
    setDetailsError(null);
    setDetailsResp(null);

    try {
      const res = await fetch(`/api/fixtures/${id}`);
      const body = await res.json();
      if (!res.ok) {
        throw new Error((body as ApiErrorResponse).error ?? `Erro HTTP ${res.status}`);
      }
      setDetailsResp(body as FixtureDetailsResponse);
    } catch (err) {
      setDetailsError(err instanceof Error ? err.message : "Erro desconhecido.");
    } finally {
      setLoadingDetails(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10 sm:px-8">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold text-white">Teste de Integração Sportmonks</h1>
          <div className="flex gap-4">
            <Link href="/" className="text-xs text-blue-400 hover:underline">
              ← Jogos de Hoje
            </Link>
            <Link href="/team-analysis" className="text-xs text-blue-400 hover:underline">
              Análise da Equipe →
            </Link>
          </div>
        </div>
        <p className="text-sm text-slate-400">
          Aplicação de validação da integração com a Sportmonks Football API 3.0. Nenhum dado é
          inventado: campos ausentes ou nulos são exibidos como tal.
        </p>
      </header>

      <section className="space-y-4 rounded-xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm text-slate-300">
            Data dos jogos
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-md border border-white/15 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
            />
          </label>
          <button
            onClick={handleSearch}
            disabled={loadingFixtures}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loadingFixtures ? "Buscando..." : "Buscar jogos"}
          </button>
        </div>

        {fixturesError && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {fixturesError}
          </div>
        )}

        {fixturesResp && (
          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              Endpoint utilizado:{" "}
              <code className="rounded bg-black/30 px-1.5 py-0.5 text-slate-300">
                {fixturesResp.endpointUsed}
              </code>{" "}
              — {fixturesResp.count} jogo(s) encontrado(s).
            </p>

            <IncludesWarning items={fixturesResp.includesUnavailable} />

            <FixturesList
              fixtures={fixturesResp.fixtures}
              selectedId={selectedId}
              onSelect={handleSelectFixture}
            />

            <RawJsonViewer title="Ver resposta bruta da Sportmonks (lista de jogos)" data={fixturesResp.rawSample} />
          </div>
        )}
      </section>

      {selectedId && (
        <section className="space-y-6 rounded-xl border border-white/10 bg-white/[0.03] p-5">
          <h2 className="text-lg font-semibold text-white">
            Dados da partida #{selectedId}
          </h2>

          {loadingDetails && <p className="text-sm text-slate-400">Buscando dados completos...</p>}

          {detailsError && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {detailsError}
            </div>
          )}

          {detailsResp && (
            <div className="space-y-8">
              <p className="text-xs text-slate-500">
                Endpoint utilizado:{" "}
                <code className="rounded bg-black/30 px-1.5 py-0.5 text-slate-300">
                  {detailsResp.endpointUsed}
                </code>
              </p>

              <IncludesWarning items={detailsResp.includesUnavailable} />

              <div className="space-y-3">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                  Dados organizados da partida
                </h3>
                <FixtureDetailsPanel details={detailsResp.structured} />
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                  Equipe de arbitragem (todos os oficiais retornados)
                </h3>
                <OfficialsList details={detailsResp.structured} />
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                  Estatísticas disponíveis
                </h3>
                <StatisticsPanel statistics={detailsResp.structured.statistics} />
              </div>

              <RawJsonViewer title="Ver resposta bruta completa da Sportmonks (esta partida)" data={detailsResp.raw} />
            </div>
          )}
        </section>
      )}
    </main>
  );
}
