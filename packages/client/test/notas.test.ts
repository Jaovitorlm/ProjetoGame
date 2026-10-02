import { describe, expect, it } from 'vitest';
import { decomporEmNotas } from '../src/lib/notas';

describe('decomporEmNotas', () => {
  it('usa sempre a maior nota possível', () => {
    expect(decomporEmNotas(1500).map((p) => [p.valor, p.quantidade])).toEqual([[500, 3]]);
    expect(decomporEmNotas(786).map((p) => [p.valor, p.quantidade])).toEqual([
      [500, 1], [100, 2], [50, 1], [20, 1], [10, 1], [5, 1], [1, 1],
    ]);
  });
  it('soma de volta o saldo', () => {
    for (const saldo of [0, 1, 4, 99, 1234, 20000]) {
      const soma = decomporEmNotas(saldo).reduce((t, p) => t + p.valor * p.quantidade, 0);
      expect(soma).toBe(saldo);
    }
  });
  it('limita as notas desenhadas por valor sem perder a quantidade', () => {
    const [pilha] = decomporEmNotas(20000, 5);
    expect(pilha).toEqual({ valor: 500, quantidade: 40, desenhadas: 5 });
  });
  it('saldo zero ou negativo não tem notas', () => {
    expect(decomporEmNotas(0)).toEqual([]);
    expect(decomporEmNotas(-30)).toEqual([]);
  });
});
