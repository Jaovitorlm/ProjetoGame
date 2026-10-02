import { describe, expect, it } from 'vitest';
import { MAXIMO_MOEDAS, moedasDoValor } from '../src/mesa/moedas';

describe('moedas que voam', () => {
  it('quanto mais dinheiro, mais moedas, com mínimo e máximo', () => {
    expect(moedasDoValor(10)).toBe(4);
    expect(moedasDoValor(100)).toBe(4);
    expect(moedasDoValor(200)).toBe(8);
    expect(moedasDoValor(400)).toBe(16);
    expect(moedasDoValor(5000)).toBe(MAXIMO_MOEDAS);
  });
});
