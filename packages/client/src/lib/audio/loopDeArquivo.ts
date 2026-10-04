// Loop de uma música gravada (arquivo): a faixa toca inteira e a próxima cópia entra um pouco antes do fim, com fade
// cruzado, para o recomeço não ter corte seco. Contas puras, sem Web Audio.

/** Segundos em que o fim de uma volta e o começo da seguinte tocam juntos. */
export const SOBREPOSICAO_DO_LOOP = 4;

/** Quando a próxima volta deve começar, dado o início da atual e a duração do arquivo. */
export function proximoInicioDoLoop(inicio: number, duracao: number, sobreposicao = SOBREPOSICAO_DO_LOOP): number {
  // Arquivo curto demais para a sobreposição: recomeça no fim, sem fade cruzado.
  return inicio + (duracao > sobreposicao * 2 ? duracao - sobreposicao : duracao);
}

export interface EnvelopeDaVolta {
  /** Duração do fade de entrada (0 na primeira volta, que já entra pelo crossfade da estação). */
  entrada: number;
  /** Quando começa o fade de saída, em segundos depois do início da volta. */
  saidaEm: number;
  saida: number;
}

export function envelopeDaVolta(duracao: number, primeira: boolean, sobreposicao = SOBREPOSICAO_DO_LOOP): EnvelopeDaVolta {
  const fade = duracao > sobreposicao * 2 ? sobreposicao : 0;
  return { entrada: primeira ? 0 : fade, saidaEm: duracao - fade, saida: fade };
}

/** Sorteio repetível (mulberry32): a mesma semente dá a mesma sequência em qualquer aparelho. */
export function sorteioComSemente(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Ordem aleatória das faixas (Fisher-Yates) para uma entrada na estação. A primeira nunca repete a que abriu a entrada
 * anterior; `sorteio` devolve um número em [0, 1) (injetável para testar).
 */
export function embaralharFaixas<T>(itens: readonly T[], anterior?: T, sorteio: () => number = Math.random): T[] {
  const ordem = [...itens];
  for (let i = ordem.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    [ordem[i], ordem[j]] = [ordem[j]!, ordem[i]!];
  }
  if (ordem.length > 1 && ordem[0] === anterior) [ordem[0], ordem[1]] = [ordem[1]!, ordem[0]!];
  return ordem;
}
