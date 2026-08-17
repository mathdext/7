"use client";

import type { TeamAnalysisBlock } from "@/lib/history/matchAnalysisService";
import { MatchHistoryTable } from "@/components/history/MatchHistoryTable";

/**
 * Bloco E — Histórico jogo a jogo. Mostra, para cada equipe, exatamente as
 * partidas usadas na amostra ATUAL (respeitando o seletor Últimos 5/10/15 e
 * o contexto casa/fora desta partida) — a mesma lista que alimenta os
 * gráficos de tendência/variabilidade/distribuição acima.
 */
export function MatchHistorySection({ home, away }: { home: TeamAnalysisBlock; away: TeamAnalysisBlock }) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">Histórico jogo a jogo</h3>
        <p className="mt-1 text-xs text-slate-500">
          Mesmas partidas usadas nos gráficos acima ({home.matchesUsed} do mandante em casa,{" "}
          {away.matchesUsed} do visitante fora) — cada linha corresponde a um ponto plotado nos gráficos de
          tendência. Dado ausente aparece como &quot;—&quot;, nunca como 0.
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-slate-300">
          {home.teamName ?? "Mandante"} — últimos {home.matchesUsed} jogos em casa
        </p>
        <MatchHistoryTable matches={home.matches} />
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-slate-300">
          {away.teamName ?? "Visitante"} — últimos {away.matchesUsed} jogos fora
        </p>
        <MatchHistoryTable matches={away.matches} />
      </div>
    </div>
  );
}
