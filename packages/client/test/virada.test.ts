import { describe, expect, it } from 'vitest';
import { anguloAoSoltar, grausDoArrasto, mostraOVerso } from '../src/lib/virada';

describe('grausDoArrasto', () => {
  it('é proporcional ao deslocamento e limitado a meia volta', () => {
    expect(grausDoArrasto(0, 280)).toBe(0);
    expect(grausDoArrasto(140, 280)).toBe(90);
    expect(grausDoArrasto(-140, 280)).toBe(-90);
    expect(grausDoArrasto(900, 280)).toBe(180);
    expect(grausDoArrasto(-900, 280)).toBe(-180);
  });
  it('largura zero não gira', () => {
    expect(grausDoArrasto(50, 0)).toBe(0);
  });
});

describe('anguloAoSoltar', () => {
  it('termina na face mais próxima quando o dedo para', () => {
    expect(anguloAoSoltar(0, 40, 0, 280)).toBe(0);
    expect(anguloAoSoltar(0, 100, 0, 280)).toBe(180);
    expect(anguloAoSoltar(0, -100, 0, 280)).toBe(-180);
    expect(anguloAoSoltar(180, -120, 0, 280)).toBe(0);
  });
  it('um arrasto curto e rápido também vira', () => {
    expect(anguloAoSoltar(0, 30, 1.2, 280)).toBe(180);
    expect(anguloAoSoltar(0, -30, -1.2, 280)).toBe(-180);
  });
  it('a velocidade contrária ao arrasto pode devolver a carta', () => {
    expect(anguloAoSoltar(0, 100, -1.5, 280)).toBe(0);
  });
  it('nunca passa de meia volta por gesto', () => {
    expect(anguloAoSoltar(0, 180, 10, 280)).toBe(180);
    expect(anguloAoSoltar(360, -180, -10, 280)).toBe(180);
  });
});

describe('mostraOVerso', () => {
  it('alterna a cada meia volta, para os dois lados', () => {
    expect(mostraOVerso(0)).toBe(false);
    expect(mostraOVerso(180)).toBe(true);
    expect(mostraOVerso(360)).toBe(false);
    expect(mostraOVerso(-180)).toBe(true);
    expect(mostraOVerso(-360)).toBe(false);
  });
});
