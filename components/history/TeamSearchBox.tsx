"use client";

import { useState } from "react";
import type { TeamSearchResultItem } from "@/lib/history/apiContracts";

export function TeamSearchBox({
  onSelectTeam,
}: {
  onSelectTeam: (team: TeamSearchResultItem) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TeamSearchResultItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch() {
    if (query.trim().length < 2) {
      setError("Digite ao menos 2 caracteres.");
      return;
    }
    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const res = await fetch(`/api/teams/search?q=${encodeURIComponent(query)}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `Erro HTTP ${res.status}`);
      setResults(body.results as TeamSearchResultItem[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm text-slate-300">
          Buscar equipe
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Ex: Celtic, Corinthians, Flamengo..."
            className="w-64 rounded-md border border-white/15 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
          />
        </label>
        <button
          onClick={handleSearch}
          disabled={loading}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Buscando..." : "Buscar"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {results && results.length === 0 && (
        <p className="text-sm text-slate-400">
          Nenhuma equipe encontrada com esse nome — ou ela existe na Sportmonks mas não está
          coberta pelo seu plano/token atual.
        </p>
      )}

      {results && results.length > 0 && (
        <ul className="divide-y divide-white/10 overflow-hidden rounded-lg border border-white/10">
          {results.map((team) => (
            <li key={team.id}>
              <button
                onClick={() => onSelectTeam(team)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-white/5"
              >
                {team.imagePath ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={team.imagePath} alt="" className="h-8 w-8 object-contain" />
                ) : (
                  <div className="h-8 w-8 rounded bg-white/10" />
                )}
                <div className="flex-1">
                  <p className="text-sm font-medium text-white">{team.name}</p>
                  <p className="text-xs text-slate-400">
                    team_id: {team.id}
                    {team.country ? ` · ${team.country}` : ""}
                    {team.mainCompetition ? ` · ${team.mainCompetition}` : ""}
                  </p>
                </div>
                <span className="rounded-md bg-blue-600/20 px-2 py-1 text-xs text-blue-300">
                  selecionar
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
