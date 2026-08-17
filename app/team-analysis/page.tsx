"use client";

import { useState } from "react";
import Link from "next/link";
import { TeamSearchBox } from "@/components/history/TeamSearchBox";
import { MatchesTable } from "@/components/history/MatchesTable";
import { AveragesPanel } from "@/components/history/AveragesPanel";
import { FrequenciesPanel } from "@/components/history/FrequenciesPanel";
import { IncludesWarning } from "@/components/IncludesWarning";
import { RawJsonViewer } from "@/components/RawJsonViewer";
import type { TeamSearchResultItem, TeamHistoryResponse, ApiErrorResponse } from "@/lib/history/apiContracts";
import type { VenueFilter } from "@/lib/history/historicalMatch";

const LIMIT_OPTIONS = [5, 10, 15] as const;
const VENUE_OPTIONS: { value: VenueFilter; label: string }[] = [
  { value: "all", label: "Geral" },
  { value: "home", label: "Mandante" },
  { value: "away", label: "Visitante" },
];

export default function TeamAnalysisPage() {
  const [selectedTeam, setSelectedTeam] = useState<TeamSearchResultItem | null>(null);
  const [limit, setLimit] = useState<number>(10);
  const [venue, setVenue] = useState<VenueFilter>("all");

  const [history, setHistory] = useState<TeamHistoryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadHistory(teamId: number, newLimit: number, newVenue: VenueFilter) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/teams/${teamId}/history?limit=${newLimit}&venue=${newVenue}`);
      const body = await res.json();
      if (!res.ok) throw new Error((body as ApiErrorResponse).error ?? `Erro HTTP ${res.status}`);
      setHistory(body as TeamHistoryResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido.");
      setHistory(null);
    } finally {
      setLoading(false);
    }
  }

  function handleSelectTeam(team: TeamSearchResultItem) {
    setSelectedTeam(team);
    void loadHistory(team.id, limit, venue);
  }

  function handleLimitChange(newLimit: number) {
    setLimit(newLimit);
    if (selectedTeam) void loadHistory(selectedTeam.id, newLimit, venue);
  }

  function handleVenueChange(newVenue: VenueFilter) {
    setVenue(newVenue);
    if (selectedTeam) void loadHistory(selectedTeam.id, limit, newVenue);
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10 sm:px-8">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold text-white">Análise da Equipe</h1>
          <div className="flex gap-4">
            <Link href="/" className="text-xs text-blue-400 hover:underline">
              ← Jogos de Hoje
            </Link>
            <Link href="/sportmonks-test" className="text-xs text-blue-400 hover:underline">
              Teste de Integração →
            </Link>
          </div>
        </div>
        <p className="text-sm text-slate-400">
          Busque qualquer equipe disponível na Sportmonks e veja seu histórico recente de
          partidas finalizadas, com médias e frequências calculadas apenas sobre dados
          realmente disponíveis.
        </p>
      </header>

      <section className="space-y-4 rounded-xl border border-white/10 bg-white/[0.03] p-5">
        <TeamSearchBox onSelectTeam={handleSelectTeam} />
      </section>

      {selectedTeam && (
        <section className="space-y-6 rounded-xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {selectedTeam.imagePath && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={selectedTeam.imagePath} alt="" className="h-10 w-10 object-contain" />
              )}
              <div>
                <h2 className="text-xl font-bold uppercase text-white">{selectedTeam.name}</h2>
                <p className="text-xs text-slate-400">
                  team_id: {selectedTeam.id}
                  {selectedTeam.country ? ` · ${selectedTeam.country}` : ""}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {LIMIT_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  onClick={() => handleLimitChange(opt)}
                  className={`min-h-[44px] min-w-[44px] rounded-md px-4 py-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    limit === opt ? "bg-blue-600 text-white" : "bg-white/10 text-slate-300 hover:bg-white/20"
                  }`}
                >
                  Últimos {opt}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {VENUE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => handleVenueChange(opt.value)}
                className={`min-h-[40px] rounded-md px-3.5 py-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  venue === opt.value ? "bg-emerald-600 text-white" : "bg-white/10 text-slate-300 hover:bg-white/20"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {loading && <p className="text-sm text-slate-400">Carregando histórico...</p>}

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          {history && (
            <div className="space-y-8">
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-500">
                <span>
                  Endpoint: <code className="rounded bg-black/30 px-1.5 py-0.5 text-slate-300">{history.endpointUsed}</code>
                </span>
                <span>
                  {history.matchesReturned} de {history.totalFinishedMatchesAvailable} partidas finalizadas
                  disponíveis (filtro: {VENUE_OPTIONS.find((v) => v.value === history.venueFilter)?.label})
                </span>
                <span>
                  {history.cacheHit ? "servido do cache" : `${history.requestsUsed} requisição(ões) à Sportmonks`}
                </span>
              </div>

              <IncludesWarning items={history.includesUnavailable} />

              <div className="space-y-3">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                  {selectedTeam.name} — últimas {history.matchesReturned} partidas
                </h3>
                <MatchesTable matches={history.matches} />
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                  Resumo estatístico
                </h3>
                <AveragesPanel averages={history.averages} />
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
                  Frequências históricas
                </h3>
                <FrequenciesPanel frequencies={history.frequencies} />
              </div>

              <RawJsonViewer title="Ver resposta completa da API (JSON)" data={history} />
            </div>
          )}
        </section>
      )}
    </main>
  );
}
