"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { MatchHeader } from "@/components/analysis/MatchHeader";
import { StatComparisonSection } from "@/components/analysis/StatComparisonSection";
import { GoalTimingSection } from "@/components/analysis/GoalTimingSection";
import { ComparisonTable } from "@/components/analysis/ComparisonTable";
import { FrequencyComparison } from "@/components/analysis/FrequencyComparison";
import { TrendVariabilitySection } from "@/components/analysis/TrendVariabilitySection";
import { EvolutionSection } from "@/components/analysis/EvolutionSection";
import { DistributionSection } from "@/components/analysis/DistributionSection";
import { MatchHistorySection } from "@/components/analysis/MatchHistorySection";
import { HomeAwaySplitSection } from "@/components/analysis/HomeAwaySplitSection";
import { QuickStatsMobile } from "@/components/analysis/QuickStatsMobile";
import { CollapsibleSection } from "@/components/mobile/CollapsibleSection";
import { RawJsonViewer } from "@/components/RawJsonViewer";
import type { MatchAnalysisApiResponse } from "@/lib/history/matchdayContracts";
import type { ApiErrorResponse } from "@/lib/sportmonks/apiContracts";

const LIMIT_OPTIONS = [5, 10, 15] as const;

function BlockLabel({ id, title }: { id: string; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="rounded bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-bold text-blue-300">{id}</span>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">{title}</h2>
    </div>
  );
}

