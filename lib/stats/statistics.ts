/**
 * Módulo estatístico puro (sem dependência de rede, sem "server-only") usado
 * pela camada de Tendência + Variabilidade. Roda tanto no servidor (se
 * necessário) quanto no cliente, sempre sobre dados já normalizados que já
 * estão em memória — nunca dispara nenhuma chamada nova à Sportmonks.
 *
 * Princípio de todo este arquivo: toda fórmula é documentada explicitamente
 * no comentário da função que a implementa. Nenhuma classificação estatística
 * (ex: "tendência crescente") é produzida sem uma regra matemática nomeada e
 * justificada — ver `classifyTrend`.
 */

// ---------------------------------------------------------------------------
// Estatística descritiva básica
// ---------------------------------------------------------------------------

/** Média aritmética: soma dos valores dividida pela quantidade de valores. */
export function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return sum / values.length;
}

/**
 * Percentil P (0 ≤ p ≤ 1) por INTERPOLAÇÃO LINEAR entre postos ordenados —
 * o método "linear" do numpy.percentile / PERCENTILE.INC do Excel, a
 * convenção mais comum e documentada entre os vários métodos de percentil
 * existentes (não é uma escolha arbitrária, é a convenção-padrão).
 *
 *   posto = p × (n - 1)
 *   se posto cai exatamente num índice inteiro → retorna esse valor
 *   senão → interpola linearmente entre os dois valores ordenados vizinhos
 *
 * P50 (p=0,5) é, por construção, sempre igual à mediana — `median()` abaixo
 * é só um atalho que chama `percentile(values, 0.5)`, garantindo que as duas
 * nunca possam divergir (mesma fonte de cálculo, nunca duplicada).
 */
export function percentile(values: number[], p: number): number | null {
  if (values.length === 0) return null;
  if (p < 0 || p > 1) throw new Error("percentile: p deve estar entre 0 e 1");
  const sorted = [...values].sort((a, b) => a - b);
  const rank = p * (sorted.length - 1);
  const lowerIndex = Math.floor(rank);
  const upperIndex = Math.ceil(rank);
  if (lowerIndex === upperIndex) return sorted[lowerIndex];
  const weight = rank - lowerIndex;
  return sorted[lowerIndex] + weight * (sorted[upperIndex] - sorted[lowerIndex]);
}

/**
 * Mediana (= P50): valor central da lista ordenada (ou média dos dois
 * centrais, quando a quantidade de valores é par) — implementada como
 * `percentile(values, 0.5)` para nunca divergir do P50 exibido no painel.
 */
export function median(values: number[]): number | null {
  return percentile(values, 0.5);
}

/**
 * Variância AMOSTRAL (divisor n-1, correção de Bessel), não populacional.
 * Escolha deliberada: os jogos disponíveis são tratados como uma AMOSTRA do
 * desempenho real da equipe (que tem infinitos jogos possíveis, passados e
 * futuros), não como a população inteira — por isso o divisor correto é
 * (n-1), o estimador não-viesado padrão da variância populacional a partir
 * de uma amostra. Requer pelo menos 2 valores.
 */
export function variance(values: number[]): number | null {
  if (values.length < 2) return null;
  const m = mean(values)!;
  const sumSquaredDiffs = values.reduce((acc, v) => acc + (v - m) ** 2, 0);
  return sumSquaredDiffs / (values.length - 1);
}

/** Desvio padrão amostral = raiz quadrada da variância amostral. */
export function standardDeviation(values: number[]): number | null {
  const v = variance(values);
  return v === null ? null : Math.sqrt(v);
}

/**
 * Coeficiente de variação = (desvio padrão / média) × 100, expresso em %.
 * Mede dispersão relativa (independente da unidade), o que permite comparar
 * a variabilidade de estatísticas com médias muito diferentes (ex: gols vs
 * posse de bola). Só é calculado quando:
 *   - há pelo menos 2 valores (para existir desvio padrão), e
 *   - a média é diferente de zero (divisão por zero é matematicamente
 *     indefinida — quando a média é 0, o CV simplesmente não é reportado).
 * Isso é o que a especificação chama de "quando estatisticamente apropriado".
 */
export function coefficientOfVariation(values: number[]): number | null {
  const m = mean(values);
  const sd = standardDeviation(values);
  if (m === null || sd === null || m === 0) return null;
  return (sd / m) * 100;
}

export interface VariabilitySummary {
  count: number;
  mean: number | null;
  median: number | null;
  min: number | null;
  max: number | null;
  /** amplitude = máximo - mínimo */
  amplitude: number | null;
  standardDeviation: number | null;
  coefficientOfVariation: number | null;
  /** 25º percentil — ver `percentile()` para o método (interpolação linear) */
  p25: number | null;
  /** 50º percentil — sempre idêntico a `median` (mesma função por baixo) */
  p50: number | null;
  /** 75º percentil — ver `percentile()` para o método (interpolação linear) */
  p75: number | null;
}

