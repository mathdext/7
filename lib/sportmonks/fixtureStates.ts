/**
 * Estados (state_id) de fixture na Sportmonks API 3.0.
 *
 * Fonte: https://docs.sportmonks.com/v3/definitions/states
 *
 * Usamos isto para decidir o que entra no "histórico" de uma equipe.
 * Só os estados abaixo (FINISHED_STATE_IDS) representam uma partida com
 * resultado definitivo e finalizado. Tudo mais — não iniciada, ao vivo,
 * adiada, cancelada, suspensa, abandonada, interrompida — é excluído.
 */

export const FINISHED_STATE_IDS: ReadonlySet<number> = new Set([
  5, // FT — Full-Time
  7, // AET — Finished After Extra Time
  8, // FT_PEN — Full-Time After Penalties
  14, // WO — Walk Over (vitória administrativa, resultado definitivo)
  17, // AWARDED — Resultado definido por decisão administrativa
]);

export function isFinishedState(stateId: number | null | undefined): boolean {
  if (stateId === null || stateId === undefined) return false;
  return FINISHED_STATE_IDS.has(stateId);
}
