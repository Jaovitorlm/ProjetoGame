import { describe, expect, it } from 'vitest';
import { envelopeDaVolta, proximoInicioDoLoop, SOBREPOSICAO_DO_LOOP } from '../src/lib/audio/loopDeArquivo';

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
