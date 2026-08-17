"use client";

import type { StatisticRow } from "@/lib/sportmonks/transform";

function formatValue(value: number | string | null, unit?: "count" | "percent"): string {
  if (value === null || value === undefined) return "—";
  if (unit === "percent") return `${value}%`;
  return String(value);
}

export function StatisticsPanel({ statistics }: { statistics: StatisticRow[] }) {
  const found = statistics.filter((s) => s.found);
  const missing = statistics.filter((s) => !s.found);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 text-sm">
        <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-emerald-300">
          {found.length} de {statistics.length} estatísticas encontradas
        </span>
        {missing.length > 0 && (
          <span className="rounded-full bg-rose-500/15 px-3 py-1 text-rose-300">
            {missing.length} não encontradas nesta partida
          </span>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-white/10">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="bg-white/5 text-slate-300">
            <tr>
              <th className="px-3 py-2 font-medium">Estatística</th>
              <th className="px-3 py-2 font-medium">type_id</th>
              <th className="px-3 py-2 font-medium">Encontrada?</th>
              <th className="px-3 py-2 font-medium">Mandante</th>
              <th className="px-3 py-2 font-medium">Visitante</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {statistics.map((s) => (
              <tr key={s.key}>
                <td className="px-3 py-2">{s.label}</td>
                <td className="px-3 py-2 font-mono text-xs text-slate-400">{s.typeId}</td>
                <td className="px-3 py-2">
                  {s.found ? (
                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300">
                      encontrada
                    </span>
                  ) : (
                    <span className="rounded bg-rose-500/15 px-2 py-0.5 text-xs text-rose-300">
                      não disponível
                    </span>
                  )}
                </td>
                <td className="px-3 py-2">{formatValue(s.home, s.unit)}</td>
                <td className="px-3 py-2">{formatValue(s.away, s.unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-slate-500">
        &quot;Não disponível&quot; significa que o type_id correspondente não veio na resposta da
        Sportmonks para esta partida específica — pode ser porque a partida ainda não começou,
        porque o provedor de dados não cobre essa estatística para esta competição, ou porque o
        seu plano/token não dá acesso a ela. Nenhum valor é inventado nesta tela.
      </p>
    </div>
  );
}
