"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  classifyTrend,
  computeVariabilitySummary,
  type TrendClassification,
} from "@/lib/stats/statistics";
import type { TimeSeriesPoint, StatUnit } from "@/lib/stats/timeSeries";
import { formatDateFull, formatDateShort, formatUnitValue } from "@/lib/stats/format";
import { CHART_GRIDLINE, CHART_SURFACE, CHART_TEXT_MUTED } from "@/lib/stats/chartColors";

// A largura do viewBox é só um sistema de coordenadas interno — não precisa
// bater com pixels reais de tela. Ela fica FIXA; o que muda com o tamanho
// real do container (medido via ResizeObserver, ver `measuredWidth` abaixo)
// é o fator de escala aplicado a fontes/margens/raio dos pontos, para que o
// texto permaneça com um tamanho legível em pixels reais — e não apenas
// "encolha" proporcionalmente junto com o gráfico inteiro (que é o problema
// que telas pequenas tinham antes do Estágio 7: um viewBox de largura fixa
// escalado para 340px deixava fontSize=9 renderizando a ~5px, ilegível).
const BASE_VIEW_W = 640;

const CLASSIFICATION_LABEL: Record<TrendClassification, string> = {
  crescente: "▲ Tendência observada: crescente",
  decrescente: "▼ Tendência observada: decrescente",
  estável: "→ Tendência observada: estável",
  insuficiente: "Dados insuficientes para tendência",
};

function pickLabelIndices(n: number, maxLabels: number): number[] {
  if (n <= 1) return n === 1 ? [0] : [];
  if (n <= maxLabels) return Array.from({ length: n }, (_, i) => i);
  const step = (n - 1) / (maxLabels - 1);
  const idxs = new Set<number>();
  for (let i = 0; i < maxLabels; i++) idxs.add(Math.round(i * step));
  return Array.from(idxs).sort((a, b) => a - b);
}

function niceTicks(min: number, max: number, count = 4): number[] {
  if (min === max) return [min];
  const ticks: number[] = [];
  for (let i = 0; i < count; i++) {
    ticks.push(min + ((max - min) * i) / (count - 1));
  }
  return ticks;
}

/**
 * Mede a largura real (em px) do container do gráfico via ResizeObserver.
 * Isto é a única parte do gráfico que usa detecção client-side — e é
 * exatamente o caso previsto pelo Estágio 7 para isso ("comportamento
 * visual" que CSS puro não resolve sozinho, já que SVG com viewBox escala
 * texto proporcionalmente ao invés de manter um tamanho legível fixo).
 * Não afeta hydration: o valor inicial (`BASE_VIEW_W`) é idêntico no
 * servidor e na primeira pintura no cliente — só depois de montado é que a
 * medição real ajusta o número, o que é apenas um novo render, não uma
 * inconsistência entre servidor/cliente.
 */
function useMeasuredWidth(ref: React.RefObject<HTMLDivElement | null>): number {
  const [width, setWidth] = useState<number>(BASE_VIEW_W);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (w && w > 0) setWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return width;
}

