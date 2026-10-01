// Gesto de arrastar na mesa: o que o movimento do dedo faz. Sem WebGL.
import { limitarInclinacao } from './camera';

const GIRO_POR_PIXEL = 0.008;
const INCLINACAO_POR_PIXEL = 0.004;
/** Quanto um eixo precisa dominar o outro para o outro ser ignorado (o dedo nunca anda perfeitamente reto). */
const DOMINANCIA = 2;

export interface DeltaDoArraste {
  /** Variação do giro da mesa, em radianos. */
  giro: number;
  /** Variação da inclinação da câmera, em radianos. */
  inclinacao: number;
}

/**
 * Arrastar para o lado gira a mesa e arrastar para baixo ou para cima inclina a câmera, sempre de forma proporcional ao
 * movimento. Um arraste quase reto num eixo só mexe nesse eixo, para o tremor do dedo não girar a mesa.
 */
export function deltaDoArraste(dx: number, dy: number): DeltaDoArraste {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  const giro = ay > ax * DOMINANCIA ? 0 : -dx * GIRO_POR_PIXEL;
  const inclinacao = ax > ay * DOMINANCIA ? 0 : dy * INCLINACAO_POR_PIXEL;
  return { giro, inclinacao };
}

/** Soma o delta e mantém a inclinação nos limites. */
export function somarInclinacao(atual: number, delta: number): number {
  return limitarInclinacao(atual + delta);
}
