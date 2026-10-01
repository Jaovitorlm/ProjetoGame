// Sequência da roleta das estações, sem WebGL. O servidor já sorteou o resultado: aqui só se calcula
// o giro que termina com o setor certo sob o ponteiro.
import { LISTA_ESTACOES, type Estacao } from '@bi/shared';

const QUANTIDADE = LISTA_ESTACOES.length;
export const ARCO_DO_SETOR = (Math.PI * 2) / QUANTIDADE;

export interface PlanoDaRoleta {
  anguloInicial: number;
  anguloFinal: number;
}

/**
 * Ângulo (anti-horário) da roda para o setor `estacao` ficar sob o ponteiro. `folga` (de -0.4 a 0.4 do setor)
 * muda onde o ponteiro para dentro do setor, só para não parar sempre no meio. `voltas` são giros completos extras.
 */
export function planoDaRoleta(anterior: Estacao, resultado: Estacao, voltas: number, folga: number): PlanoDaRoleta {
  const de = LISTA_ESTACOES.indexOf(anterior);
  const para = LISTA_ESTACOES.indexOf(resultado);
  const avanco = (para - de + QUANTIDADE) % QUANTIDADE;
  const anguloInicial = de * ARCO_DO_SETOR;
  return { anguloInicial, anguloFinal: anguloInicial + (avanco + folga) * ARCO_DO_SETOR + voltas * Math.PI * 2 };
}

/** Estação que está sob o ponteiro quando a roda está em `angulo`. */
export function estacaoSobOPonteiro(angulo: number): Estacao {
  const indice = Math.round(angulo / ARCO_DO_SETOR);
  return LISTA_ESTACOES[((indice % QUANTIDADE) + QUANTIDADE) % QUANTIDADE];
}

/** Gira rápido e desacelera até parar: t de 0 a 1 vira progresso de 0 a 1. */
export function progressoDaRoleta(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return 1 - (1 - u) ** 4;
}

/** Quantas divisas entre setores o ponteiro cruzou entre dois ângulos (para o "tique-tique"). */
export function divisasCruzadas(de: number, ate: number): number {
  return Math.floor((ate + ARCO_DO_SETOR / 2) / ARCO_DO_SETOR) - Math.floor((de + ARCO_DO_SETOR / 2) / ARCO_DO_SETOR);
}
