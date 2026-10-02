// Dados fixos do jogo (casas e cartas) e consultas sobre o tabuleiro que não dependem do estado.
import type { Carta, Casa, EstadoJogo, EstadoPublico, Grupo, Regras } from '../tipos';
import boardJson from '../data/board.json';
import cardsJson from '../data/cards.json';

export const TABULEIRO = boardJson as Casa[];
export const CARTAS = cardsJson as Carta[];
export const CARTAS_POR_ID: Record<string, Carta> = Object.fromEntries(CARTAS.map((c) => [c.id, c]));

export const NUM_CASAS = 40;
export const POS_CADEIA = 10;
export const FIANCA = 50;
/** Níveis de construção que cair numa propriedade sua libera (nas suas casas desse grupo). */
export const NIVEIS_POR_VISITA = 2;
export const ID_HABEAS_CORPUS = 'habeas_corpus';

/** Casas citadas pelos efeitos das estações. */
export const POS = {
  transporteColetivo: 5,
  cemig: 12,
  aeroporto: 15,
  dmae: 28,
  rondon: 34,
  rodoviaria: 35,
  camaru: 38,
} as const;

/** Estado só de leitura: serve tanto para o estado completo quanto para o público. */
export type EstadoLeitura = EstadoJogo | EstadoPublico;

export function ehCompravel(casa: Casa | undefined): boolean {
  return !!casa && (casa.tipo === 'propriedade' || casa.tipo === 'transporte' || casa.tipo === 'servico');
}

export const POSICOES_COMPRAVEIS = TABULEIRO.filter(ehCompravel).map((c) => c.pos);

const GRUPOS_POS = new Map<Grupo, number[]>();
for (const c of TABULEIRO) {
  if (c.tipo === 'propriedade' && c.grupo) GRUPOS_POS.set(c.grupo, [...(GRUPOS_POS.get(c.grupo) ?? []), c.pos]);
}

export function casasDoGrupo(grupo: Grupo): number[] {
  return GRUPOS_POS.get(grupo) ?? [];
}

/** As outras casas que competem pelo mesmo conjunto: do mesmo grupo de cor ou, nas companhias, do mesmo tipo. */
export function colegasDaCasa(pos: number): number[] {
  const c = TABULEIRO[pos];
  if (c?.grupo) return casasDoGrupo(c.grupo).filter((p) => p !== pos);
  if (c?.tipo === 'transporte' || c?.tipo === 'servico') return casasDoTipo(c.tipo).filter((p) => p !== pos);
  return [];
}

export function casasDoTipo(tipo: 'transporte' | 'servico'): number[] {
  return TABULEIRO.filter((c) => c.tipo === tipo).map((c) => c.pos);
}

/**
 * Quantas construções foram pagas para chegar a `construcoes`.
 * Com a regra "condomínio com 3 casas" o condomínio vem direto depois da 3ª casa, então custa 4 construções.
 */
export function nivel(construcoes: number, regras: Regras): number {
  if (construcoes === 5) return regras.condominioCom3Casas ? 4 : 5;
  return construcoes;
}
