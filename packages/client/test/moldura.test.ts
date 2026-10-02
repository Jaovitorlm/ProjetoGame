import { describe, expect, it } from 'vitest';
import { GRUPOS } from '@bi/shared';
import { MOLDURA_DA_CARTA, fundoDeCor, fundoDePonto, luminancia } from '../src/lib/moldura';

describe('molduras e cores da carta', () => {
  it('a luminância vai de 0 (preto) a 1 (branco)', () => {
    expect(luminancia('#000000')).toBe(0);
    expect(luminancia('#ffffff')).toBeCloseTo(1, 5);
    expect(luminancia('#ffe01b')).toBeGreaterThan(luminancia('#2549b5'));
  });

  it('cores claras do grupo vão como imagem; as escuras ficam por conta do CSS (imagem escura seria clareada pelo navegador)', () => {
    expect(fundoDeCor(GRUPOS.amarelo.cor)).toContain('data:image/svg+xml');
    expect(fundoDeCor(GRUPOS.azul_claro.cor)).toContain('data:image/svg+xml');
    expect(fundoDeCor(GRUPOS.marrom.cor)).toBe('none');
    expect(fundoDeCor(GRUPOS.azul_escuro.cor)).toBe('none');
    expect(fundoDePonto(GRUPOS.vermelho.cor)).toBe('none');
    expect(fundoDePonto(GRUPOS.laranja.cor)).toContain('data:image/svg+xml');
  });

  it('a moldura da carta é um SVG embutido', () => {
    expect(MOLDURA_DA_CARTA.startsWith('url("data:image/svg+xml,')).toBe(true);
    expect(decodeURIComponent(MOLDURA_DA_CARTA)).toContain('viewBox="0 0 1060 1484"');
  });
});
