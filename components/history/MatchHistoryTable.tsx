"use client";

import type { HistoricalMatch } from "@/lib/history/historicalMatch";
import { formatDateFull } from "@/lib/stats/format";

function Cell({ value }: { value: string | number | null }) {
  return value === null || value === undefined || value === "" ? (
    <span className="text-slate-600">—</span>
  ) : (
    <>{value}</>
  );
}

/**
 * Tabela histórica jogo-a-jogo (Bloco E — Estágio 5).
 *
 * AUDITORIA: recebe diretamente `TeamAnalysisBlock.matches` — a MESMA lista
 * de `HistoricalMatch` que alimenta `buildStatTimeSeries` (gráficos de
 * tendência), `computeVariabilitySummary`/`computeDistribution`
 * (variabilidade/distribuição) e `computeAverages`/`computeFrequencies`
 * (resumo estatístico). Nenhum valor exibido aqui é recalculado de forma
 * independente — cada linha desta tabela é uma das partidas que também
 * aparece como ponto nos gráficos acima, o que permite auditar qualquer
 * número da página conferindo a linha correspondente aqui.
 *
 * Dado ausente nunca vira 0 — sempre "—".
 */
function ResultDot({ result }: { result: HistoricalMatch["result"] }) {
  if (result === null) return <span className="text-slate-600">—</span>;
  const styles: Record<string, string> = {
    WIN: "bg-emerald-500/15 text-emerald-300",
    DRAW: "bg-amber-500/15 text-amber-300",
    LOSS: "bg-rose-500/15 text-rose-300",
  };
  const labels: Record<string, string> = { WIN: "Vitória", DRAW: "Empate", LOSS: "Derrota" };
  return <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${styles[result]}`}>{labels[result]}</span>;
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-t border-white/5 py-1.5 first:border-t-0">
      <span className="text-[11px] text-slate-500">{label}</span>
      <span className="text-xs font-medium text-white">{value}</span>
    </div>
  );
}

/**
 * Versão mobile (item 9 do Estágio 7): cada partida vira um card
 * expansível, em vez de uma tabela larga comprimida. NENHUMA informação é
 * removida em relação à tabela desktop — os mesmos 15 campos continuam
 * disponíveis, só reorganizados: os campos mais importantes (data,
 * adversário, mando, resultado, placar) ficam sempre visíveis; o resto
 * aparece ao expandir o card (`<details>` nativo, sem necessidade de
 * JavaScript para funcionar, com boa área de toque no cabeçalho).
 */
function MatchCard({ match }: { match: HistoricalMatch }) {
  const m = match;
  const goalsTotal = m.goalsFor !== null && m.goalsAgainst !== null ? m.goalsFor + m.goalsAgainst : null;
  const scoreLabel =
    m.isHome === null
      ? null
      : m.isHome
      ? m.goalsFor !== null && m.goalsAgainst !== null
        ? `${m.goalsFor} x ${m.goalsAgainst}`
        : null
      : m.goalsAgainst !== null && m.goalsFor !== null
      ? `${m.goalsAgainst} x ${m.goalsFor}`
      : null;

  return (
    <details className="group rounded-lg border border-white/10 bg-white/5 open:bg-white/[0.07]">
      <summary className="flex min-h-[44px] cursor-pointer select-none items-center justify-between gap-3 px-3 py-2.5">
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <span>{formatDateFull(m.date)}</span>
            {m.isHome !== null && (
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] ${
                  m.isHome ? "bg-blue-500/15 text-blue-300" : "bg-orange-500/15 text-orange-300"
                }`}
              >
                {m.isHome ? "Casa" : "Fora"}
              </span>
            )}
          </div>
          <p className="truncate text-sm font-medium text-white">
            <Cell value={m.opponentName} />
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="text-right">
            <p className="text-sm font-semibold text-white">
              <Cell value={scoreLabel} />
            </p>
            <ResultDot result={m.result} />
          </div>
          <svg
            viewBox="0 0 20 20"
            fill="none"
            className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180"
            aria-hidden="true"
          >
            <path d="M5 7.5L10 12.5L15 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </summary>
      <div className="space-y-0.5 border-t border-white/10 px-3 pb-3 pt-1">
        <DetailRow label="Competição" value={<Cell value={m.competition} />} />
        <DetailRow label="Gols marcados" value={<Cell value={m.goalsFor} />} />
        <DetailRow label="Gols sofridos" value={<Cell value={m.goalsAgainst} />} />
        <DetailRow label="Gols totais" value={<Cell value={goalsTotal} />} />
        <DetailRow label="Escanteios a favor" value={<Cell value={m.cornersFor} />} />
        <DetailRow label="Escanteios contra" value={<Cell value={m.cornersAgainst} />} />
        <DetailRow label="Escanteios totais" value={<Cell value={m.cornersTotal} />} />
        <DetailRow
          label="Cartões amarelos (a favor / contra)"
          value={
            <Cell
              value={
                m.yellowCardsFor !== null && m.yellowCardsAgainst !== null
                  ? `${m.yellowCardsFor} / ${m.yellowCardsAgainst}`
                  : null
              }
            />
          }
        />
        <DetailRow label="Posse de bola" value={<Cell value={m.possessionFor !== null ? `${m.possessionFor}%` : null} />} />
        <DetailRow label="Árbitro" value={<Cell value={m.referee} />} />
      </div>
    </details>
  );
}

