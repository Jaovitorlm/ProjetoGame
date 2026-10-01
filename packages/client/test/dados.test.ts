import { Euler, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { FACES_DO_CUBO, rotacaoFaceCima } from '../src/mesa/dados';

const NORMAIS = [
  new Vector3(1, 0, 0),
  new Vector3(-1, 0, 0),
  new Vector3(0, 1, 0),
  new Vector3(0, -1, 0),
  new Vector3(0, 0, 1),
  new Vector3(0, 0, -1),
];

describe('rotacaoFaceCima', () => {
  it.each([1, 2, 3, 4, 5, 6])('deixa a face %i virada para cima', (valor) => {
    const indice = FACES_DO_CUBO.indexOf(valor as (typeof FACES_DO_CUBO)[number]);
    const [x, y, z] = rotacaoFaceCima(valor);
    const normal = NORMAIS[indice].clone().applyEuler(new Euler(x, y, z));
    expect(normal.y).toBeCloseTo(1);
  });

  it('as faces opostas somam 7', () => {
    for (let i = 0; i < 6; i += 2) expect(FACES_DO_CUBO[i] + FACES_DO_CUBO[i + 1]).toBe(7);
  });

  it('recusa valor que não existe em um dado', () => {
    expect(() => rotacaoFaceCima(7)).toThrow();
  });
});
