// Mão de cartas do jogador: escrituras e Habeas Corpus guardados (a roda que as mostra está em lib/roda.ts).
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
