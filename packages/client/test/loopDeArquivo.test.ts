import { describe, expect, it } from 'vitest';
import {
  embaralharFaixas, envelopeDaVolta, ordemDasFaixas, posicaoNaLista, proximoInicioDoLoop, SOBREPOSICAO_DO_LOOP,
} from '../src/lib/audio/loopDeArquivo';
import { criarSorteio } from '../src/lib/sorteio';

describe('loop de arquivo', () => {
  it('a próxima volta entra antes do fim, na sobreposição', () => {
    expect(proximoInicioDoLoop(10, 134)).toBe(10 + 134 - SOBREPOSICAO_DO_LOOP);
  });

  it('a entrada de uma volta coincide com a saída da anterior: soma constante, sem buraco nem pico', () => {
    const duracao = 134;
    const primeira = envelopeDaVolta(duracao, true);
    const segunda = envelopeDaVolta(duracao, false);
    const inicioDaSegunda = proximoInicioDoLoop(0, duracao);
    expect(primeira.entrada).toBe(0);
    expect(inicioDaSegunda).toBeCloseTo(primeira.saidaEm);
    expect(segunda.entrada).toBe(primeira.saida);
  });

  it('arquivo curto demais recomeça no fim, sem fade', () => {
    expect(proximoInicioDoLoop(0, 6)).toBe(6);
    expect(envelopeDaVolta(6, false)).toEqual({ entrada: 0, saidaEm: 6, saida: 0 });
  });
});

describe('embaralharFaixas', () => {
  it('mantém todas as faixas, sem repetir nem perder', () => {
    const ordem = embaralharFaixas(['a', 'b', 'c', 'd', 'e']);
    expect([...ordem].sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('a primeira nunca repete a que abriu a vez anterior', () => {
    for (let i = 0; i < 200; i++) expect(embaralharFaixas(['a', 'b', 'c'], 'a')[0]).not.toBe('a');
  });

  it('com uma faixa só devolve ela mesma', () => {
    expect(embaralharFaixas(['a'], 'a')).toEqual(['a']);
  });
});

describe('ordem sorteada pelo servidor', () => {
  it('a mesma semente dá a mesma ordem em qualquer aparelho', () => {
    const faixas = ['a', 'b', 'c', 'd', 'e'];
    expect(embaralharFaixas(faixas, undefined, criarSorteio(42))).toEqual(embaralharFaixas(faixas, undefined, criarSorteio(42)));
  });

  it('sementes diferentes dão ordens diferentes', () => {
    const faixas = ['a', 'b', 'c', 'd', 'e'];
    const ordens = new Set([1, 2, 3, 4, 5, 6].map((n) => embaralharFaixas(faixas, undefined, criarSorteio(n)).join('')));
    expect(ordens.size).toBeGreaterThan(1);
  });
});

describe('ordem das faixas por partida e vez', () => {
  const faixas = ['a', 'b', 'c', 'd', 'e'];

  it('é a mesma em qualquer aparelho para a mesma partida e vez', () => {
    expect(ordemDasFaixas(faixas, 'partida-1', 3)).toEqual(ordemDasFaixas(faixas, 'partida-1', 3));
  });

  it('a abertura nunca repete a da vez anterior', () => {
    for (let vez = 2; vez < 40; vez++) {
      expect(ordemDasFaixas(faixas, 'p', vez)[0]).not.toBe(ordemDasFaixas(faixas, 'p', vez - 1)[0]);
    }
  });

  it('muda de uma partida para outra', () => {
    const ordens = new Set(['p1', 'p2', 'p3', 'p4', 'p5'].map((p) => ordemDasFaixas(faixas, p, 1).join('')));
    expect(ordens.size).toBeGreaterThan(1);
  });
});

describe('posição na lista de faixas', () => {
  it('acha a faixa e o começo dela, contando o fade cruzado', () => {
    // Faixas de 100 s e 60 s: a segunda começa em 96 s (4 s de sobreposição) e a primeira volta em 152 s.
    expect(posicaoNaLista([100, 60], 0)).toEqual({ indice: 0, inicio: 0 });
    expect(posicaoNaLista([100, 60], 95.9)).toEqual({ indice: 0, inicio: 0 });
    expect(posicaoNaLista([100, 60], 96)).toEqual({ indice: 1, inicio: 96 });
    expect(posicaoNaLista([100, 60], 160)).toEqual({ indice: 2, inicio: 96 + 56 });
  });

  it('espera a duração de uma faixa que ainda não carregou', () => {
    expect(posicaoNaLista([100, null], 50)).toEqual({ indice: 0, inicio: 0 });
    expect(posicaoNaLista([100, null], 120)).toBeNull();
  });
});
