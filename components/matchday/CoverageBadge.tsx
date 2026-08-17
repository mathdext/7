"use client";

import type { FixtureCoverageBadge } from "@/lib/history/coverageService";

const STYLES: Record<FixtureCoverageBadge, string> = {
  green: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  yellow: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  red: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

const LABELS: Record<FixtureCoverageBadge, string> = {
  green: "🟢 Análise disponível",
  yellow: "🟡 Dados limitados",
  red: "🔴 Fora da cobertura",
};

export function CoverageBadge({ level }: { level: FixtureCoverageBadge }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${STYLES[level]}`}>
      {LABELS[level]}
    </span>
  );
}
