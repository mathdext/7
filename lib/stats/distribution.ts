/**
 * Distribuição por faixas (histograma) — Estágio 5, itens 3 e 5 do pedido.
 *
 * DECISÃO DE ARQUITETURA: os itens 3 ("DISTRIBUIÇÃO") e 5 ("FREQUÊNCIA POR
 * FAIXAS") descrevem, na prática, a MESMA visualização — um histograma de
 * faixas com contagem e percentual dentro da amostra. Em vez de implementar
 * dois mecanismos parecidos, este módulo tem uma única função,
 * `computeDistribution`, reaproveitada nos dois lugares da UI.
 *
 * IMPORTANTE: os percentuais aqui são SEMPRE "frequência observada nesta
 * amostra histórica" — nunca "probabilidade". Nenhum componente que consome
 * este módulo pode rotular esse número como probabilidade, chance ou
 * previsão.
 */

export interface DistributionBucket {
  /** rótulo pronto para exibir, ex: "0", "2–3", "6+" */
  label: string;
  /** limite inferior (inclusive) */
  min: number;
  /** limite superior (inclusive); null = faixa aberta ("N+") */
  max: number | null;
  count: number;
  percentage: number | null;
}

export interface DistributionResult {
  buckets: DistributionBucket[];
  /** quantas partidas da amostra tinham este dado disponível */
  available: number;
  /** tamanho total da amostra selecionada (5/10/15), para "X/Y" */
  total: number;
}

/**
 * Quantidade de faixas INDIVIDUAIS (um valor inteiro por faixa) mostradas
 * a partir do mínimo observado, antes de agrupar o restante numa única
 * faixa final aberta ("N+").
 */
const MAX_INDIVIDUAL_BUCKETS = 4;

/**
 * Constrói as faixas de frequência para uma estatística de contagem inteira
 * (gols, escanteios, cartões). Regra DETERMINÍSTICA e igual para qualquer
 * estatística do catálogo (nunca um limiar escolhido "no olho" por
 * estatística):
 *
 *   1. Toma os valores válidos da amostra (nunca substitui null por 0).
 *   2. min = menor valor observado, max = maior valor observado.
 *   3. Se (max - min) < MAX_INDIVIDUAL_BUCKETS → a amplitude já é pequena;
 *      cada valor inteiro entre min e max vira sua própria faixa (não há
 *      razão estatística para agrupar uma amplitude pequena).
 *   4. Caso contrário → os primeiros MAX_INDIVIDUAL_BUCKETS valores a partir
 *      do mínimo observado (min, min+1, ..., min+MAX_INDIVIDUAL_BUCKETS-1)
 *      recebem faixas individuais, e tudo a partir daí cai numa única faixa
 *      final aberta, rotulada "min+MAX_INDIVIDUAL_BUCKETS+" (ex.: "4+").
 *      Isso mantém o histograma legível (no máximo
 *      MAX_INDIVIDUAL_BUCKETS + 1 faixas) mesmo em amostras com amplitude
 *      grande, com a MESMA regra para todas as estatísticas do catálogo.
 *
 * Cada faixa reporta contagem e percentual — sempre "frequência observada
 * na amostra", nunca probabilidade.
 */
export function computeDistribution(values: number[], totalSampleSize: number): DistributionResult | null {
  if (values.length === 0) return null;

  const min = Math.min(...values);
  const max = Math.max(...values);

  const ranges: { min: number; max: number | null }[] = [];
  if (max - min < MAX_INDIVIDUAL_BUCKETS) {
    for (let v = min; v <= max; v++) ranges.push({ min: v, max: v });
  } else {
    for (let i = 0; i < MAX_INDIVIDUAL_BUCKETS; i++) {
      ranges.push({ min: min + i, max: min + i });
    }
    ranges.push({ min: min + MAX_INDIVIDUAL_BUCKETS, max: null });
  }

  const available = values.length;
  const buckets: DistributionBucket[] = ranges.map((r) => {
    const count = values.filter((v) => v >= r.min && (r.max === null || v <= r.max)).length;
    const label = r.max === null ? `${r.min}+` : r.min === r.max ? `${r.min}` : `${r.min}–${r.max}`;
    return {
      label,
      min: r.min,
      max: r.max,
      count,
      percentage: available > 0 ? Math.round((count / available) * 1000) / 10 : null,
    };
  });

  return { buckets, available, total: totalSampleSize };
}
