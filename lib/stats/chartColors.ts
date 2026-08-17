/**
 * Paleta categórica fixa usada em TODOS os gráficos de tendência/variabilidade
 * desta página: mandante sempre no slot 1 (azul), visitante sempre no slot 2
 * (laranja) — ordem fixa, nunca ciclada, conforme a metodologia de dataviz
 * (cada série sempre na mesma cor em todo o app).
 *
 * Validado com `scripts/validate_palette.js "#3987e5,#d95926" --mode dark
 * --surface "#0b0f14"` (a cor de fundo real do app, ver app/globals.css):
 * todos os 5 checks passam (contraste, banda de luminosidade, piso de
 * croma, separação CVD adjacente ΔE 26.8, piso de visão normal ΔE 31.8).
 */
export const SERIES_COLOR = {
  home: "#3987e5",
  away: "#d95926",
} as const;

export const CHART_SURFACE = "#0b0f14";
export const CHART_TEXT_MUTED = "#898781";
export const CHART_TEXT_SECONDARY = "#c3c2b7";
export const CHART_GRIDLINE = "#2c2c2a";
