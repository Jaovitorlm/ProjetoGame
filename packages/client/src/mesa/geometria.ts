// Geometria da mesa 3D: onde cada casa fica e como os peões dividem uma casa. Sem WebGL.
import type { JogadorId } from '@bi/shared';

/** Lado do tabuleiro em unidades da cena. */
export const LADO = 11;
/** Lado do quadrado dos cantos (e comprimento de toda casa, do lado de fora para o centro). */
export const CANTO = 1.45;
/** Largura das 9 casas comuns de cada lado. */
export const LARGURA_CASA = (LADO - 2 * CANTO) / 9;
/** Altura da superfície do tabuleiro. */
export const TOPO = 0.205;
/** Altura do chão da mesa, em volta do tabuleiro. */
export const PISO = -0.21;

/** Onde ficam os montes de cartas no centro do tabuleiro (nos cantos do título) e a rotação de cada um. */
export const MONTES = {
  sorte_reves: { x: -2.07, z: -2.07, giro: Math.PI / 4 },
  previsao: { x: 2.07, z: 2.07, giro: Math.PI / 4 },
} as const;

export interface PoseCasa {
  x: number;
  z: number;
  /** Giro em Y: com ele, o eixo local -z de cada casa aponta para o centro do tabuleiro. */
  giro: number;
  canto: boolean;
}

const GIROS = [0, -Math.PI / 2, Math.PI, Math.PI / 2];

/** Casa 0 no canto inferior direito, sentido horário visto de cima (igual à grade 2D). */
export function poseDaCasa(pos: number): PoseCasa {
  const lado = Math.floor(pos / 10);
  const k = pos % 10;
  const giro = GIROS[lado];
  const borda = LADO / 2 - CANTO / 2;
  if (k === 0) {
    const [x, z] = [
      [borda, borda],
      [-borda, borda],
      [-borda, -borda],
      [borda, -borda],
    ][lado];
    return { x, z, giro, canto: true };
  }
  const desvio = LADO / 2 - CANTO - (k - 0.5) * LARGURA_CASA;
  const [x, z] = [
    [desvio, borda],
    [-borda, desvio],
    [-desvio, -borda],
    [borda, -desvio],
  ][lado];
  return { x, z, giro, canto: false };
}

export interface LugarDoPeao {
  pos: number;
  /** Posição do peão entre os que dividem a casa (0 = primeiro). */
  indice: number;
  total: number;
}

/** Peões na mesma casa se espalham em círculo, na ordem dos jogadores; falidos saem da mesa. */
export function distribuirPeoes(jogadores: { id: JogadorId; pos: number; falido: boolean }[]): Map<JogadorId, LugarDoPeao> {
  const porCasa = new Map<number, JogadorId[]>();
  for (const j of jogadores) {
    if (j.falido) continue;
    const lista = porCasa.get(j.pos) ?? [];
    lista.push(j.id);
    porCasa.set(j.pos, lista);
  }
  const lugares = new Map<JogadorId, LugarDoPeao>();
  for (const [pos, ids] of porCasa) {
    ids.forEach((id, indice) => lugares.set(id, { pos, indice, total: ids.length }));
  }
  return lugares;
}

/** O papelão tem uns 0,45 de largura: o raio cresce com o número de peões para ninguém se sobrepor. */
const raioDeEspalhar = (total: number): number => 0.3 + 0.03 * total;

/** Posição (x, z) do peão na cena, já com o desvio de quem divide a casa. */
export function posicaoDoPeao(lugar: LugarDoPeao): { x: number; z: number } {
  const { x, z } = poseDaCasa(lugar.pos);
  if (lugar.total === 1) return { x, z };
  const ang = (lugar.indice / lugar.total) * Math.PI * 2 + Math.PI / 4;
  return { x: x + Math.cos(ang) * raioDeEspalhar(lugar.total), z: z + Math.sin(ang) * raioDeEspalhar(lugar.total) };
}

/** Casa que contém o ponto (x, z) do tabuleiro, ou null se o ponto cai no centro ou fora. */
export function casaNoPonto(x: number, z: number): number | null {
  for (let pos = 0; pos < 40; pos++) {
    const c = poseDaCasa(pos);
    const dx = x - c.x;
    const dz = z - c.z;
    const lx = dx * Math.cos(c.giro) - dz * Math.sin(c.giro);
    const lz = dx * Math.sin(c.giro) + dz * Math.cos(c.giro);
    const meiaLargura = (c.canto ? CANTO : LARGURA_CASA) / 2;
    if (Math.abs(lx) <= meiaLargura && Math.abs(lz) <= CANTO / 2) return pos;
  }
  return null;
}
