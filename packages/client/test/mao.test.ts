import type { EstadoPrivado, EstadoPublico } from '@bi/shared';
import { describe, expect, it } from 'vitest';
import { cartasDaMao } from '../src/lib/mao';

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
