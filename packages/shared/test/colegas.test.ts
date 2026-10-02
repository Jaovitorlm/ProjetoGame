import { describe, expect, it } from 'vitest';
import { colegasDaCasa } from '../src/index';

describe('colegas da casa', () => {
  it('propriedade: as outras do mesmo grupo de cor', () => {
    expect(colegasDaCasa(8).sort((a, b) => a - b)).toEqual([6, 9]);
    expect(colegasDaCasa(1)).toEqual([3]);
  });

  it('companhias: as outras do mesmo tipo', () => {
    expect(colegasDaCasa(5).sort((a, b) => a - b)).toEqual([15, 35]);
    expect(colegasDaCasa(12)).toHaveLength(3);
  });

  it('casas que não formam conjunto não têm colegas', () => {
    for (const pos of [0, 2, 4, 7, 10, 20, 30, 38]) expect(colegasDaCasa(pos)).toEqual([]);
  });
});
