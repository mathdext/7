"use client";

import type { FixtureSummary } from "@/lib/sportmonks/transform";

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso.replace(" ", "T") + (iso.includes("Z") ? "" : "Z"));
    return d.toLocaleString("pt-BR", { timeZone: "UTC", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) + " (UTC)";
  } catch {
    return iso;
  }
}

export function FixturesList({
  fixtures,
  selectedId,
  onSelect,
}: {
  fixtures: FixtureSummary[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}) {
  if (fixtures.length === 0) {
    return (
      <p className="text-sm text-slate-400">
        Nenhum jogo encontrado para esta data (ou os jogos existem mas não estão cobertos pelo
        seu plano/token).
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-white/10">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-white/5 text-slate-300">
          <tr>
            <th className="px-3 py-2 font-medium">Competição</th>
            <th className="px-3 py-2 font-medium">Horário</th>
            <th className="px-3 py-2 font-medium">Mandante</th>
            <th className="px-3 py-2 font-medium">Visitante</th>
            <th className="px-3 py-2 font-medium">Status</th>
            <th className="px-3 py-2 font-medium">ID</th>
            <th className="px-3 py-2 font-medium"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {fixtures.map((f) => (
            <tr
              key={f.id}
              className={`${selectedId === f.id ? "bg-blue-500/10" : ""} hover:bg-white/5`}
            >
              <td className="px-3 py-2">{f.leagueName ?? <NullBadge />}</td>
              <td className="px-3 py-2">{formatDateTime(f.startingAt)}</td>
              <td className="px-3 py-2">{f.homeTeam ?? <NullBadge />}</td>
              <td className="px-3 py-2">{f.awayTeam ?? <NullBadge />}</td>
              <td className="px-3 py-2">{f.statusName ?? <NullBadge />}</td>
              <td className="px-3 py-2 font-mono text-xs text-slate-400">{f.id}</td>
              <td className="px-3 py-2">
                <button
                  onClick={() => onSelect(f.id)}
                  className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500"
                >
                  Ver dados da partida
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function NullBadge() {
  return (
    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] uppercase tracking-wide text-slate-400">
      não disponível
    </span>
  );
}
