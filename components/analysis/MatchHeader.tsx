"use client";

import type { MatchAnalysisResult } from "@/lib/history/matchAnalysisService";

function formatDateTime(iso: string | null): string {
  if (!iso) return "Data não disponível";
  try {
    const d = new Date(iso.replace(" ", "T") + "Z");
    return d.toLocaleString("pt-BR", {
      timeZone: "UTC",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }) + " (UTC)";
  } catch {
    return iso;
  }
}

export function MatchHeader({ analysis }: { analysis: MatchAnalysisResult }) {
  return (
    <div className="space-y-4 text-center">
      <p className="text-xs uppercase tracking-wide text-slate-400">
        {analysis.competition ?? "Competição não disponível"}
        {analysis.season ? ` · ${analysis.season}` : ""}
        {analysis.round ? ` · Rodada ${analysis.round}` : ""}
      </p>
      <div className="flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-6">
        <div className="flex items-center gap-2">
          {analysis.home.imagePath && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={analysis.home.imagePath} alt="" className="h-10 w-10 object-contain" />
          )}
          <span className="text-lg font-bold text-white">{analysis.home.teamName ?? "Mandante"}</span>
        </div>
        <span className="text-slate-500">x</span>
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-white">{analysis.away.teamName ?? "Visitante"}</span>
          {analysis.away.imagePath && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={analysis.away.imagePath} alt="" className="h-10 w-10 object-contain" />
          )}
        </div>
      </div>
      <p className="text-sm text-slate-400">
        {formatDateTime(analysis.kickoff)}
        {analysis.venueName ? ` · ${analysis.venueName}` : ""}
      </p>
    </div>
  );
}
