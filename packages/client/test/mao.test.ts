import type { EstadoPrivado, EstadoPublico } from '@bi/shared';
import { describe, expect, it } from 'vitest';
import { cartasDaMao, chaveDaCarta, moverCarta, organizarMao } from '../src/lib/mao';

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

describe('organizarMao', () => {
  // 1 e 3 (marrom), 12 (CEMIG, serviço), 5 (transporte), 6 e 8 (azul-claro), 14 (rosa).
  const todas = [1, 3, 5, 6, 8, 12, 14].map((pos) => ({ tipo: 'posse', pos }) as const);
  const habeas = { tipo: 'habeas', indice: 0 } as const;
  const posicoes = (cartas: { tipo: string; pos?: number }[]) => cartas.map((c) => (c.tipo === 'habeas' ? 'H' : c.pos));

  it('ordem do tabuleiro: Habeas na frente e o resto como está', () => {
    expect(posicoes(organizarMao([habeas, ...todas], 'tabuleiro', []))).toEqual(['H', 1, 3, 5, 6, 8, 12, 14]);
  });

  it('por cor: cada grupo junto e as companhias no fim (transporte antes de serviço)', () => {
    expect(posicoes(organizarMao([habeas, ...todas], 'cor', []))).toEqual(['H', 1, 3, 6, 8, 14, 5, 12]);
  });

  it('companhias primeiro: transporte, serviço, depois os grupos de cor', () => {
    expect(posicoes(organizarMao([habeas, ...todas], 'companhias', []))).toEqual(['H', 5, 12, 1, 3, 6, 8, 14]);
  });

  it('manual: segue a ordem guardada, ignora o que saiu da mão e põe as novas no fim', () => {
    const guardada = ['posse14', 'posse99', 'posse3', 'posse1'];
    const mao = organizarMao([habeas, ...todas], 'manual', guardada);
    expect(posicoes(mao)).toEqual([14, 3, 1, 'H', 5, 6, 8, 12]);
  });

  it('não perde nem repete cartas em nenhum modo', () => {
    for (const modo of ['tabuleiro', 'cor', 'companhias', 'manual'] as const) {
      const chaves = organizarMao([habeas, ...todas], modo, ['posse8']).map(chaveDaCarta).sort();
      expect(chaves).toEqual([habeas, ...todas].map(chaveDaCarta).sort());
    }
  });
});

describe('moverCarta', () => {
  it('desliza as cartas do caminho e respeita os limites', () => {
    expect(moverCarta(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moverCarta(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(moverCarta(['a', 'b'], 0, 9)).toEqual(['b', 'a']);
    expect(moverCarta(['a', 'b'], 5, 0)).toEqual(['a', 'b']);
  });
});
