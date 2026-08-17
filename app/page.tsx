"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MatchdayList } from "@/components/matchday/MatchdayList";
import type { MatchdayResponse } from "@/lib/history/matchdayContracts";
import type { ApiErrorResponse } from "@/lib/sportmonks/apiContracts";

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function JogosDeHojePage() {
  const [date, setDate] = useState(todayIso());
  const [data, setData] = useState<MatchdayResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadMatchday(d: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/matchday?date=${d}`);
      const body = await res.json();
      if (!res.ok) throw new Error((body as ApiErrorResponse).error ?? `Erro HTTP ${res.status}`);
      setData(body as MatchdayResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  // Carrega automaticamente a data de hoje ao abrir a página.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadMatchday(date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10 sm:px-8">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold text-white">Jogos de Hoje</h1>
          <div className="flex gap-4">
            <Link href="/team-analysis" className="text-xs text-blue-400 hover:underline">
              Análise da Equipe →
            </Link>
            <Link href="/sportmonks-test" className="text-xs text-blue-400 hover:underline">
              Teste de Integração →
            </Link>
          </div>
        </div>
        <p className="text-sm text-slate-400">
          Selecione uma data, veja os jogos cobertos pelo seu plano Sportmonks e clique em
          Analisar para comparar o histórico recente das duas equipes.
        </p>
      </header>

      <section className="space-y-4 rounded-xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-sm text-slate-300">
            Data
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-[44px] rounded-md border border-white/15 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
            />
          </label>
          <button
            onClick={() => loadMatchday(date)}
            disabled={loading}
            className="min-h-[44px] rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Buscando..." : "Buscar jogos"}
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        {data && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-500">
              <span>{data.count} jogo(s) encontrado(s)</span>
              <span>
                {data.requestsUsed === 0
                  ? "cobertura servida 100% do cache"
                  : `${data.requestsUsed} requisição(ões) à Sportmonks (${data.teamsChecked} equipes verificadas, ${data.cacheHitsForTeams} já em cache)`}
              </span>
            </div>
            <MatchdayList fixtures={data.fixtures} />
            <details className="rounded-lg border border-white/10 bg-black/30">
              <summary className="cursor-pointer select-none px-4 py-3 text-xs text-slate-400 hover:text-white">
                Como a cobertura (🟢🟡🔴) é calculada?
              </summary>
              <div className="space-y-2 px-4 pb-4 text-xs text-slate-400">
                <p>
                  🟢 Análise disponível: as duas equipes têm pelo menos 10 partidas finalizadas
                  recentes e, em pelo menos 70% delas, escanteios e cartões vieram preenchidos.
                </p>
                <p>
                  🟡 Dados limitados: pelo menos uma equipe tem menos de 10 partidas recentes
                  disponíveis, ou tem menos de 70% de cobertura de escanteios/cartões nas partidas
                  encontradas.
                </p>
                <p>
                  🔴 Fora da cobertura: pelo menos uma equipe não retornou nenhuma partida
                  finalizada — normalmente porque a competição dela não está no seu plano
                  Sportmonks atual.
                </p>
              </div>
            </details>
          </div>
        )}
      </section>
    </main>
  );
}
