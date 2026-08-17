"use client";

import { computeVariabilitySummary } from "@/lib/stats/statistics";
import { formatUnitValue } from "@/lib/stats/format";
import type { StatUnit } from "@/lib/stats/timeSeries";

function Chip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-white/10 bg-black/20 px-2.5 py-1.5 text-center">
      <p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

/**
 * Painel de variabilidade — recebe só valores JÁ NÃO-NULOS (`values`) e o
 * tamanho total da amostra selecionada (`totalMatches`), nunca dados brutos
 * da Sportmonks. Segue exatamente o exemplo do pedido original: "ESCANTEIOS
 * TOTAIS — Média: 10,4 — Mediana: 10 — Mínimo: 7 — Máximo: 15 — Amplitude: 8
 * — Desvio padrão: 2,4 — Dados disponíveis: 10/10".
 */
export function StatisticsSummary({
  title,
  unit,
  values,
  totalMatches,
}: {
  title?: string;
  unit: StatUnit;
  values: number[];
  totalMatches: number;
}) {
  const summary = computeVariabilitySummary(values);

  return (
    <div className="space-y-2">
      {title && <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{title}</p>}
      {!summary ? (
        <p className="text-xs text-slate-500">Dados insuficientes (0/{totalMatches} partidas com este dado).</p>
      ) : (
        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
          <Chip label="Média" value={formatUnitValue(summary.mean!, unit)} />
          <Chip label="Mediana (P50)" value={formatUnitValue(summary.median!, unit)} />
          <Chip label="Mínimo" value={formatUnitValue(summary.min!, unit, 0)} />
          <Chip label="Máximo" value={formatUnitValue(summary.max!, unit, 0)} />
          <Chip label="Amplitude" value={formatUnitValue(summary.amplitude!, unit, 0)} />
          <Chip
            label="Desvio padrão"
            value={summary.standardDeviation !== null ? formatUnitValue(summary.standardDeviation, unit) : "—"}
          />
          <Chip
            label="Coef. variação"
            value={summary.coefficientOfVariation !== null ? `${formatUnitValue(summary.coefficientOfVariation, "count")}%` : "—"}
          />
          <Chip label="P25" value={summary.p25 !== null ? formatUnitValue(summary.p25, unit) : "—"} />
          <Chip label="P75" value={summary.p75 !== null ? formatUnitValue(summary.p75, unit) : "—"} />
        </div>
      )}
      <p className="text-[10px] text-slate-600">
        Dados disponíveis: {summary?.count ?? 0}/{totalMatches}
      </p>
    </div>
  );
}
