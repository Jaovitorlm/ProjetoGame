import { describe, expect, it } from 'vitest';
import { alturaDaOnda, nivelDaLamina, opacidadeDoAnel, PoolDeAneis, raioDoAnel } from '../src/mesa/clima/alagamento';
import { Estalo, Faiscas, luzDaCemig, pulsoDaEmergencia, ruido } from '../src/mesa/clima/apagao';
import { orcamentoDeParticulas } from '../src/mesa/clima/orcamento';

describe('lâmina de água', () => {
  it('sobe do nível baixo ao alto e fica lá', () => {
    expect(nivelDaLamina(0, 6, 0.1, 0.5)).toBeCloseTo(0.1);
    expect(nivelDaLamina(3, 6, 0.1, 0.5)).toBeCloseTo(0.3);
    expect(nivelDaLamina(60, 6, 0.1, 0.5)).toBeCloseTo(0.5);
  });

  it('a onda nunca passa da amplitude e muda com o tempo', () => {
    let maior = 0;
    for (let i = 0; i < 400; i++) maior = Math.max(maior, Math.abs(alturaDaOnda(i * 0.013, i * 0.007, i * 0.05, 0.02)));
    expect(maior).toBeLessThanOrEqual(0.02);
    expect(alturaDaOnda(0.3, 0.2, 0, 0.02)).not.toBeCloseTo(alturaDaOnda(0.3, 0.2, 1, 0.02), 4);
  });
});

describe('anéis de ondulação', () => {
  it('abrem e somem até o fim da vida', () => {
    expect(raioDoAnel(0, 0.2)).toBe(0);
    expect(raioDoAnel(1, 0.2)).toBeCloseTo(0.2);
    expect(raioDoAnel(0.3, 0.2)).toBeGreaterThan(0.2 * 0.3);
    expect(opacidadeDoAnel(0, 0.8)).toBeCloseTo(0.8);
    expect(opacidadeDoAnel(1, 0.8)).toBe(0);
  });

  it('o anel vive pela duração e depois libera a vaga', () => {
    const pool = new PoolDeAneis(3);
    expect(pool.progresso(0)).toBe(-1);
    pool.nascer(0.1, 0.2, 1);
    pool.avancar(0.5);
    expect(pool.progresso(0)).toBeCloseTo(0.5);
    pool.avancar(0.6);
    expect(pool.progresso(0)).toBe(-1);
  });

  it('com as vagas cheias reaproveita o anel mais antigo', () => {
    const pool = new PoolDeAneis(2);
    pool.nascer(1, 1, 5);
    pool.avancar(1);
    pool.nascer(2, 2, 5);
    pool.nascer(3, 3, 5);
    expect(pool.x[0]).toBe(3);
    expect(pool.progresso(0)).toBe(0);
    expect(pool.x[1]).toBe(2);
  });

  it('a taxa de nascimentos se mantém ao longo de vários quadros', () => {
    const pool = new PoolDeAneis(4);
    let total = 0;
    for (let i = 0; i < 120; i++) total += pool.quantosNascem(1 / 60, 10);
    expect(total).toBeGreaterThanOrEqual(19);
    expect(total).toBeLessThanOrEqual(20);
  });
});

describe('apagão da CEMIG', () => {
  it('o ruído é repetível e fica entre 0 e 1', () => {
    expect(ruido(7)).toBe(ruido(7));
    for (let i = 0; i < 200; i++) expect(ruido(i)).toBeGreaterThanOrEqual(0);
    for (let i = 0; i < 200; i++) expect(ruido(i)).toBeLessThan(1);
  });

  it('fica quase sempre escura, mas falha de vez em quando', () => {
    let soma = 0;
    let falhas = 0;
    const passos = 600;
    for (let i = 0; i < passos; i++) {
      const luz = luzDaCemig(i * 0.05, false);
      expect(luz).toBeGreaterThanOrEqual(0);
      expect(luz).toBeLessThanOrEqual(1);
      soma += luz;
      if (luz > 0.2) falhas++;
    }
    expect(soma / passos).toBeLessThan(0.2);
    expect(falhas).toBeGreaterThan(0);
  });

  it('no modo reduzido a luz varia devagar, sem piscar', () => {
    for (let i = 0; i < 400; i++) {
      const t = i * 0.05;
      expect(Math.abs(luzDaCemig(t + 0.05, true) - luzDaCemig(t, true))).toBeLessThan(0.01);
      expect(luzDaCemig(t, true)).toBeLessThan(0.2);
    }
  });

  it('a luz de emergência vai de 0 a 1 em ciclos lentos', () => {
    expect(pulsoDaEmergencia(0, false)).toBeCloseTo(0);
    expect(pulsoDaEmergencia(1.2, false)).toBeCloseTo(1);
    expect(pulsoDaEmergencia(2.4, false)).toBeCloseTo(0);
    expect(pulsoDaEmergencia(2.4, true)).toBeCloseTo(1);
  });

  it('o estalo começa em 1 e apaga até 0', () => {
    const estalo = new Estalo();
    expect(estalo.valor).toBe(0);
    estalo.acender(0.4);
    expect(estalo.valor).toBe(1);
    estalo.avancar(0.2);
    expect(estalo.valor).toBeCloseTo(0.5);
    estalo.avancar(1);
    expect(estalo.valor).toBe(0);
  });
});

describe('faíscas', () => {
  it('nascem, caem e somem sem passar da capacidade', () => {
    const faiscas = new Faiscas(4);
    let seq = 0;
    const sorteio = () => (seq++ % 10) / 10;
    faiscas.emitir(6, 0, 1, 0, sorteio);
    expect(faiscas.viva(0) && faiscas.viva(3)).toBe(true);
    faiscas.avancar(0.1, -3);
    expect(faiscas.posicoes[1]).not.toBe(1);
    for (let i = 0; i < 20; i++) faiscas.avancar(0.1, -3);
    for (let i = 0; i < 4; i++) {
      expect(faiscas.viva(i)).toBe(false);
      expect(faiscas.posicoes[i * 3 + 1]).toBeLessThan(-50);
    }
  });
});

describe('orçamento da chuva', () => {
  const desktop = { menorLado: 900, pixelRatio: 1, reduzido: false };

  it('celular e modo reduzido têm menos anéis, gotas e faíscas', () => {
    const grande = orcamentoDeParticulas(desktop);
    const celular = orcamentoDeParticulas({ menorLado: 390, pixelRatio: 2, reduzido: false });
    const reduzido = orcamentoDeParticulas({ ...desktop, reduzido: true });
    for (const campo of ['gotasRondon', 'aneisRondon', 'respingos', 'faiscas'] as const) {
      expect(celular[campo]).toBeLessThan(grande[campo]);
      expect(reduzido[campo]).toBeLessThan(celular[campo]);
      expect(reduzido[campo]).toBeGreaterThan(0);
    }
  });
});