/**
 * Calcula o resumo de variabilidade de uma lista de valores JÁ FILTRADOS
 * (sem null). O chamador é responsável por reportar, separadamente,
 * "dados disponíveis: X/Y" comparando `values.length` ao tamanho total da
 * amostra selecionada (5/10/15) — este módulo não conhece esse total.
 */
export function computeVariabilitySummary(values: number[]): VariabilitySummary | null {
  if (values.length === 0) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  return {
    count: values.length,
    mean: mean(values),
    median: median(values),
    min,
    max,
    amplitude: max - min,
    standardDeviation: standardDeviation(values),
    coefficientOfVariation: coefficientOfVariation(values),
    p25: percentile(values, 0.25),
    p50: percentile(values, 0.5),
    p75: percentile(values, 0.75),
  };
}

// ---------------------------------------------------------------------------
// Regressão linear (mínimos quadrados) + classificação de tendência
// ---------------------------------------------------------------------------

export interface LinearRegressionResult {
  slope: number;
  intercept: number;
  n: number;
}

/**
 * Regressão linear simples pelo método dos MÍNIMOS QUADRADOS ORDINÁRIOS
 * (OLS), com x = índice sequencial (0, 1, 2, ..., n-1) das partidas com dado
 * disponível, na ordem cronológica (mais antiga → mais recente), e
 * y = valor da estatística naquela partida.
 *
 * IMPORTANTE — por que x é o índice sequencial e não a data real: partidas
 * de uma equipe não ocorrem em intervalos regulares (podem passar 3 dias ou
 * 3 semanas entre duas partidas). Usar a data como escala faria o gráfico
 * "esticar" ou "comprimir" trechos sem nenhum significado estatístico
 * adicional para o que este módulo mede (a sequência de desempenho jogo a
 * jogo). Por isso x é sempre a posição na sequência de jogos com dado
 * disponível, nunca uma escala de calendário — e as datas reais continuam
 * sendo exibidas nos rótulos do gráfico e no tooltip, só não são usadas como
 * escala do eixo X.
 *
 * Fórmulas padrão de OLS:
 *   slope     = Σ((x - x̄)(y - ȳ)) / Σ((x - x̄)²)
 *   intercept = ȳ - slope × x̄
 */
export function linearRegression(values: number[]): LinearRegressionResult | null {
  const n = values.length;
  if (n < 2) return null;

  const xs = values.map((_, i) => i);
  const xMean = mean(xs)!;
  const yMean = mean(values)!;

  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < n; i++) {
    numerator += (xs[i] - xMean) * (values[i] - yMean);
    denominator += (xs[i] - xMean) ** 2;
  }

  if (denominator === 0) return null; // não deveria ocorrer com n >= 2 e x sequencial

  const slope = numerator / denominator;
  const intercept = yMean - slope * xMean;
  return { slope, intercept, n };
}

/**
 * Tabela de valores críticos de t (distribuição t de Student, teste
 * BICAUDAL, α = 0,05 — o nível de significância convencional de 95% de
 * confiança). Indexada por graus de liberdade (df = n - 2, para regressão
 * linear simples). Para df > 30 a distribuição t já está muito próxima da
 * normal, então usamos a aproximação padrão z = 1,96.
 *
 * Fonte: tabela t de Student padrão (qualquer livro-texto de estatística).
 * Como o app só permite amostras de até 15 jogos, df nunca passa de 13 aqui,
 * mas a tabela vai até 30 por completude/robustez do módulo.
 */
const T_TABLE_ALPHA_005: Record<number, number> = {
  1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571,
  6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 10: 2.228,
  11: 2.201, 12: 2.179, 13: 2.160, 14: 2.145, 15: 2.131,
  16: 2.120, 17: 2.110, 18: 2.101, 19: 2.093, 20: 2.086,
  21: 2.080, 22: 2.074, 23: 2.069, 24: 2.064, 25: 2.060,
  26: 2.056, 27: 2.052, 28: 2.048, 29: 2.045, 30: 2.042,
};

function criticalTValue(degreesOfFreedom: number): number {
  if (degreesOfFreedom >= 1 && degreesOfFreedom <= 30) {
    return T_TABLE_ALPHA_005[degreesOfFreedom];
  }
  return 1.96; // aproximação normal para df > 30
}

/**
 * Menor quantidade de valores válidos exigida antes de sequer TENTAR
 * classificar uma tendência. Justificativa (não-arbitrária): 5 é o menor
 * tamanho de amostra que o próprio sistema permite o usuário selecionar
 * (seletor "Últimos 5/10/15"). Não faz sentido o sistema recusar a opção
 * "últimos 5 jogos" só para depois, internamente, dizer que 5 pontos não
 * bastam — mas também não tentamos calcular tendência com AINDA MENOS dados
 * do que isso (ex: quando a estatística está disponível em só 2 ou 3 das
 * partidas da amostra), pois abaixo de 5 pontos o teste de significância do
 * slope (abaixo) fica estatisticamente frágil demais (df ≤ 2, valor crítico
 * de t ≥ 4,3) para produzir uma classificação confiável.
 */
