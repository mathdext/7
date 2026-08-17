"use client";

import type { TeamAnalysisBlock } from "@/lib/history/matchAnalysisService";
import { STAT_SERIES_DEFINITIONS, buildStatTimeSeries, type StatSeriesDefinition } from "@/lib/stats/timeSeries";
import { TrendChart } from "@/components/charts/TrendChart";
import { StatisticsSummary } from "@/components/charts/StatisticsSummary";
import { HistoricalComparisonChart } from "@/components/charts/HistoricalComparisonChart";
import { SERIES_COLOR } from "@/lib/stats/chartColors";

const GROUPS: { title: string; seriesKeys: string[] }[] = [
  { title: "Gols", seriesKeys: ["goals_for", "goals_against", "goals_total"] },
  { title: "Escanteios", seriesKeys: ["corners_for", "corners_against", "corners_total"] },
  { title: "Cartões amarelos", seriesKeys: ["yellow_cards_total"] },
  { title: "Posse de bola", seriesKeys: ["possession_for"] },
];

function seriesByKey(key: string): StatSeriesDefinition {
  const def = STAT_SERIES_DEFINITIONS.find((s) => s.key === key);
  if (!def) throw new Error(`Série estatística desconhecida: ${key}`);
  return def;
}

function StatSeriesBlock({
  def,
  home,
  away,
  homeName,
  awayName,
}: {
  def: StatSeriesDefinition;
  home: TeamAnalysisBlock;
  away: TeamAnalysisBlock;
  homeName: string | null;
  awayName: string | null;
}) {
  const homePoints = buildStatTimeSeries(home.matches, def);
  const awayPoints = buildStatTimeSeries(away.matches, def);

  const homeMean =
    homePoints.length > 0 ? homePoints.reduce((acc, p) => acc + p.value, 0) / homePoints.length : null;
  const awayMean =
    awayPoints.length > 0 ? awayPoints.reduce((acc, p) => acc + p.value, 0) / awayPoints.length : null;

  return (
    <div className="space-y-4 rounded-lg border border-white/10 bg-white/[0.02] p-4">
      <p className="text-sm font-semibold text-white">{def.label}</p>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <p className="text-xs font-medium text-slate-300">{homeName ?? "Mandante"} (em casa)</p>
          <TrendChart
            seriesLabel={def.shortLabel}
            unit={def.unit}
            points={homePoints}
            color={SERIES_COLOR.home}
            totalMatches={home.matchesUsed}
          />
          <StatisticsSummary
            title={def.label.toUpperCase()}
            unit={def.unit}
            values={homePoints.map((p) => p.value)}
            totalMatches={home.matchesUsed}
          />
        </div>
        <div className="space-y-3">
          <p className="text-xs font-medium text-slate-300">{awayName ?? "Visitante"} (fora)</p>
          <TrendChart
            seriesLabel={def.shortLabel}
            unit={def.unit}
            points={awayPoints}
            color={SERIES_COLOR.away}
            totalMatches={away.matchesUsed}
          />
          <StatisticsSummary
            title={def.label.toUpperCase()}
            unit={def.unit}
            values={awayPoints.map((p) => p.value)}
            totalMatches={away.matchesUsed}
          />
        </div>
      </div>

      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          Comparação direta — médias da amostra selecionada
        </p>
        <HistoricalComparisonChart
          unit={def.unit}
          bars={[
            { label: homeName ?? "Mandante", value: homeMean, color: SERIES_COLOR.home, note: `${homePoints.length}/${home.matchesUsed} jogos` },
            { label: awayName ?? "Visitante", value: awayMean, color: SERIES_COLOR.away, note: `${awayPoints.length}/${away.matchesUsed} jogos` },
          ]}
        />
      </div>
    </div>
  );
}

export function TrendVariabilitySection({
  home,
  away,
}: {
  home: TeamAnalysisBlock;
  away: TeamAnalysisBlock;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
          Tendência e variabilidade das estatísticas
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Gráficos partida-a-partida da amostra selecionada acima (Últimos 5/10/15), na ordem cronológica
          real (mais antiga → mais recente). A linha de tendência descreve apenas o que já aconteceu na
          amostra observada — nunca é uma previsão. Ver o rodapé de cada gráfico para a metodologia exata.
        </p>
      </div>

      {GROUPS.map((group) => (
        <div key={group.title} className="space-y-4">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">{group.title}</h4>
          {group.seriesKeys.map((key) => (
            <StatSeriesBlock
              key={key}
              def={seriesByKey(key)}
              home={home}
              away={away}
              homeName={home.teamName}
              awayName={away.teamName}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