export function TrendChart({
  seriesLabel,
  unit,
  points,
  color,
  totalMatches,
}: {
  /** rótulo curto da estatística, usado só como legenda de contexto (ex: "Escanteios totais") */
  seriesLabel: string;
  unit: StatUnit;
  /** pontos já em ordem cronológica (mais antiga → mais recente), sem valores nulos */
  points: TimeSeriesPoint[];
  color: string;
  /** tamanho total da amostra selecionada (5/10/15), para "dados disponíveis X/Y" */
  totalMatches: number;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const measuredWidth = useMeasuredWidth(wrapperRef);
  // clamp: nunca deixamos o texto menor que o desenho original (scale >= 1),
  // e limitamos o crescimento máximo (<= 2.3x) para não gerar fontes
  // absurdamente grandes num container acidentalmente muito estreito.
  const scale = useMemo(
    () => Math.min(Math.max(BASE_VIEW_W / Math.max(measuredWidth, 1), 1), 2.3),
    [measuredWidth]
  );
  const isCompact = measuredWidth < 420;

  const VIEW_W = BASE_VIEW_W;
  const VIEW_H = isCompact ? 300 : 260;
  const MARGIN = useMemo(
    () => ({
      top: Math.round(40 * Math.min(scale, 1.55)),
      right: Math.round(14 * scale),
      bottom: Math.round(30 * Math.min(scale, 1.45)),
      left: Math.round(42 * scale),
    }),
    [scale]
  );
  const axisFontSize = Math.round(9 * scale * 10) / 10;
  const maxXLabels = measuredWidth < 380 ? 3 : measuredWidth < 480 ? 4 : 6;
  const pointRadius = 4 * Math.min(scale, 1.35);
  const pointRadiusHover = 5.5 * Math.min(scale, 1.35);
  const strokeScale = Math.min(scale, 1.25);

  const values = useMemo(() => points.map((p) => p.value), [points]);
  const variability = useMemo(() => computeVariabilitySummary(values), [values]);
  const trend = useMemo(() => classifyTrend(values), [values]);

  const n = points.length;
  const x0 = MARGIN.left;
  const x1 = VIEW_W - MARGIN.right;
  const y0 = MARGIN.top;
  const y1 = VIEW_H - MARGIN.bottom;

  const geometry = useMemo(() => {
    if (n === 0 || !variability) return null;

    const dataMin = Math.min(...values);
    const dataMax = Math.max(...values);
    const bandLow =
      variability.standardDeviation !== null && variability.mean !== null
        ? variability.mean - variability.standardDeviation
        : null;
    const bandHigh =
      variability.standardDeviation !== null && variability.mean !== null
        ? variability.mean + variability.standardDeviation
        : null;

    let yMin = Math.min(dataMin, bandLow ?? dataMin);
    let yMax = Math.max(dataMax, bandHigh ?? dataMax);
    if (yMin === yMax) {
      yMin -= 1;
      yMax += 1;
    }
    const pad = (yMax - yMin) * 0.15;
    yMin -= pad;
    yMax += pad;
    // Nem contagens (gols, escanteios, cartões) nem porcentagens (posse) podem
    // ser negativas — o eixo nunca desce abaixo de 0, mesmo que o padding
    // matemático sugerisse isso.
    yMin = Math.max(0, yMin);
    if (unit === "percent") {
      yMax = Math.min(100, yMax);
    }

    const xForIndex = (i: number) => (n === 1 ? (x0 + x1) / 2 : x0 + (i / (n - 1)) * (x1 - x0));
    const yForValue = (v: number) => y1 - ((v - yMin) / (yMax - yMin)) * (y1 - y0);

    return { yMin, yMax, bandLow, bandHigh, xForIndex, yForValue };
  }, [n, values, variability, unit, x0, x1, y0, y1]);

  if (n === 0 || !geometry || !variability) {
    return (
      <div className="rounded-lg border border-white/10 bg-black/20 p-4 text-xs text-slate-500">
        Dados insuficientes para gerar o gráfico ({totalMatches === 0 ? "0" : `0/${totalMatches}`}{" "}
        partidas com este dado disponível).
      </div>
    );
  }

  const { yMin, yMax, bandLow, bandHigh, xForIndex, yForValue } = geometry;
  const yTicks = niceTicks(yMin, yMax, 4);
  const labelIdxs = pickLabelIndices(n, maxXLabels);

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${xForIndex(i)} ${yForValue(p.value)}`).join(" ");

  const trendLine =
    trend.classification !== "insuficiente" && trend.slope !== null && trend.intercept !== null
      ? {
          x1: xForIndex(0),
          y1: yForValue(trend.intercept),
          x2: xForIndex(n - 1),
          y2: yForValue(trend.intercept + trend.slope * (n - 1)),
        }
      : null;

  function selectNearest(clientX: number) {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const scaleX = VIEW_W / rect.width;
    const localX = (clientX - rect.left) * scaleX;
    let nearest = 0;
    let nearestDist = Infinity;
    points.forEach((_, i) => {
      const d = Math.abs(xForIndex(i) - localX);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = i;
      }
    });
    setHoverIndex(nearest);
  }

  function handlePointerMove(e: React.PointerEvent<SVGRectElement>) {
    selectNearest(e.clientX);
  }

  // No toque, um simples "tap" dispara pointerdown/pointerup sem
  // necessariamente disparar pointermove antes — por isso tratamos
  // pointerdown da mesma forma, para que consultar um ponto no celular
  // nunca dependa de um gesto de arrastar (nem de hover, que não existe em
  // touch). Ver item 8 do Estágio 7: "no touch, o usuário deve conseguir
  // consultar os valores dos pontos sem depender exclusivamente de hover".
  function handlePointerDown(e: React.PointerEvent<SVGRectElement>) {
    selectNearest(e.clientX);
  }

  function handlePointerLeave(e: React.PointerEvent<SVGRectElement>) {
    // Em touch não existe "sair" do elemento antes de soltar o dedo — se
    // limpássemos aqui, o tooltip nunca ficaria visível em telas de
    // celular. Só limpamos no mouse (hover real).
    if (e.pointerType === "touch") return;
    setHoverIndex(null);
  }

  const hovered = hoverIndex !== null ? points[hoverIndex] : null;
  const tooltipW = Math.round(168 * Math.min(scale, 1.5));
  const tooltipH = Math.round(30 * Math.min(scale, 1.5));
  const tooltipX = Math.min(Math.max(x0, x1 - tooltipW), VIEW_W - tooltipW - 2);
  const tooltipY = Math.max(2, y0 - tooltipH - 2);
  const tooltipFontSize1 = Math.round(9 * Math.min(scale, 1.5) * 10) / 10;
  const tooltipFontSize2 = Math.round(11 * Math.min(scale, 1.5) * 10) / 10;

  return (
    <div ref={wrapperRef} className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-400">{seriesLabel}</span>
        <span className="text-slate-300">{CLASSIFICATION_LABEL[trend.classification]}</span>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
        className="w-full select-none"
        role="img"
        aria-label={`Gráfico de tendência de ${seriesLabel}. ${CLASSIFICATION_LABEL[trend.classification]}.`}
      >
        <defs>
          <clipPath id={`plot-clip-${seriesLabel.replace(/\s+/g, "-")}`}>
            <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} />
          </clipPath>
        </defs>

        {/* Gridlines + rótulos do eixo Y */}
        {yTicks.map((t, i) => (
          <g key={i}>
            <line x1={x0} x2={x1} y1={yForValue(t)} y2={yForValue(t)} stroke={CHART_GRIDLINE} strokeWidth={1} />
            <text
              x={x0 - 6}
              y={yForValue(t)}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize={axisFontSize}
              fill={CHART_TEXT_MUTED}
            >
              {formatUnitValue(t, unit, 0)}
            </text>
          </g>
        ))}

        {/* Faixa de dispersão histórica (média ± 1 desvio padrão) */}
        {bandLow !== null && bandHigh !== null && (
          <rect
            x={x0}
            y={yForValue(Math.min(bandHigh, yMax))}
            width={x1 - x0}
            height={Math.max(0, yForValue(Math.max(bandLow, yMin)) - yForValue(Math.min(bandHigh, yMax)))}
            fill={color}
            fillOpacity={0.12}
            clipPath={`url(#plot-clip-${seriesLabel.replace(/\s+/g, "-")})`}
          />
        )}

        {/* Linha de média */}
        {variability.mean !== null && (
          <line
            x1={x0}
            x2={x1}
            y1={yForValue(variability.mean)}
            y2={yForValue(variability.mean)}
            stroke={CHART_TEXT_MUTED}
            strokeWidth={1}
            strokeDasharray="4 3"
          />
        )}

        {/* Linha de tendência (regressão linear) — nunca extrapolada além do domínio observado */}
        {trendLine && (
          <line
            x1={trendLine.x1}
            y1={trendLine.y1}
            x2={trendLine.x2}
            y2={trendLine.y2}
            stroke={color}
            strokeWidth={2 * strokeScale}
            strokeDasharray="7 5"
            strokeLinecap="round"
            clipPath={`url(#plot-clip-${seriesLabel.replace(/\s+/g, "-")})`}
          />
        )}

        {/* Linha de dados observados */}
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth={2 * strokeScale}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Marcadores — raio maior em telas pequenas, tanto para legibilidade
            quanto para funcionar como alvo de toque mais fácil de acertar. */}
        {points.map((p, i) => (
          <circle
            key={p.fixtureId}
            cx={xForIndex(i)}
            cy={yForValue(p.value)}
            r={hoverIndex === i ? pointRadiusHover : pointRadius}
            fill={color}
            stroke={CHART_SURFACE}
            strokeWidth={2}
          />
        ))}

        {/* Crosshair de hover/toque */}
        {hoverIndex !== null && (
          <line
            x1={xForIndex(hoverIndex)}
            x2={xForIndex(hoverIndex)}
            y1={y0}
            y2={y1}
            stroke={CHART_TEXT_MUTED}
            strokeWidth={1}
            strokeDasharray="2 2"
          />
        )}

        {/* Rótulos do eixo X (datas) — menos rótulos em telas estreitas para
            evitar sobreposição de texto. */}
        {labelIdxs.map((i) => (
          <text
            key={i}
            x={xForIndex(i)}
            y={VIEW_H - MARGIN.bottom + axisFontSize + 7}
            textAnchor="middle"
            fontSize={axisFontSize}
            fill={CHART_TEXT_MUTED}
          >
            {formatDateShort(points[i].date)}
          </text>
        ))}

        {/* Tooltip (ancorado perto do canto superior direito da área do
            gráfico, com posição sempre dentro do viewBox — inclusive em
            telas estreitas). Funciona tanto em hover (mouse) quanto em
            toque (tap), ver handlePointerDown/handlePointerLeave acima. */}
        {hovered && (
          <g transform={`translate(${tooltipX}, ${tooltipY})`}>
            <rect width={tooltipW} height={tooltipH} rx={4} fill="#12161c" stroke="rgba(255,255,255,0.12)" />
            <text x={8} y={tooltipH * 0.4} fontSize={tooltipFontSize1} fill="#c3c2b7">
              {formatDateFull(hovered.date)}
              {hovered.opponentName ? ` · vs ${hovered.opponentName}` : ""}
            </text>
            <text x={8} y={tooltipH * 0.8} fontSize={tooltipFontSize2} fontWeight={600} fill="#ffffff">
              {formatUnitValue(hovered.value, unit)}
            </text>
          </g>
        )}

        {/* Área invisível de captura do ponteiro — cobre toda a área do
            gráfico, respondendo tanto a mouse (hover) quanto a toque
            (tap/drag), via Pointer Events (unifica os dois). */}
        <rect
          x={x0}
          y={y0}
          width={x1 - x0}
          height={y1 - y0}
          fill="transparent"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        />
      </svg>
      <p className="text-[10px] leading-snug text-slate-600">
        Pontos = partidas com dado disponível ({n}/{totalMatches}), ordem cronológica (mais antiga → mais
        recente). Linha tracejada colorida = tendência linear observada na amostra — não é previsão. Faixa
        sombreada = dispersão histórica (média ± 1 desvio padrão). Linha pontilhada cinza = média. Toque ou
        passe o mouse sobre um ponto para ver o valor exato.
      </p>
    </div>
  );
}
