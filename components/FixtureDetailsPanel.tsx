"use client";

import type { StructuredFixtureDetails } from "@/lib/sportmonks/transform";

function Field({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/5 px-4 py-3">
      <dt className="text-xs uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-1 text-sm text-slate-100">
        {value === null || value === undefined || value === "" ? (
          <span className="text-slate-500">não disponível</span>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}

export function FixtureDetailsPanel({ details }: { details: StructuredFixtureDetails }) {
  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <Field label="ID da partida" value={details.id} />
      <Field label="Competição" value={details.competition.name} />
      <Field label="Temporada" value={details.season.name} />
      <Field label="Rodada" value={details.round.name} />
      <Field label="Data e horário (kickoff)" value={details.kickoff} />
      <Field label="Status" value={details.status.name} />
      <Field label="Mandante" value={details.homeTeam.name} />
      <Field label="Visitante" value={details.awayTeam.name} />
      <Field
        label="Placar"
        value={
          details.finalScore && (details.finalScore.home !== null || details.finalScore.away !== null)
            ? `${details.finalScore.home ?? "?"} x ${details.finalScore.away ?? "?"}`
            : null
        }
      />
      <Field label="Resultado (result_info)" value={details.resultInfo} />
      <Field label="Estádio" value={details.venue.name} />
      <Field label="Árbitro" value={details.mainReferee} />
    </dl>
  );
}

export function OfficialsList({ details }: { details: StructuredFixtureDetails }) {
  if (details.referees.length === 0) {
    return <p className="text-sm text-slate-500">Nenhum dado de arbitragem retornado pela API para esta partida.</p>;
  }
  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {details.referees.map((r) => (
        <li
          key={r.id}
          className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm"
        >
          <span className="text-slate-100">{r.name ?? <span className="text-slate-500">não disponível</span>}</span>
          <span className="text-xs uppercase tracking-wide text-slate-400">{r.role ?? "função desconhecida"}</span>
        </li>
      ))}
    </ul>
  );
}
