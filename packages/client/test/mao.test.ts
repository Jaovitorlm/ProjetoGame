import type { EstadoPrivado, EstadoPublico } from '@bi/shared';
import { describe, expect, it } from 'vitest';
import { anguloDoLeque, cartasDaMao, sobreposicaoDaMao } from '../src/lib/mao';

const pub = {
  posses: {
    21: { dono: 'a', construcoes: 0, hipotecada: false },
    1: { dono: 'a', construcoes: 2, hipotecada: false },
    3: { dono: 'b', construcoes: 0, hipotecada: false },
    12: { dono: 'a', construcoes: 0, hipotecada: true },
  },
} as unknown as EstadoPublico;

const privado = (cartas: string[]): EstadoPrivado => ({ jogador: 'a', cartasGuardadas: cartas, propostas: [] });

describe('cartasDaMao', () => {
  it('lista só as escrituras do jogador, na ordem do tabuleiro, com hipotecadas incluídas', () => {
    const mao = cartasDaMao(pub, privado([]), 'a');
    expect(mao).toEqual([
      { tipo: 'posse', pos: 1 },
      { tipo: 'posse', pos: 12 },
      { tipo: 'posse', pos: 21 },
    ]);
  });

  it('põe o Habeas Corpus na frente e conta cada carta guardada', () => {
    const mao = cartasDaMao(pub, privado(['habeas_corpus', 'habeas_corpus']), 'a');
    expect(mao.slice(0, 2)).toEqual([
      { tipo: 'habeas', indice: 0 },
      { tipo: 'habeas', indice: 1 },
    ]);
    expect(mao).toHaveLength(5);
  });

  it('não tem mão sem jogador (tela principal)', () => {
    expect(cartasDaMao(pub, null, null)).toEqual([]);
  });
});

describe('anguloDoLeque', () => {
  it('uma carta fica reta e o leque é simétrico', () => {
    expect(anguloDoLeque(0, 1)).toBe(0);
    expect(anguloDoLeque(0, 5)).toBeCloseTo(-anguloDoLeque(4, 5));
    expect(anguloDoLeque(2, 5)).toBeCloseTo(0);
  });

  it('limita a abertura quando há muitas cartas', () => {
    expect(anguloDoLeque(29, 30) - anguloDoLeque(0, 30)).toBeLessThanOrEqual(46);
  });
});

describe('sobreposicaoDaMao', () => {
  it('sobrepõe mais quando há mais cartas para o mesmo espaço', () => {
    expect(sobreposicaoDaMao(20, 64, 360)).toBeGreaterThan(sobreposicaoDaMao(4, 64, 360));
  });

  it('não sobrepõe nada com uma carta só', () => {
    expect(sobreposicaoDaMao(1, 64, 360)).toBe(0);
  });
});
