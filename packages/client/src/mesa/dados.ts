// Orientação dos dados 3D: qual rotação deixa a face sorteada pelo servidor virada para cima.

/**
 * Valor impresso em cada face do cubo, na ordem dos materiais do BoxGeometry (+x, -x, +y, -y, +z, -z).
 * Faces opostas somam 7, como em um dado de verdade.
 */
export const FACES_DO_CUBO = [3, 4, 1, 6, 2, 5] as const;

/** Rotação Euler (x, y, z) que leva a face `valor` para cima (+y). */
export function rotacaoFaceCima(valor: number): [number, number, number] {
  switch (valor) {
    case 1: return [0, 0, 0];
    case 6: return [Math.PI, 0, 0];
    case 3: return [0, 0, Math.PI / 2];
    case 4: return [0, 0, -Math.PI / 2];
    case 2: return [-Math.PI / 2, 0, 0];
    case 5: return [Math.PI / 2, 0, 0];
    default: throw new Error(`Face de dado inválida: ${valor}`);
  }
}
