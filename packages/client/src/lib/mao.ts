// Mão de cartas do jogador: escrituras e Habeas Corpus guardados, e a abertura do leque.
import type { EstadoPrivado, EstadoPublico, JogadorId } from '@bi/shared';
import { possesDe } from './tabuleiro';

export type CartaDaMao = { tipo: 'habeas'; indice: number } | { tipo: 'posse'; pos: number };

/** Habeas Corpus primeiro, depois as escrituras na ordem do tabuleiro (que agrupa por cor). */
export function cartasDaMao(pub: EstadoPublico, privado: EstadoPrivado | null, jogador: JogadorId | null): CartaDaMao[] {
  if (!jogador) return [];
  const habeas = (privado?.cartasGuardadas ?? []).filter((c) => c === 'habeas_corpus');
  return [
    ...habeas.map((_, indice): CartaDaMao => ({ tipo: 'habeas', indice })),
    ...possesDe(pub, jogador).map((pos): CartaDaMao => ({ tipo: 'posse', pos })),
  ];
}

const ABERTURA_MAXIMA = 46;
const GRAU_POR_CARTA = 7;

/** Giro de cada carta, em graus, para formar um leque centrado: poucas cartas abrem menos. */
export function anguloDoLeque(indice: number, total: number): number {
  if (total <= 1) return 0;
  const abertura = Math.min(ABERTURA_MAXIMA, (total - 1) * GRAU_POR_CARTA);
  return -abertura / 2 + (abertura * indice) / (total - 1);
}

/** Quanto cada carta sobrepõe a anterior (em px): com muitas cartas elas se empilham mais. */
export function sobreposicaoDaMao(total: number, larguraCarta: number, larguraMao: number): number {
  if (total <= 1) return 0;
  const cabendo = (larguraMao - larguraCarta) / (total - 1);
  const passo = Math.min(larguraCarta * 0.72, Math.max(cabendo, larguraCarta * 0.22));
  return Math.round(larguraCarta - passo);
}