export function MatchHistoryTable({ matches }: { matches: HistoricalMatch[] }) {
  if (matches.length === 0) {
    return <p className="text-sm text-slate-400">Nenhuma partida disponível para esta amostra.</p>;
  }

  return (
    <>
      {/* Mobile: cada partida é um card expansível (ver MatchCard acima) —
          nenhum dado removido em relação à tabela, só reorganizado. */}
      <div className="space-y-2 md:hidden">
        {matches.map((m) => (
          <MatchCard key={m.fixtureId} match={m} />
        ))}
      </div>

      {/* Desktop/tablet: tabela original, inalterada. */}
      <div className="hidden overflow-x-auto rounded-lg border border-white/10 md:block">
      <table className="w-full min-w-[1180px] text-left text-xs">
        <thead className="bg-white/5 text-slate-300">
          <tr>
            <th className="px-2.5 py-2 font-medium">Data</th>
            <th className="px-2.5 py-2 font-medium">Competição</th>
            <th className="px-2.5 py-2 font-medium">Adversário</th>
            <th className="px-2.5 py-2 font-medium">Mando</th>
            <th className="px-2.5 py-2 font-medium">Resultado</th>
            <th className="px-2.5 py-2 font-medium">Placar</th>
            <th className="px-2.5 py-2 font-medium">Gols marcados</th>
            <th className="px-2.5 py-2 font-medium">Gols sofridos</th>
            <th className="px-2.5 py-2 font-medium">Gols totais</th>
            <th className="px-2.5 py-2 font-medium">Escanteios a favor</th>
            <th className="px-2.5 py-2 font-medium">Escanteios contra</th>
            <th className="px-2.5 py-2 font-medium">Escanteios totais</th>
            <th className="px-2.5 py-2 font-medium">Cartões amarelos</th>
            <th className="px-2.5 py-2 font-medium">Posse de bola</th>
            <th className="px-2.5 py-2 font-medium">Árbitro</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {matches.map((m) => {
            const homeGoals = m.isHome ? m.goalsFor : m.goalsAgainst;
            const awayGoals = m.isHome ? m.goalsAgainst : m.goalsFor;
            const goalsTotal = m.goalsFor !== null && m.goalsAgainst !== null ? m.goalsFor + m.goalsAgainst : null;
            return (
              <tr key={m.fixtureId}>
                <td className="whitespace-nowrap px-2.5 py-2 text-slate-300">{formatDateFull(m.date)}</td>
                <td className="px-2.5 py-2 text-slate-300">
                  <Cell value={m.competition} />
                </td>
                <td className="px-2.5 py-2 text-slate-100">
                  <Cell value={m.opponentName} />
                </td>
                <td className="px-2.5 py-2">
                  {m.isHome === null ? (
                    <span className="text-slate-600">—</span>
                  ) : (
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] ${
                        m.isHome ? "bg-blue-500/15 text-blue-300" : "bg-orange-500/15 text-orange-300"
                      }`}
                    >
                      {m.isHome ? "Casa" : "Fora"}
                    </span>
                  )}
                </td>
                <td className="px-2.5 py-2">
                  <Cell value={m.result} />
                </td>
                <td className="px-2.5 py-2 text-slate-100">
                  <Cell value={homeGoals !== null && awayGoals !== null ? `${homeGoals} x ${awayGoals}` : null} />
                </td>
                <td className="px-2.5 py-2 text-white">
                  <Cell value={m.goalsFor} />
                </td>
                <td className="px-2.5 py-2 text-white">
                  <Cell value={m.goalsAgainst} />
                </td>
                <td className="px-2.5 py-2 text-white">
                  <Cell value={goalsTotal} />
                </td>
                <td className="px-2.5 py-2 text-white">
                  <Cell value={m.cornersFor} />
                </td>
                <td className="px-2.5 py-2 text-white">
                  <Cell value={m.cornersAgainst} />
                </td>
                <td className="px-2.5 py-2 text-white">
                  <Cell value={m.cornersTotal} />
                </td>
                <td className="px-2.5 py-2 text-white">
                  <Cell
                    value={
                      m.yellowCardsFor !== null && m.yellowCardsAgainst !== null
                        ? `${m.yellowCardsFor} / ${m.yellowCardsAgainst}`
                        : null
                    }
                  />
                </td>
                <td className="px-2.5 py-2 text-white">
                  <Cell value={m.possessionFor !== null ? `${m.possessionFor}%` : null} />
                </td>
                <td className="px-2.5 py-2 text-slate-300">
                  <Cell value={m.referee} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
    </>
  );
}
