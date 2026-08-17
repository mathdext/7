"use client";

import { useRouter } from "next/navigation";
import type { MatchdayFixture } from "@/lib/history/matchdayService";
import { CoverageBadge } from "./CoverageBadge";

function formatTime(iso: string | null): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso.replace(" ", "T") + "Z");
    return d.toLocaleTimeString("pt-BR", { timeZone: "UTC", hour: "2-digit", minute: "2-digit" }) + " UTC";
  } catch {
    return iso;
  }
}

function TeamCell({ team, center = false }: { team: MatchdayFixture["homeTeam"]; center?: boolean }) {
  return (
    <div className={`flex min-w-0 max-w-full items-center gap-2 ${center ? "w-full justify-center" : ""}`}>
      {team.imagePath ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={team.imagePath} alt="" className="h-6 w-6 shrink-0 object-contain" />
      ) : (
        <div className="h-6 w-6 shrink-0 rounded bg-white/10" />
      )}
      <span className="truncate">{team.name ?? "—"}</span>
    </div>
  );
}

export function MatchdayList({ fixtures }: { fixtures: MatchdayFixture[] }) {
  const router = useRouter();

  if (fixtures.length === 0) {
    return (
      <p className="text-sm text-slate-400">
        Nenhum jogo encontrado para esta data (ou fora da cobertura do seu plano/token).
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {/* Desktop/tablet: tabela. Mobile: cards empilhados (via classes responsivas abaixo). */}
      <div className="hidden overflow-x-auto rounded-lg border border-white/10 md:block">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-white/5 text-slate-300">
            <tr>
              <th className="px-3 py-2 font-medium">Horário</th>
              <th className="px-3 py-2 font-medium">Competição</th>
              <th className="px-3 py-2 font-medium">Mandante</th>
              <th className="px-3 py-2 font-medium">Visitante</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Cobertura</th>
              <th className="px-3 py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {fixtures.map((f) => (
              <tr key={f.fixtureId} className="hover:bg-white/5">
                <td className="px-3 py-2 whitespace-nowrap">{formatTime(f.kickoff)}</td>
                <td className="px-3 py-2">{f.competition ?? "—"}</td>
                <td className="px-3 py-2">
                  <TeamCell team={f.homeTeam} />
                </td>
                <td className="px-3 py-2">
                  <TeamCell team={f.awayTeam} />
                </td>
                <td className="px-3 py-2">{f.statusName ?? "—"}</td>
                <td className="px-3 py-2">
                  <CoverageBadge level={f.coverage} />
                </td>
                <td className="px-3 py-2">
                  <button
                    onClick={() => router.push(`/match/${f.fixtureId}`)}
                    className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500"
                  >
                    Analisar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: cards verticais (item 5 do Estágio 7) — informação mais
          importante primeiro: mandante, horário, visitante, botão de ação.
          Evita completamente tabela horizontal. */}
      <div className="space-y-3 md:hidden">
        {fixtures.map((f) => (
          <div key={f.fixtureId} className="space-y-3 rounded-lg border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
              <span className="min-w-0 flex-1 truncate">{f.competition ?? "—"}</span>
              <CoverageBadge level={f.coverage} />
            </div>

            <div className="flex flex-col items-center gap-2 py-1">
              <div className="flex w-full min-w-0 items-center justify-center gap-2 text-center">
                <TeamCell team={f.homeTeam} center />
              </div>
              <div className="flex flex-col items-center gap-0.5">
                <span className="rounded-md bg-white/10 px-2.5 py-1 text-sm font-semibold text-white">
                  {formatTime(f.kickoff)}
                </span>
                <span className="text-[10px] text-slate-500">{f.statusName ?? "—"}</span>
              </div>
              <div className="flex w-full min-w-0 items-center justify-center gap-2 text-center">
                <TeamCell team={f.awayTeam} center />
              </div>
            </div>

            <button
              onClick={() => router.push(`/match/${f.fixtureId}`)}
              className="min-h-[44px] w-full rounded-md bg-blue-600 px-3 py-2.5 text-sm font-medium text-white hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              Analisar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
