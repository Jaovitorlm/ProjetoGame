// Giro da carta de uma casa: converte o arrasto do dedo em ângulo e decide em qual face ela termina.
// O ângulo é sempre acumulado (múltiplos de 180 graus em repouso), assim a carta gira para o lado em que o dedo foi.

const MEIA_VOLTA = 180;
/** Quanto do giro a velocidade do dedo ainda "empurra" depois de soltar, em milissegundos. */
const PROJECAO_MS = 140;

/** Arrastar a largura inteira da carta dá meia volta; passar disso não gira mais. */
export function grausDoArrasto(deslocamentoPx: number, larguraPx: number): number {
  if (larguraPx <= 0) return 0;
  const graus = (deslocamentoPx / larguraPx) * MEIA_VOLTA;
  return Math.max(-MEIA_VOLTA, Math.min(MEIA_VOLTA, graus));
}

/**
 * Ângulo de repouso depois de soltar: o múltiplo de 180 mais próximo do ponto onde a carta pararia
 * (posição atual mais a inércia do dedo). Uma jogada nunca passa de meia volta.
 */
export function anguloAoSoltar(base: number, graus: number, velocidadePxPorMs: number, larguraPx: number): number {
  const inercia = larguraPx > 0 ? ((velocidadePxPorMs * PROJECAO_MS) / larguraPx) * MEIA_VOLTA : 0;
  const passos = Math.max(-1, Math.min(1, Math.round((graus + inercia) / MEIA_VOLTA)));
  return base + passos * MEIA_VOLTA;
}

/** Em repouso, ângulos que são meia volta (mais um número inteiro de voltas) mostram o verso. */
export function mostraOVerso(angulo: number): boolean {
  return Math.abs(Math.round(angulo / MEIA_VOLTA)) % 2 === 1;
}
