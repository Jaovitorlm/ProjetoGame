import { describe, expect, it } from 'vitest';
import { alvoAoSoltar, indiceEmFoco, limitarComElastico, passoDaMola, posicaoNaRoda } from '../src/lib/roda';

describe('posição das cartas na roda', () => {
  it('a carta em foco fica no meio, mais alta, maior e por cima', () => {
    const foco = posicaoNaRoda(0);
    const vizinha = posicaoNaRoda(1);
    const longe = posicaoNaRoda(4);
    expect(foco.x).toBe(0);
    expect(foco.y).toBeLessThan(vizinha.y);
    expect(foco.escala).toBeGreaterThan(vizinha.escala);
    expect(vizinha.escala).toBeGreaterThan(longe.escala);
    expect(foco.z).toBeGreaterThan(vizinha.z);
    expect(foco.brilho).toBe(1);
    expect(longe.brilho).toBeLessThan(vizinha.brilho);
  });

  it('é simétrica: a carta à esquerda espelha a da direita', () => {
    const a = posicaoNaRoda(-2);
    const b = posicaoNaRoda(2);
    expect(a.x).toBeCloseTo(-b.x, 9);
    expect(a.y).toBeCloseTo(b.y, 9);
    expect(a.giro).toBeCloseTo(-b.giro, 9);
  });

  it('perto do centro as cartas se afastam mais do que nas pontas, que se juntam', () => {
    const passoCentro = posicaoNaRoda(1).x - posicaoNaRoda(0).x;
    const passoPonta = posicaoNaRoda(5).x - posicaoNaRoda(4).x;
    expect(passoCentro).toBeGreaterThan(passoPonta * 2);
    // As pontas nunca saem do alcance da roda.
    expect(posicaoNaRoda(30).x).toBeLessThan(170);
  });

  it('o leque inclina para fora e o giro é limitado', () => {
    expect(posicaoNaRoda(1).giro).toBeGreaterThan(0);
    expect(posicaoNaRoda(-1).giro).toBeLessThan(0);
    expect(posicaoNaRoda(20).giro).toBe(26);
  });
});

describe('arrasto da roda', () => {
  it('o foco é a carta mais próxima e nunca passa das pontas', () => {
    expect(indiceEmFoco(2.4, 6)).toBe(2);
    expect(indiceEmFoco(2.6, 6)).toBe(3);
    expect(indiceEmFoco(-3, 6)).toBe(0);
    expect(indiceEmFoco(99, 6)).toBe(5);
    expect(indiceEmFoco(0, 0)).toBe(0);
  });

  it('além das pontas a roda cede só um pouco (elástico)', () => {
    expect(limitarComElastico(2.5, 6)).toBe(2.5);
    expect(limitarComElastico(-1, 6)).toBeCloseTo(-0.35, 9);
    expect(limitarComElastico(6, 6)).toBeCloseTo(5.35, 9);
  });

  it('ao soltar, assenta na carta mais próxima, levada pela velocidade, sem passar das pontas', () => {
    expect(alvoAoSoltar(2.2, 0, 8)).toBe(2);
    expect(alvoAoSoltar(2.2, 8, 8)).toBe(4);
    expect(alvoAoSoltar(2.2, -8, 8)).toBe(0);
    expect(alvoAoSoltar(6.8, 20, 8)).toBe(7);
    expect(alvoAoSoltar(0.3, -20, 8)).toBe(0);
  });

  it('a mola chega ao alvo e para', () => {
    let v = 0;
    for (let i = 0; i < 120; i++) v = passoDaMola(v, 3, 1 / 60);
    expect(v).toBe(3);
    expect(passoDaMola(1, 2, 1 / 60)).toBeGreaterThan(1);
    expect(passoDaMola(1, 2, 1 / 60)).toBeLessThan(2);
  });
});
