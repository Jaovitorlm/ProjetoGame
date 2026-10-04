import { describe, expect, it } from 'vitest';
import { embaralharFaixas, envelopeDaVolta, proximoInicioDoLoop, SOBREPOSICAO_DO_LOOP, sorteioComSemente } from '../src/lib/audio/loopDeArquivo';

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
    expect(embaralharFaixas(faixas, undefined, sorteioComSemente(42))).toEqual(embaralharFaixas(faixas, undefined, sorteioComSemente(42)));
  });

  it('sementes diferentes dão ordens diferentes', () => {
    const faixas = ['a', 'b', 'c', 'd', 'e'];
    const ordens = new Set([1, 2, 3, 4, 5, 6].map((n) => embaralharFaixas(faixas, undefined, sorteioComSemente(n)).join('')));
    expect(ordens.size).toBeGreaterThan(1);
  });
});
