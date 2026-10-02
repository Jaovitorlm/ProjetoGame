// Matemática do zoom livre: aproximar no ponto entre os dedos e arrastar a mesa. Sem WebGL nem toque.
import { fatorDeDistancia, recuoDaMesa } from './camera';

export interface PontoDaMesa {
  x: number;
  z: number;
}

/**
 * Novo centro da câmera depois de mudar o zoom e mover os dedos, de modo que o ponto da mesa que estava sob os dedos
 * continue sob eles ("pegar a mesa"). `pontoAntes` e `pontoDepois` são onde os dedos tocam a mesa antes e depois do
 * movimento, medidos com a câmera como estava. A distância da câmera muda por `escala` e o que o dedo anda na tela
 * vale `escala` vezes mais (ou menos) na mesa.
 */
export function centroDepoisDoGesto(a: {
  centro: PontoDaMesa;
  giro: number;
  zoomAntes: number;
  zoomDepois: number;
  pontoAntes: PontoDaMesa;
  pontoDepois: PontoDaMesa;
}): PontoDaMesa {
  const escala = fatorDeDistancia(a.zoomDepois) / fatorDeDistancia(a.zoomAntes);
  const recuoAntes = recuoDaMesa(a.zoomAntes, a.giro);
  const recuoDepois = recuoDaMesa(a.zoomDepois, a.giro);
  // O que a câmera olha de fato inclui o recuo da mão de cartas; ele muda com o zoom.
  const olhandoX = a.centro.x + recuoAntes.x;
  const olhandoZ = a.centro.z + recuoAntes.z;
  const x = a.pontoAntes.x - (a.pontoAntes.x - olhandoX) * escala + (a.pontoAntes.x - a.pontoDepois.x) * escala;
  const z = a.pontoAntes.z - (a.pontoAntes.z - olhandoZ) * escala + (a.pontoAntes.z - a.pontoDepois.z) * escala;
  return { x: x - recuoDepois.x, z: z - recuoDepois.z };
}

/** Mantém o centro dentro do tabuleiro (com uma folga), para o jogador não perder a mesa de vista. */
export function limitarCentro(c: PontoDaMesa, limite: number): PontoDaMesa {
  return { x: Math.min(limite, Math.max(-limite, c.x)), z: Math.min(limite, Math.max(-limite, c.z)) };
}

/** Diferença angular de `de` até `para` pelo caminho mais curto, em radianos (entre -pi e pi). */
export function diferencaAngular(de: number, para: number): number {
  const volta = Math.PI * 2;
  return ((((para - de + Math.PI) % volta) + volta) % volta) - Math.PI;
}
