import type { HistoricalMatch } from "./historicalMatch";

/**
 * Regra de ouro desta camada: NUNCA tratar `null` como `0`.
 * Uma média só é calculada sobre as partidas em que aquele dado específico
 * está disponível, e sempre reportamos "quantas partidas tinham dado" junto
 * com o número, para que a UI deixe isso explícito (ex: "7/10 partidas").
 */

export interface StatAverage {
  key: string;
  label: string;
  unit: "count" | "percent";
  /** quantas das partidas da amostra tinham este dado disponível (para "for") */
  availableFor: number;
  /** idem, para o dado "against" */
  availableAgainst: number;
  /** idem, para "total" (for+against, só quando os dois lados existem na mesma partida) */
  availableTotal: number;
  sampleSize: number;
  avgFor: number | null;
  avgAgainst: number | null;
  avgTotal: number | null;
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return Math.round((sum / values.length) * 100) / 100;
}

function collectNonNull(matches: HistoricalMatch[], key: keyof HistoricalMatch): number[] {
  return matches
    .map((m) => m[key])
    .filter((v): v is number => typeof v === "number");
}

interface StatAverageConfig {
  key: string;
  label: string;
  unit: "count" | "percent";
  forKey: keyof HistoricalMatch;
  againstKey: keyof HistoricalMatch;
  totalKey?: keyof HistoricalMatch;
  /** false só para estatísticas onde "total" não tem significado (ex: posse). Default: true. */
  showTotal?: boolean;
}

const AVERAGE_CONFIGS: StatAverageConfig[] = [
  { key: "goals", label: "Gols", unit: "count", forKey: "goalsFor", againstKey: "goalsAgainst" },
  {
    key: "corners",
    label: "Escanteios",
    unit: "count",
    forKey: "cornersFor",
    againstKey: "cornersAgainst",
    totalKey: "cornersTotal",
  },
  {
    key: "yellow_cards",
    label: "Cartões amarelos",
    unit: "count",
    forKey: "yellowCardsFor",
    againstKey: "yellowCardsAgainst",
    totalKey: "yellowCardsTotal",
  },
  {
    key: "red_cards",
    label: "Cartões vermelhos",
    unit: "count",
    forKey: "redCardsFor",
    againstKey: "redCardsAgainst",
    totalKey: "redCardsTotal",
  },
  {
    key: "fouls",
    label: "Faltas",
    unit: "count",
    forKey: "foulsFor",
    againstKey: "foulsAgainst",
    totalKey: "foulsTotal",
  },
  { key: "shots", label: "Finalizações", unit: "count", forKey: "shotsFor", againstKey: "shotsAgainst" },
  {
    key: "shots_on_target",
    label: "Finalizações no alvo",
    unit: "count",
    forKey: "shotsOnTargetFor",
    againstKey: "shotsOnTargetAgainst",
  },
  {
    key: "possession",
    label: "Posse de bola",
    unit: "percent",
    forKey: "possessionFor",
    againstKey: "possessionAgainst",
    // Posse não tem um "total" com significado (somar % a favor + % contra
    // não é uma métrica útil, ainda que costume rondar 100%) — só for/against.
    showTotal: false,
  },
  { key: "xg", label: "xG (gols esperados)", unit: "count", forKey: "xgFor", againstKey: "xgAgainst" },
];

export function computeAverages(matches: HistoricalMatch[]): StatAverage[] {
  return AVERAGE_CONFIGS.map((cfg) => {
    const forValues = collectNonNull(matches, cfg.forKey);
    const againstValues = collectNonNull(matches, cfg.againstKey);
    const showTotal = cfg.showTotal ?? true;

    // "totalValues" é sempre a lista de somas (for+against) POR PARTIDA, só
    // para partidas em que os dois lados existem — seja usando um totalKey
    // já pré-calculado (corners/cards/fouls) ou somando na hora (goals/xG/shots).
    let totalValues: number[] = [];
    if (showTotal) {
      if (cfg.totalKey) {
        totalValues = collectNonNull(matches, cfg.totalKey);
      } else {
        totalValues = matches
          .map((m) => {
            const a = m[cfg.forKey];
            const b = m[cfg.againstKey];
            return typeof a === "number" && typeof b === "number" ? a + b : null;
          })
          .filter((v): v is number => v !== null);
      }
    }

    return {
      key: cfg.key,
      label: cfg.label,
      unit: cfg.unit,
      availableFor: forValues.length,
      availableAgainst: againstValues.length,
      availableTotal: totalValues.length,
      sampleSize: matches.length,
      avgFor: average(forValues),
      avgAgainst: average(againstValues),
      avgTotal: showTotal ? average(totalValues) : null,
    };
  });
}

export interface FrequencyRow {
  key: string;
  label: string;
  threshold: number;
  occurrences: number;
  validGames: number;
  percentage: number | null;
}

interface FrequencyConfig {
  key: string;
  metricLabel: string;
  totalGetter: (m: HistoricalMatch) => number | null;
  thresholds: number[];
}

const FREQUENCY_CONFIGS: FrequencyConfig[] = [
  {
    key: "goals_total",
    metricLabel: "gols",
    totalGetter: (m) =>
      m.goalsFor !== null && m.goalsAgainst !== null ? m.goalsFor + m.goalsAgainst : null,
    thresholds: [0.5, 1.5, 2.5, 3.5],
  },
  {
    key: "corners_total",
    metricLabel: "escanteios",
    totalGetter: (m) => m.cornersTotal,
    thresholds: [7.5, 8.5, 9.5, 10.5],
  },
  {
    key: "yellow_cards_total",
    metricLabel: "cartões amarelos",
    totalGetter: (m) => m.yellowCardsTotal,
    thresholds: [2.5, 3.5, 4.5, 5.5],
  },
];

/**
 * Frequências históricas observadas na amostra (NÃO é probabilidade, previsão
 * ou recomendação de aposta — é só "em quantos desses jogos o total passou de X").
 */
export function computeFrequencies(matches: HistoricalMatch[]): FrequencyRow[] {
  const rows: FrequencyRow[] = [];

  for (const cfg of FREQUENCY_CONFIGS) {
    const totals = matches.map(cfg.totalGetter).filter((v): v is number => v !== null);
    const validGames = totals.length;

    for (const threshold of cfg.thresholds) {
      const occurrences = totals.filter((t) => t > threshold).length;
      rows.push({
        key: `${cfg.key}_over_${threshold}`,
        label: `Over ${threshold} ${cfg.metricLabel}`,
        threshold,
        occurrences,
        validGames,
        percentage: validGames > 0 ? Math.round((occurrences / validGames) * 1000) / 10 : null,
      });
    }
  }

  return rows;
}