export const TREND_MIN_VALID_POINTS = 5;

export type TrendClassification = "crescente" | "decrescente" | "estável" | "insuficiente";

export interface TrendResult {
  classification: TrendClassification;
  n: number;
  slope: number | null;
  intercept: number | null;
  /** erro padrão do slope (standard error) */
  standardError: number | null;
  tStatistic: number | null;
  degreesOfFreedom: number | null;
  criticalTValue: number | null;
}

/**
 * Classifica a tendência de uma série de valores (já filtrada, sem null, em
 * ordem cronológica) como "crescente", "decrescente" ou "estável".
 *
 * REGRA (matematicamente definida, não arbitrária): ajustamos uma regressão
 * linear OLS (ver `linearRegression`) e testamos se o coeficiente angular
 * (slope) é ESTATISTICAMENTE DIFERENTE DE ZERO, usando o teste t clássico
 * para o coeficiente de uma regressão linear simples, com 95% de confiança
 * (α = 0,05, bicaudal):
 *
 *   1. Erro padrão do slope:
 *        SE(slope) = √( [Σ(resíduo²) / (n - 2)] / Σ((x - x̄)²) )
 *      onde resíduo = y_observado - y_previsto_pela_reta, e (n-2) são os
 *      graus de liberdade da regressão simples (2 parâmetros estimados:
 *      slope e intercept).
 *   2. Estatística de teste: t = slope / SE(slope)
 *   3. Valor crítico: t crítico da tabela t de Student para df = n-2,
 *      α = 0,05 bicaudal (ver T_TABLE_ALPHA_005 acima).
 *   4. Se |t| ≥ t crítico → o slope é estatisticamente significativo ao
 *      nível de 95% de confiança → classificamos como "crescente" (slope > 0)
 *      ou "decrescente" (slope < 0).
 *      Caso contrário → NÃO há evidência estatística suficiente de que o
 *      slope seja diferente de zero → classificamos como "estável".
 *
 * Isso evita rotular como "tendência" uma oscilação que é perfeitamente
 * explicável por ruído amostral comum em estatísticas de partida a partida.
 *
 * Esta classificação descreve exclusivamente o que JÁ ACONTECEU na amostra
 * observada — nunca é extrapolada para fora do intervalo de dados e nunca
 * deve ser apresentada como previsão (ver `TrendChart`, que só desenha a
 * reta de regressão dentro do domínio observado).
 */
export function classifyTrend(values: number[]): TrendResult {
  const n = values.length;

  if (n < TREND_MIN_VALID_POINTS) {
    return {
      classification: "insuficiente",
      n,
      slope: null,
      intercept: null,
      standardError: null,
      tStatistic: null,
      degreesOfFreedom: null,
      criticalTValue: null,
    };
  }

  const regression = linearRegression(values);
  if (regression === null) {
    return {
      classification: "insuficiente",
      n,
      slope: null,
      intercept: null,
      standardError: null,
      tStatistic: null,
      degreesOfFreedom: null,
      criticalTValue: null,
    };
  }

  const { slope, intercept } = regression;
  const degreesOfFreedom = n - 2;

  if (slope === 0) {
    return {
      classification: "estável",
      n,
      slope,
      intercept,
      standardError: 0,
      tStatistic: 0,
      degreesOfFreedom,
      criticalTValue: criticalTValue(degreesOfFreedom),
    };
  }

  const sse = values.reduce((acc, y, x) => acc + (y - (intercept + slope * x)) ** 2, 0);
  const xs = values.map((_, i) => i);
  const xMean = mean(xs)!;
  const sxx = xs.reduce((acc, x) => acc + (x - xMean) ** 2, 0);

  const standardError = Math.sqrt(sse / degreesOfFreedom / sxx);
  const critical = criticalTValue(degreesOfFreedom);

  // Ajuste perfeito (todos os pontos exatamente sobre a reta): SE = 0.
  // O slope não-nulo é, por definição, significativo nesse caso.
  if (standardError === 0) {
    return {
      classification: slope > 0 ? "crescente" : "decrescente",
      n,
      slope,
      intercept,
      standardError,
      tStatistic: slope > 0 ? Infinity : -Infinity,
      degreesOfFreedom,
      criticalTValue: critical,
    };
  }

  const tStatistic = slope / standardError;
  const significant = Math.abs(tStatistic) >= critical;

  return {
    classification: significant ? (slope > 0 ? "crescente" : "decrescente") : "estável",
    n,
    slope,
    intercept,
    standardError,
    tStatistic,
    degreesOfFreedom,
    criticalTValue: critical,
  };
}
