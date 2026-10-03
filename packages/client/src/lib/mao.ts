// Mão de cartas do jogador: escrituras e Habeas Corpus guardados (a roda que as mostra está em lib/roda.ts).
import { TABULEIRO, type EstadoPrivado, type EstadoPublico, type JogadorId } from '@bi/shared';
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

/** Como a mão está organizada: o jogador escolhe um modo pelo botão ou arruma à mão (manual) segurando e arrastando uma carta. */
export type ModoDaMao = 'tabuleiro' | 'cor' | 'companhias' | 'manual';

export const NOMES_DOS_MODOS: Record<Exclude<ModoDaMao, 'manual'>, string> = {
  cor: 'Por cor',
  companhias: 'Companhias primeiro',
  tabuleiro: 'Ordem do tabuleiro',
};

export function chaveDaCarta(c: CartaDaMao): string {
  return c.tipo === 'habeas' ? `habeas${c.indice}` : `posse${c.pos}`;
}

/** 0 = propriedade de cor, 1 = transporte, 2 = serviço (para ordenar as companhias). */
function classe(pos: number): 0 | 1 | 2 {
  const tipo = TABULEIRO[pos]!.tipo;
  return tipo === 'transporte' ? 1 : tipo === 'servico' ? 2 : 0;
}

/** Posição do grupo de cor no tabuleiro (Marrom antes de Azul-claro...), para os grupos saírem na ordem da volta. */
function ordemDoGrupo(pos: number): number {
  const grupo = TABULEIRO[pos]!.grupo;
  return TABULEIRO.findIndex((c) => c.grupo === grupo);
}

/**
 * Aplica a organização escolhida. O Habeas Corpus fica sempre na frente. No modo manual, vale a ordem guardada para as
 * cartas que ainda existem, e as novas (compradas depois) entram no fim, na ordem do tabuleiro.
 */
export function organizarMao(cartas: CartaDaMao[], modo: ModoDaMao, manual: readonly string[]): CartaDaMao[] {
  const habeas = cartas.filter((c) => c.tipo === 'habeas');
  const posses = cartas.filter((c): c is Extract<CartaDaMao, { tipo: 'posse' }> => c.tipo === 'posse');
  if (modo === 'tabuleiro') return [...habeas, ...posses];
  if (modo === 'manual') {
    const porChave = new Map(cartas.map((c) => [chaveDaCarta(c), c]));
    const guardadas = manual.flatMap((k) => (porChave.has(k) ? [porChave.get(k)!] : []));
    const jaVistas = new Set(guardadas.map(chaveDaCarta));
    return [...guardadas, ...cartas.filter((c) => !jaVistas.has(chaveDaCarta(c)))];
  }
  const porCor = (a: { pos: number }, b: { pos: number }) => ordemDoGrupo(a.pos) - ordemDoGrupo(b.pos) || a.pos - b.pos;
  const coloridas = posses.filter((p) => classe(p.pos) === 0).sort(porCor);
  const companhias = posses.filter((p) => classe(p.pos) !== 0).sort((a, b) => classe(a.pos) - classe(b.pos) || a.pos - b.pos);
  return modo === 'cor' ? [...habeas, ...coloridas, ...companhias] : [...habeas, ...companhias, ...coloridas];
}

/** Move a carta da posição `de` para `para` (o que está no caminho desliza um lugar). */
export function moverCarta<T>(lista: readonly T[], de: number, para: number): T[] {
  const nova = [...lista];
  if (de < 0 || de >= nova.length) return nova;
  const [carta] = nova.splice(de, 1);
  nova.splice(Math.min(Math.max(para, 0), nova.length), 0, carta!);
  return nova;
}
