"use client";

import type { TeamAnalysisBlock } from "@/lib/history/matchAnalysisService";
import { formatUnitValue } from "@/lib/stats/format";

/**
 * Cards compactos de resumo estatístico — só para mobile (item 7 do
 * Estágio 7): "GOLS 1,8 / ESCANTEIOS 10,4 / CARTÕES 2,3 / POSSE 57%".
 *
 * Usa exatamente os mesmos números já calculados em `block.averages`
 * (nenhum cálculo novo, nenhuma chamada nova) — só reapresenta o valor
 * principal de cada estatística num card grande e legível sem zoom, como
 * uma "primeira leitura" rápida. Todo o detalhe que já existia (marcados vs
 * sofridos, "dados disponíveis: x/y", frequências, avisos de amostra
 * limitada) continua presente logo abaixo, em `StatComparisonSection` — os
 * cards aqui não substituem nem escondem nenhuma informação, só adiantam o
 * número mais importante de forma bem visível.
 *
 * Visível só abaixo do breakpoint `md` (`md:hidden`) — no desktop o resumo
 * continua sendo só a versão em texto/prosa já existente, sem alteração.
 */
const QUICK_METRICS: {
  key: string;
  label: string;
  field: "avgFor" | "avgTotal";
}[] = [
  { key: "goals", label: "Gols", field: "avgFor" },
  { key: "corners", label: "Escanteios", field: "avgTotal" },
  { key: "yellow_cards", label: "Cartões", field: "avgTotal" },
  { key: "possession", label: "Posse", field: "avgFor" },
];

function TeamQuickStats({ block, venueLabel }: { block: TeamAnalysisBlock; venueLabel: string }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-slate-300">
        {block.teamName ?? "—"} <span className="text-slate-500">({venueLabel})</span>
      </p>
      <div className="grid grid-cols-2 gap-2">
        {QUICK_METRICS.map((metric) => {
          const avg = block.averages.find((a) => a.key === metric.key);
          const value = avg ? avg[metric.field] : null;
          const available = metric.field === "avgFor" ? avg?.availableFor : avg?.availableTotal;
          return (
            <div key={metric.key} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{metric.label}</p>
              <p className="text-2xl font-bold tabular-nums text-white">
                {value !== null && avg ? formatUnitValue(value, avg.unit) : "—"}
              </p>
              <p className="text-[10px] text-slate-600">
                dados: {available ?? 0}/{block.matchesUsed}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function QuickStatsMobile({ home, away }: { home: TeamAnalysisBlock; away: TeamAnalysisBlock }) {
  return (
    <div className="space-y-4 md:hidden">
      <TeamQuickStats block={home} venueLabel="em casa" />
      <TeamQuickStats block={away} venueLabel="fora" />
    </div>
  );
}
