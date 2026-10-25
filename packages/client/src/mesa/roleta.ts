// Sequência da roleta das estações, sem WebGL. O servidor já sorteou o resultado: aqui só se calcula
// o giro que termina com o setor certo sob o ponteiro.
import { TEMPOS_DA_MESA, type Estacao } from '@bi/shared';

/**
 * Estações em cada setor da roda, a partir do ponteiro e no sentido horário. É a ordem da arte da roleta
 * (normal, seco, chuvas, aulas, camaru), que difere da ordem de LISTA_ESTACOES; só o cartaz da roleta e este cálculo dependem dela.
 */
export const ORDEM_DOS_SETORES: readonly Estacao[] = ['normal', 'seco', 'chuvas', 'aulas', 'camaru'];

const QUANTIDADE = ORDEM_DOS_SETORES.length;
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
  const de = ORDEM_DOS_SETORES.indexOf(anterior);
  const para = ORDEM_DOS_SETORES.indexOf(resultado);
  const avanco = (para - de + QUANTIDADE) % QUANTIDADE;
  const anguloInicial = de * ARCO_DO_SETOR;
  return { anguloInicial, anguloFinal: anguloInicial + (avanco + folga) * ARCO_DO_SETOR + voltas * Math.PI * 2 };
}

/** Estação que está sob o ponteiro quando a roda está em `angulo`. */
export function estacaoSobOPonteiro(angulo: number): Estacao {
  const indice = Math.round(angulo / ARCO_DO_SETOR);
  return ORDEM_DOS_SETORES[((indice % QUANTIDADE) + QUANTIDADE) % QUANTIDADE];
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

/** Giros completos antes de parar. */
const VOLTAS = 3;

/**
 * O giro desta jogada. A folga sai do par de estações, não de um sorteio: todo aparelho gira igual e o tique-tique
 * de cada divisa cai no mesmo instante em todos.
 */
export function giroDaRoleta(anterior: Estacao, resultado: Estacao): PlanoDaRoleta {
  const chave = ORDEM_DOS_SETORES.indexOf(anterior) * QUANTIDADE + ORDEM_DOS_SETORES.indexOf(resultado);
  const folga = ((chave * 7) % 11) / 10 * 0.7 - 0.35;
  return planoDaRoleta(anterior, resultado, VOLTAS, folga);
}

/** Segundos, desde o começo do giro, em que o ponteiro cruza cada divisa (um tique cada). */
export function tiquesDaRoleta(plano: PlanoDaRoleta, segundos: number = TEMPOS_DA_MESA.roleta.girando): number[] {
  const QUADROS = 480;
  const tiques: number[] = [];
  let anterior = plano.anguloInicial;
  for (let q = 1; q <= QUADROS; q++) {
    const t = q / QUADROS;
    const angulo = plano.anguloInicial + (plano.anguloFinal - plano.anguloInicial) * progressoDaRoleta(t);
    if (divisasCruzadas(anterior, angulo) > 0) tiques.push(t * segundos);
    anterior = angulo;
  }
  return tiques;
}
