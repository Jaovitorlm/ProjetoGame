// Ilustrações das casas e do centro do tabuleiro: caminhos dos arquivos e proporções das placas. Sem WebGL.
import type { Casa } from '@bi/shared';
import { CANTO, LARGURA_CASA } from './geometria';

export const TOTAL_CASAS = 40;

/** Casa comum: largura da textura em pixels; a altura segue a proporção da casa no tabuleiro. */
export const LARGURA_TEXTURA_COMUM = 288;
export const ALTURA_TEXTURA_COMUM = Math.round((LARGURA_TEXTURA_COMUM * CANTO) / LARGURA_CASA);
/** Canto: textura quadrada. */
export const LADO_TEXTURA_CANTO = 360;

/** Caminho (relativo à base do site) da ilustração da casa `pos`. Gerado por assets/ferramentas/converter-casas.py. */
export function caminhoDaArteDaCasa(pos: number): string {
  if (!Number.isInteger(pos) || pos < 0 || pos >= TOTAL_CASAS) throw new RangeError(`Casa inexistente: ${pos}`);
  return `arte/casas/${String(pos).padStart(2, '0')}.webp`;
}

export const CAMINHO_DA_ARTE_DO_CENTRO = 'arte/centro/centro.webp';

export function ehCanto(pos: number): boolean {
  return pos % 10 === 0;
}

/** Só propriedades têm faixa com a cor do grupo. */
export function temFaixaDeGrupo(c: Casa): boolean {
  return !ehCanto(c.pos) && c.grupo !== undefined;
}

/** Fração do comprimento da casa ocupada pela faixa da cor do grupo (do lado do centro). */
export const FRACAO_FAIXA_DO_GRUPO = 0.15;

export interface MedidasDaPlaca {
  largura: number;
  altura: number;
  /** Altura da faixa de grupo no topo (0 sem grupo). */
  faixa: number;
  /** Altura da placa de papel com nome e rótulo, embaixo. */
  placa: number;
}

export function medidasDaPlaca(c: Casa): MedidasDaPlaca {
  if (ehCanto(c.pos)) {
    return { largura: LADO_TEXTURA_CANTO, altura: LADO_TEXTURA_CANTO, faixa: 0, placa: LADO_TEXTURA_CANTO * 0.26 };
  }
  const altura = ALTURA_TEXTURA_COMUM;
  return {
    largura: LARGURA_TEXTURA_COMUM,
    altura,
    faixa: temFaixaDeGrupo(c) ? altura * FRACAO_FAIXA_DO_GRUPO : 0,
    placa: altura * (c.tipo === 'sorte_reves' ? 0.2 : 0.27),
  };
}
