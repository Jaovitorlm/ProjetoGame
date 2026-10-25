import { describe, expect, it } from 'vitest';
import { caminhoDoMovimento } from '@bi/shared';
import { arcoDoPulo, elasticoSaida, escalaDoPulo } from '../src/mesa/trajetoria';

describe('caminhoDoMovimento', () => {
  it('lista uma casa por pulo', () => {
    expect(caminhoDoMovimento(3, 7, 4, false)).toEqual([4, 5, 6, 7]);
  });

  it('passa pelo Marco Zero ao dar a volta', () => {
    expect(caminhoDoMovimento(38, 3, 5, false)).toEqual([39, 0, 1, 2, 3]);
  });

  it('volta casa a casa quando os passos são negativos', () => {
    expect(caminhoDoMovimento(1, 38, -3, false)).toEqual([0, 39, 38]);
  });

  it('vai direto, em um pulo só, para a Cadeia', () => {
    expect(caminhoDoMovimento(30, 10, 0, true)).toEqual([10]);
  });

  it('não se mexe quando fica na mesma casa', () => {
    expect(caminhoDoMovimento(5, 5, 0, false)).toEqual([]);
  });
});

describe('animação do pulo', () => {
  it('o arco começa e termina no chão e passa da altura no meio', () => {
    expect(arcoDoPulo(0, 0.5)).toBe(0);
    expect(arcoDoPulo(1, 0.5)).toBe(0);
    expect(arcoDoPulo(0.5, 0.5)).toBeCloseTo(0.5);
  });

  it('estica no ar, achata ao pousar e volta ao tamanho normal', () => {
    expect(escalaDoPulo(0.5, 0).y).toBeGreaterThan(1);
    expect(escalaDoPulo(1, 0.5).y).toBeLessThan(1);
    expect(escalaDoPulo(1, 1)).toEqual({ x: 1, y: 1, z: 1 });
  });

  it('preserva o volume ao esticar e achatar', () => {
    const e = escalaDoPulo(0.5, 0);
    expect(e.x * e.y * e.z).toBeCloseTo(1, 5);
  });

  it('o elástico passa de 1 e termina em 1', () => {
    expect(elasticoSaida(0)).toBe(0);
    expect(elasticoSaida(1)).toBe(1);
    const maximo = Math.max(...Array.from({ length: 50 }, (_, i) => elasticoSaida((i + 1) / 51)));
    expect(maximo).toBeGreaterThan(1);
  });
});
