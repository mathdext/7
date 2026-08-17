"use client";

import { formatUnitValue } from "@/lib/stats/format";
import type { StatUnit } from "@/lib/stats/timeSeries";

export interface ComparisonBar {
  label: string;
  value: number | null;
  color: string;
  /** nota opcional, ex: "8/10 jogos" — exibida sob o rótulo */
  note?: string;
}

const BAR_AREA_HEIGHT = 96; // px

/**
 * Gráfico de barras genérico e reutilizável para comparações históricas
 * simples: mandante-vs-visitante na mesma estatística, ou "Últimos 5/10/15"
 * do mesmo time. Recebe só valores já agregados (nunca dados brutos da
 * Sportmonks) — sem nenhuma conclusão automática, só o valor de cada barra.
 */
export function HistoricalComparisonChart({
  unit,
  bars,
}: {
  unit: StatUnit;
  bars: ComparisonBar[];
}) {
  const distinctColors = new Set(bars.map((b) => b.color));
  const numericValues = bars.map((b) => b.value).filter((v): v is number => v !== null);
  const maxValue = Math.max(...numericValues, unit === "percent" ? 100 : 1);

  return (
    <div className="space-y-2">
      {distinctColors.size > 1 && (
        <div className="mb-2 flex flex-wrap gap-3 text-[10px] text-slate-400">
          {bars.map((b) => (
            <span key={b.label} className="inline-flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: b.color }} />
              {b.label}
            </span>
          ))}
        </div>
      )}
      <div className="flex items-end justify-center gap-6 sm:gap-10" style={{ height: BAR_AREA_HEIGHT + 36 }}>
        {bars.map((b) => {
          const heightPx = b.value !== null ? Math.max(3, (b.value / maxValue) * BAR_AREA_HEIGHT) : 0;
          return (
            <div key={b.label} className="flex w-16 flex-col items-center justify-end gap-1 sm:w-20">
              <span className="text-[11px] font-medium text-white">
                {b.value !== null ? formatUnitValue(b.value, unit) : "—"}
              </span>
              <div className="flex w-full items-end justify-center" style={{ height: BAR_AREA_HEIGHT }}>
                <div
                  className="w-8 rounded-t-[4px] sm:w-10"
                  style={{
                    height: heightPx,
                    backgroundColor: b.value !== null ? b.color : "transparent",
                    border: b.value === null ? "1px dashed rgba(255,255,255,0.15)" : undefined,
                  }}
                />
              </div>
              <span className="text-center text-[10px] leading-tight text-slate-500">{b.label}</span>
              {b.note && <span className="text-center text-[9px] leading-tight text-slate-600">{b.note}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
