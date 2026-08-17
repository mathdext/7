"use client";

import type { TeamAnalysisBlock } from "@/lib/history/matchAnalysisService";

function fmt(value: number | null, unit: "count" | "percent"): string {
  if (value === null) return "Indisponível";
  return unit === "percent" ? `${value}%` : String(value);
}

function TeamStatCard({
  block,
  categoryKey,
  forLabel,
  againstLabel,
  showTotal,
  frequencyPrefix,
}: {
  block: TeamAnalysisBlock;
  categoryKey: string;
  forLabel: string;
  againstLabel: string | null;
  showTotal: boolean;
  frequencyPrefix: string | null;
}) {
  const avg = block.averages.find((a) => a.key === categoryKey);
  const freqRows = frequencyPrefix
    ? block.frequencies.filter((f) => f.key.startsWith(frequencyPrefix))
    : [];

  const venueLabel = block.venue === "home" ? "como mandante" : "como visitante";
  const limitedMatches = block.sampleBelowRequested;
  const limitedStat = avg ? avg.availableFor < block.matchesUsed : false;

  return (
    <div className="min-w-0 flex-1 space-y-3 rounded-lg border border-white/10 bg-white/5 p-4">
      <div>
        <p className="text-sm font-semibold text-white">{block.teamName ?? "—"}</p>
        <p className="text-xs text-slate-500">
          Últimos {block.matchesUsed} jogos {venueLabel}
          {limitedMatches && (
            <span className="ml-1 text-amber-400">
              (⚠ apenas {block.matchesUsed}/{block.limitRequested} jogos encontrados)
            </span>
          )}
        </p>
      </div>

      {!avg || (avg.availableFor === 0 && avg.availableAgainst === 0) ? (
        <p className="text-xs text-slate-500">Dados indisponíveis: 0/{block.matchesUsed} partidas com esta estatística.</p>
      ) : (
        <div className="space-y-1 text-sm text-slate-300">
          <p>
            {forLabel}: <span className="text-white">{fmt(avg.avgFor, avg.unit)}</span>{" "}
            <span className="text-xs text-slate-500">
              (dados disponíveis: {avg.availableFor}/{block.matchesUsed})
            </span>
          </p>
          {againstLabel && (
            <p>
              {againstLabel}: <span className="text-white">{fmt(avg.avgAgainst, avg.unit)}</span>{" "}
              <span className="text-xs text-slate-500">
                (dados disponíveis: {avg.availableAgainst}/{block.matchesUsed})
              </span>
            </p>
          )}
          {showTotal && avg.avgTotal !== null && (
            <p>
              Total: <span className="text-white">{fmt(avg.avgTotal, avg.unit)}</span>{" "}
              <span className="text-xs text-slate-500">
                (dados disponíveis: {avg.availableTotal}/{block.matchesUsed})
              </span>
            </p>
          )}
          {limitedStat && (
            <p className="text-xs text-amber-400">⚠ Amostra limitada para esta estatística.</p>
          )}
        </div>
      )}

      {freqRows.length > 0 && (
        <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
          {freqRows.map((f) => (
            <div key={f.key} className="rounded-md border border-white/10 bg-black/20 p-2 text-center">
              <p className="text-[11px] text-slate-400">{f.label}</p>
              <p className="text-sm font-semibold text-white">
                {f.percentage !== null ? `${f.percentage}%` : "—"}
              </p>
              <p className="text-[11px] text-slate-500">
                {f.occurrences}/{f.validGames}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function StatComparisonSection({
  title,
  categoryKey,
  forLabel,
  againstLabel,
  showTotal = true,
  frequencyPrefix = null,
  home,
  away,
}: {
  title: string;
  categoryKey: string;
  forLabel: string;
  againstLabel: string | null;
  showTotal?: boolean;
  frequencyPrefix?: string | null;
  home: TeamAnalysisBlock;
  away: TeamAnalysisBlock;
}) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">{title}</h3>
      <div className="flex flex-col gap-3 md:flex-row">
        <TeamStatCard
          block={home}
          categoryKey={categoryKey}
          forLabel={forLabel}
          againstLabel={againstLabel}
          showTotal={showTotal}
          frequencyPrefix={frequencyPrefix}
        />
        <TeamStatCard
          block={away}
          categoryKey={categoryKey}
          forLabel={forLabel}
          againstLabel={againstLabel}
          showTotal={showTotal}
          frequencyPrefix={frequencyPrefix}
        />
      </div>
    </div>
  );
}
