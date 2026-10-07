import { describe, expect, it } from 'vitest';
import { LADO, poseDaCasa } from '../src/mesa/geometria';
import { distanciaDoOnibus, ESCOLAS, etapaDoEstudante, pontoNaRota, rotaDoOnibus, rotaDoTerminalAEscola } from '../src/mesa/clima/transito';

describe('rota do terminal até a escola', () => {
  it('começa na frente do terminal, termina na frente da escola, do outro lado da mesa', () => {
    for (const escola of ESCOLAS) {
      for (const lado of [1, -1] as const) {
        const rota = rotaDoTerminalAEscola(escola, lado);
        const inicio = pontoNaRota(rota, 0);
        const fim = pontoNaRota(rota, rota.comprimento);
        expect(inicio.x).toBeCloseTo(poseDaCasa(5).x);
        expect(inicio.z).toBeGreaterThan(LADO / 2);
        expect(fim.x).toBeCloseTo(poseDaCasa(escola).x);
        expect(fim.z).toBeLessThan(-LADO / 2);
      }
    }
  });

  it('nunca passa por cima do tabuleiro', () => {
    for (const lado of [1, -1] as const) {
      const rota = rotaDoTerminalAEscola(29, lado);
      for (let d = 0; d <= rota.comprimento; d += 0.1) {
        const p = pontoNaRota(rota, d);
        expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeGreaterThanOrEqual(LADO / 2);
      }
    }
  });

  it('o lado esquerdo e o direito contornam por lados opostos', () => {
    const direita = rotaDoTerminalAEscola(26, 1);
    const esquerda = rotaDoTerminalAEscola(26, -1);
    expect(pontoNaRota(direita, direita.comprimento / 2).x).toBeGreaterThan(0);
    expect(pontoNaRota(esquerda, esquerda.comprimento / 2).x).toBeLessThan(0);
  });
});

describe('ciclo do estudante', () => {
  const rota = rotaDoTerminalAEscola(27, 1);
  const c = { espera: 3, escola: 4, velocidade: 0.5 };

  it('espera, vai, fica na escola, volta e recomeça', () => {
    const andar = rota.comprimento / c.velocidade;
    expect(etapaDoEstudante(rota, c, 1).etapa).toBe('esperando');
    expect(etapaDoEstudante(rota, c, c.espera + 1).etapa).toBe('indo');
    expect(etapaDoEstudante(rota, c, c.espera + andar + 1).etapa).toBe('na_escola');
    expect(etapaDoEstudante(rota, c, c.espera + andar + c.escola + 1).etapa).toBe('voltando');
    const total = etapaDoEstudante(rota, c, 0).duracaoDoCiclo;
    expect(etapaDoEstudante(rota, c, total + 1).etapa).toBe('esperando');
  });

  it('a volta chega onde a ida saiu, sem pulo', () => {
    const andar = rota.comprimento / c.velocidade;
    const fimDaIda = etapaDoEstudante(rota, c, c.espera + andar - 0.001).distancia;
    const inicioDaVolta = etapaDoEstudante(rota, c, c.espera + andar + c.escola + 0.001).distancia;
    expect(fimDaIda).toBeCloseTo(rota.comprimento, 1);
    expect(inicioDaVolta).toBeCloseTo(rota.comprimento, 1);
    expect(etapaDoEstudante(rota, c, etapaDoEstudante(rota, c, 0).duracaoDoCiclo - 0.001).distancia).toBeCloseTo(0, 1);
  });
});

describe('ônibus', () => {
  const rota = rotaDoOnibus();
  const c = { velocidade: 1.3, parada: 4 };
  const ciclo = 2 * (rota.comprimento / c.velocidade + c.parada);

  it('para no terminal e na escola, anda entre os dois e volta', () => {
    expect(distanciaDoOnibus(rota, c, 1)).toEqual({ distancia: 0, andando: false, indo: true });
    expect(distanciaDoOnibus(rota, c, c.parada + 2).andando).toBe(true);
    const naEscola = distanciaDoOnibus(rota, c, c.parada + rota.comprimento / c.velocidade + 1);
    expect(naEscola).toEqual({ distancia: rota.comprimento, andando: false, indo: false });
    expect(distanciaDoOnibus(rota, c, ciclo - 0.5).indo).toBe(false);
    expect(distanciaDoOnibus(rota, c, ciclo + 1).distancia).toBe(0);
  });

  it('a distância é contínua: nunca salta mais que a velocidade permite', () => {
    let anterior = distanciaDoOnibus(rota, c, 0).distancia;
    for (let t = 0.1; t < ciclo * 2; t += 0.1) {
      const d = distanciaDoOnibus(rota, c, t).distancia;
      expect(Math.abs(d - anterior)).toBeLessThanOrEqual(c.velocidade * 0.1 + 1e-6);
      anterior = d;
    }
  });
});
