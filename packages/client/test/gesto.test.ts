import { describe, expect, it } from 'vitest';
import { INCLINACAO_MAXIMA, INCLINACAO_MINIMA } from '../src/mesa/camera';
import { deltaDoArraste, somarInclinacao } from '../src/mesa/gesto';

describe('deltaDoArraste', () => {
  it('arrastar na vertical inclina a câmera de forma linear e não gira a mesa', () => {
    const um = deltaDoArraste(1, 20);
    const dois = deltaDoArraste(2, 40);
    expect(um.giro).toBe(0);
    expect(dois.inclinacao).toBeCloseTo(um.inclinacao * 2, 10);
    expect(deltaDoArraste(0, -20).inclinacao).toBeCloseTo(-deltaDoArraste(0, 20).inclinacao, 10);
  });

  it('arrastar para o lado gira a mesa e não inclina', () => {
    const d = deltaDoArraste(30, 2);
    expect(d.inclinacao).toBe(0);
    expect(d.giro).toBeLessThan(0);
    expect(deltaDoArraste(-30, 0).giro).toBeCloseTo(-d.giro, 10);
  });

  it('arraste diagonal mexe nos dois eixos', () => {
    const d = deltaDoArraste(20, 20);
    expect(d.giro).not.toBe(0);
    expect(d.inclinacao).not.toBe(0);
  });

  it('parado não faz nada', () => {
    expect(deltaDoArraste(0, 0)).toEqual({ giro: -0, inclinacao: 0 });
  });
});

describe('somarInclinacao', () => {
  it('soma e respeita os limites', () => {
    expect(somarInclinacao(0.1, 0.05)).toBeCloseTo(0.15, 10);
    expect(somarInclinacao(INCLINACAO_MAXIMA, 1)).toBe(INCLINACAO_MAXIMA);
    expect(somarInclinacao(INCLINACAO_MINIMA, -1)).toBe(INCLINACAO_MINIMA);
  });
});
