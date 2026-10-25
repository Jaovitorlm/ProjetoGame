// Loop de uma música gravada (arquivo): a faixa toca inteira e a próxima cópia entra um pouco antes do fim, com fade
// cruzado, para o recomeço não ter corte seco. Contas puras, sem Web Audio.

import { criarSorteio } from '../sorteio';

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

/** Número estável para um texto (FNV-1a): vira a semente do sorteio da partida. */
function numeroDoTexto(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

/**
 * A ordem das faixas na `vez`-ésima entrada da estação nesta partida. Sai só da partida e da vez, então todos os
 * aparelhos chegam na mesma ordem (até quem recarregou a página), e a que abre nunca repete a da entrada anterior.
 */
export function ordemDasFaixas<T>(itens: readonly T[], partida: string, vez: number): T[] {
  const base = numeroDoTexto(partida);
  let ordem = [...itens];
  let anterior: T | undefined;
  for (let k = 1; k <= Math.max(1, vez); k++) {
    ordem = embaralharFaixas(itens, anterior, criarSorteio(base + k));
    anterior = ordem[0];
  }
  return ordem;
}

/**
 * Que faixa da lista (tocada em loop, com fade cruzado) soa `decorrido` segundos depois do início da primeira, e quando
 * ela começou. Devolve null se precisa da duração de uma faixa que ainda não carregou.
 */
export function posicaoNaLista(duracoes: readonly (number | null)[], decorrido: number): { indice: number; inicio: number } | null {
  if (!duracoes.length) return null;
  let inicio = 0;
  for (let indice = 0; indice < 100_000; indice++) {
    const duracao = duracoes[indice % duracoes.length];
    if (duracao == null) return null;
    const proximo = proximoInicioDoLoop(inicio, duracao);
    if (decorrido < proximo) return { indice, inicio };
    inicio = proximo;
  }
  return null;
}
