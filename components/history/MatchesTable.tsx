"use client";

import { Fragment, useState } from "react";
import type { HistoricalMatch } from "@/lib/history/historicalMatch";

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso.replace(" ", "T") + "Z");
    return d.toLocaleDateString("pt-BR", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" });
  } catch {
    return iso;
  }
}

function ResultBadge({ result }: { result: HistoricalMatch["result"] }) {
  if (result === null) {
    return <span className="rounded bg-white/10 px-2 py-0.5 text-xs text-slate-400">—</span>;
  }
  const styles: Record<string, string> = {
    WIN: "bg-emerald-500/15 text-emerald-300",
    DRAW: "bg-amber-500/15 text-amber-300",
    LOSS: "bg-rose-500/15 text-rose-300",
  };
  const labels: Record<string, string> = { WIN: "Vitória", DRAW: "Empate", LOSS: "Derrota" };
  return <span className={`rounded px-2 py-0.5 text-xs ${styles[result]}`}>{labels[result]}</span>;
}

function Cell({ value }: { value: string | number | null }) {
  return value === null || value === undefined ? (
    <span className="text-slate-500">—</span>
  ) : (
    <>{value}</>
  );
}

function DetailField({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-100">
        {value === null || value === undefined ? <span className="text-slate-500">não disponível</span> : value}
      </dd>
    </div>
  );
}

export function MatchesTable({ matches }: { matches: HistoricalMatch[] }) {
  const [expandedId, setExpandedId] = useState<number | null>(null);

  if (matches.length === 0) {
    return <p className="text-sm text-slate-400">Nenhuma partida finalizada encontrada para este filtro.</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-white/10">
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead className="bg-white/5 text-slate-300">
          <tr>
            <th className="px-3 py-2 font-medium">Data</th>
            <th className="px-3 py-2 font-medium">Casa</th>
            <th className="px-3 py-2 font-medium">Visitante</th>
            <th className="px-3 py-2 font-medium">Resultado</th>
            <th className="px-3 py-2 font-medium">Gols</th>
            <th className="px-3 py-2 font-medium">Escanteios</th>
            <th className="px-3 py-2 font-medium">Cartões</th>
            <th className="px-3 py-2 font-medium">Posse</th>
            <th className="px-3 py-2 font-medium"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {matches.map((m) => {
            const isExpanded = expandedId === m.fixtureId;
            const homeName = m.isHome ? m.teamName : m.opponentName;
            const awayName = m.isHome ? m.opponentName : m.teamName;
            const homeGoals = m.isHome ? m.goalsFor : m.goalsAgainst;
            const awayGoals = m.isHome ? m.goalsAgainst : m.goalsFor;
            return (
              <Fragment key={m.fixtureId}>
                <tr>
                  <td className="px-3 py-2 whitespace-nowrap">{formatDate(m.date)}</td>
                  <td className="px-3 py-2">
                    {homeName}
                    {m.isHome && <span className="ml-1 text-[10px] text-blue-400">(analisada)</span>}
                  </td>
                  <td className="px-3 py-2">
                    {awayName}
                    {m.isHome === false && <span className="ml-1 text-[10px] text-blue-400">(analisada)</span>}
                  </td>
                  <td className="px-3 py-2">
                    <ResultBadge result={m.result} />
                  </td>
                  <td className="px-3 py-2">
                    <Cell value={homeGoals !== null && awayGoals !== null ? `${homeGoals} x ${awayGoals}` : null} />
                  </td>
                  <td className="px-3 py-2">
                    <Cell value={m.cornersFor !== null && m.cornersAgainst !== null ? `${m.cornersFor} / ${m.cornersAgainst}` : null} />
                  </td>
                  <td className="px-3 py-2">
                    <Cell value={m.yellowCardsFor !== null && m.yellowCardsAgainst !== null ? `${m.yellowCardsFor} / ${m.yellowCardsAgainst}` : null} />
                  </td>
                  <td className="px-3 py-2">
                    <Cell value={m.possessionFor !== null ? `${m.possessionFor}%` : null} />
                  </td>
                  <td className="px-3 py-2">
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : m.fixtureId)}
                      className="rounded-md bg-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/20"
                    >
                      {isExpanded ? "Fechar" : "Detalhes"}
                    </button>
                  </td>
                </tr>
                {isExpanded && (
                  <tr>
                    <td colSpan={9} className="bg-black/20 px-4 py-4">
                      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
                        <DetailField label="fixture_id" value={m.fixtureId} />
                        <DetailField label="Competição" value={m.competition} />
                        <DetailField label="Temporada" value={m.season} />
                        <DetailField label="Rodada" value={m.round} />
                        <DetailField label="Mandante ou visitante" value={m.isHome === null ? null : m.isHome ? "HOME" : "AWAY"} />
                        <DetailField label="Árbitro" value={m.referee} />
                        <DetailField label="Estádio" value={m.venueName} />
                        <DetailField label="Status" value={m.statusName} />
                        <DetailField label="Gols marcados" value={m.goalsFor} />
                        <DetailField label="Gols sofridos" value={m.goalsAgainst} />
                        <DetailField label="Gols marcados no 1º tempo" value={m.goalsForFirstHalf} />
                        <DetailField label="Gols marcados no 2º tempo" value={m.goalsForSecondHalf} />
                        <DetailField label="Gols sofridos no 1º tempo" value={m.goalsAgainstFirstHalf} />
                        <DetailField label="Gols sofridos no 2º tempo" value={m.goalsAgainstSecondHalf} />
                        <DetailField label="Escanteios a favor" value={m.cornersFor} />
                        <DetailField label="Escanteios contra" value={m.cornersAgainst} />
                        <DetailField label="Escanteios totais" value={m.cornersTotal} />
                        <DetailField label="Cartões amarelos a favor" value={m.yellowCardsFor} />
                        <DetailField label="Cartões amarelos contra" value={m.yellowCardsAgainst} />
                        <DetailField label="Cartões amarelos totais" value={m.yellowCardsTotal} />
                        <DetailField label="Cartões vermelhos a favor" value={m.redCardsFor} />
                        <DetailField label="Cartões vermelhos contra" value={m.redCardsAgainst} />
                        <DetailField label="Faltas a favor" value={m.foulsFor} />
                        <DetailField label="Faltas contra" value={m.foulsAgainst} />
                        <DetailField label="Finalizações a favor" value={m.shotsFor} />
                        <DetailField label="Finalizações contra" value={m.shotsAgainst} />
                        <DetailField label="Finalizações no alvo a favor" value={m.shotsOnTargetFor} />
                        <DetailField label="Finalizações no alvo contra" value={m.shotsOnTargetAgainst} />
                        <DetailField label="Posse a favor" value={m.possessionFor !== null ? `${m.possessionFor}%` : null} />
                        <DetailField label="Posse contra" value={m.possessionAgainst !== null ? `${m.possessionAgainst}%` : null} />
                        <DetailField label="xG a favor" value={m.xgFor} />
                        <DetailField label="xG contra" value={m.xgAgainst} />
                      </dl>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