export default function MatchAnalysisPage({
  params,
}: {
  params: Promise<{ fixtureId: string }>;
}) {
  const { fixtureId } = use(params);
  const [limit, setLimit] = useState<number>(10);
  const [data, setData] = useState<MatchAnalysisApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load(newLimit: number) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/matches/${fixtureId}/analysis?limit=${newLimit}`);
      const body = await res.json();
      if (!res.ok) throw new Error((body as ApiErrorResponse).error ?? `Erro HTTP ${res.status}`);
      setData(body as MatchAnalysisApiResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(limit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixtureId]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10 sm:px-8">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold text-white">Análise da Partida</h1>
          <Link href="/" className="text-xs text-blue-400 hover:underline">
            ← Jogos de Hoje
          </Link>
        </div>
        <p className="text-sm text-slate-400">
          Comparação objetiva entre o histórico recente do mandante em casa e do visitante fora,
          calculada apenas sobre dados realmente disponíveis. O sistema mostra o que aconteceu e como os
          dados variaram — nunca o que vai acontecer.
        </p>
      </header>

      {loading && <p className="text-sm text-slate-400">Carregando análise...</p>}

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {data && (
        <>
          {/* Contexto da partida — competição, temporada, rodada, estádio, mandante/visitante,
              data (metadados já disponíveis, sem inferir força de adversário ou ranking). */}
          <section className="space-y-6 rounded-xl border border-white/10 bg-white/[0.03] p-6">
            <MatchHeader analysis={data.analysis} />

            <div className="flex flex-col items-center gap-2">
              <p className="text-xs uppercase tracking-wide text-slate-500">Contexto da amostra</p>
              <div className="flex flex-wrap justify-center gap-2">
                {LIMIT_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => {
                      setLimit(opt);
                      void load(opt);
                    }}
                    className={`min-h-[44px] min-w-[44px] rounded-md px-4 py-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      limit === opt ? "bg-blue-600 text-white" : "bg-white/10 text-slate-300 hover:bg-white/20"
                    }`}
                  >
                    Últimos {opt}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-500">
                Mandante: últimos {data.analysis.home.matchesUsed} em casa · Visitante: últimos{" "}
                {data.analysis.away.matchesUsed} fora
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-x-6 gap-y-1 text-xs text-slate-500">
              <span>
                {data.analysis.requestsUsed === 0
                  ? "servido 100% do cache"
                  : `${data.analysis.requestsUsed} requisição(ões) à Sportmonks nesta análise`}
              </span>
              <span>
                cache: fixture {data.analysis.cacheHits.fixtureMeta ? "hit" : "miss"} · mandante{" "}
                {data.analysis.cacheHits.home ? "hit" : "miss"} · visitante{" "}
                {data.analysis.cacheHits.away ? "hit" : "miss"}
              </span>
            </div>
          </section>

          {/* BLOCO A — RESUMO ESTATÍSTICO */}
          <section className="space-y-8 rounded-xl border border-white/10 bg-white/[0.03] p-5">
            <BlockLabel id="A" title="Resumo estatístico" />

            {/* Cards compactos — só mobile (item 7 do Estágio 7). Mesmos
                números de StatComparisonSection abaixo, só destacados
                primeiro para leitura rápida sem zoom. */}
            <QuickStatsMobile home={data.analysis.home} away={data.analysis.away} />

            <StatComparisonSection
              title="Gols"
              categoryKey="goals"
              forLabel="Marcados"
              againstLabel="Sofridos"
              frequencyPrefix="goals_total"
              home={data.analysis.home}
              away={data.analysis.away}
            />
            <GoalTimingSection home={data.analysis.home} away={data.analysis.away} />
            <StatComparisonSection
              title="Escanteios"
              categoryKey="corners"
              forLabel="A favor"
              againstLabel="Contra"
              frequencyPrefix="corners_total"
              home={data.analysis.home}
              away={data.analysis.away}
            />
            <StatComparisonSection
              title="Cartões amarelos"
              categoryKey="yellow_cards"
              forLabel="A favor"
              againstLabel="Contra"
              frequencyPrefix="yellow_cards_total"
              home={data.analysis.home}
              away={data.analysis.away}
            />
            <StatComparisonSection
              title="Posse de bola"
              categoryKey="possession"
              forLabel="Posse média"
              againstLabel={null}
              showTotal={false}
              home={data.analysis.home}
              away={data.analysis.away}
            />

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Tabela de comparação
              </h3>
              <ComparisonTable
                rows={data.analysis.comparisonTable}
                homeName={data.analysis.home.teamName}
                awayName={data.analysis.away.teamName}
              />
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Frequências históricas
              </h3>
              <FrequencyComparison
                rows={data.analysis.frequencyComparison}
                homeName={data.analysis.home.teamName}
                awayName={data.analysis.away.teamName}
              />
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Resumo em texto
              </h3>
              {data.analysis.summarySentences.length === 0 ? (
                <p className="text-sm text-slate-500">Sem dados suficientes para gerar um resumo.</p>
              ) : (
                <ul className="space-y-2 text-sm text-slate-300">
                  {data.analysis.summarySentences.map((s, i) => (
                    <li key={i} className="rounded-md border border-white/10 bg-white/5 px-3 py-2">
                      {s}
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-xs text-slate-500">
                Este resumo descreve apenas médias observadas na amostra selecionada — não indica
                favoritismo, previsão de resultado ou recomendação de aposta.
              </p>
            </div>
          </section>

          {/* BLOCOS B + C — TENDÊNCIA E VARIABILIDADE.
              CollapsibleSection: no mobile é um accordion (aberto por
              padrão, por ser o conteúdo mais importante depois do resumo);
              no desktop (md+) fica sempre visível, sem accordion — igual
              ao comportamento anterior ao Estágio 7. */}
          <section className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
            <CollapsibleSection
              defaultOpenMobile
              title={
                <div className="flex flex-wrap items-center gap-3">
                  <BlockLabel id="B" title="Tendência" />
                  <span className="text-slate-700">+</span>
                  <BlockLabel id="C" title="Variabilidade" />
                </div>
              }
            >
              <TrendVariabilitySection home={data.analysis.home} away={data.analysis.away} />
              <div className="mt-8 border-t border-white/10 pt-6">
                <EvolutionSection home={data.analysis.home} away={data.analysis.away} />
              </div>
            </CollapsibleSection>
          </section>

          {/* BLOCO D — DISTRIBUIÇÃO (accordion fechado por padrão no
              mobile — conteúdo de aprofundamento, não o mais essencial). */}
          <section className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
            <CollapsibleSection defaultOpenMobile={false} title={<BlockLabel id="D" title="Distribuição" />}>
              <DistributionSection home={data.analysis.home} away={data.analysis.away} />
            </CollapsibleSection>
          </section>

          {/* BLOCO E — HISTÓRICO JOGO A JOGO (accordion fechado por padrão
              no mobile — tabela extensa, consultada sob demanda). */}
          <section className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
            <CollapsibleSection
              defaultOpenMobile={false}
              title={<BlockLabel id="E" title="Histórico jogo a jogo" />}
            >
              <MatchHistorySection home={data.analysis.home} away={data.analysis.away} />
            </CollapsibleSection>
          </section>

          {/* BLOCO F — COMPARAÇÃO CASA X FORA (accordion fechado por
              padrão no mobile). */}
          <section className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
            <CollapsibleSection
              defaultOpenMobile={false}
              title={<BlockLabel id="F" title="Comparação casa x fora" />}
            >
              <HomeAwaySplitSection home={data.analysis.home} away={data.analysis.away} />
            </CollapsibleSection>
          </section>

          <RawJsonViewer title="Ver resposta completa da API (JSON)" data={data} />
        </>
      )}
    </main>
  );
}
