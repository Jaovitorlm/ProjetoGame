// Relógio do servidor no aparelho: o som de cada jogada toca na hora do servidor, e não na hora em que a animação
// deste aparelho chega lá, para dois celulares na mesma sala soarem juntos.

export interface AmostraDoRelogio {
  /** Date.now() local ao pedir a hora. */
  enviado: number;
  /** Hora que o servidor respondeu. */
  servidor: number;
  /** Date.now() local ao receber a resposta. */
  recebido: number;
}

/**
 * Quanto o relógio do servidor está à frente do deste aparelho, em ms. Vale a amostra de resposta mais rápida: nela o
 * meio da viagem é a estimativa mais justa de quando o servidor leu a hora.
 */
export function desvioDasAmostras(amostras: readonly AmostraDoRelogio[]): number | null {
  let melhor: AmostraDoRelogio | null = null;
  for (const a of amostras) if (!melhor || a.recebido - a.enviado < melhor.recebido - melhor.enviado) melhor = a;
  return melhor ? melhor.servidor - (melhor.enviado + melhor.recebido) / 2 : null;
}

let desvio = 0;

export function definirDesvioDoRelogio(ms: number): void {
  desvio = ms;
}

export function agoraNoServidor(): number {
  return Date.now() + desvio;
}

/** Segundos daqui até a hora do servidor `hora` (negativo se já passou). */
export function segundosAte(hora: number): number {
  return (hora - agoraNoServidor()) / 1000;
}
