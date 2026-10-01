import { describe, expect, it } from 'vitest';
import { AMBIENTES } from '../src/mesa/estacoes';
import { aproximarAmbiente, fatorDeSuavizacao, misturarHex } from '../src/mesa/clima/mistura';
import { orcamentoDeParticulas } from '../src/mesa/clima/orcamento';
import { pontoNoPercurso } from '../src/mesa/clima/percurso';

describe('misturarHex', () => {
  it('mistura canal a canal e respeita as pontas', () => {
    expect(misturarHex(0x000000, 0xffffff, 0)).toBe(0x000000);
    expect(misturarHex(0x000000, 0xffffff, 1)).toBe(0xffffff);
    expect(misturarHex(0xff0000, 0x0000ff, 0.5)).toBe(0x800080);
  });
});

describe('aproximarAmbiente', () => {
  it('chega ao alvo com passos repetidos', () => {
    const atual = { ...AMBIENTES.seco };
    for (let i = 0; i < 600; i++) aproximarAmbiente(atual, AMBIENTES.chuvas, fatorDeSuavizacao(1 / 60, 2.2));
    expect(atual.ceu).toBe(AMBIENTES.chuvas.ceu);
    expect(atual.intensidadeSol).toBeCloseTo(AMBIENTES.chuvas.intensidadeSol, 2);
    expect(atual.rachaduras).toBeCloseTo(0, 2);
  });

  it('um passo curto muda só um pouco', () => {
    const atual = { ...AMBIENTES.aulas };
    aproximarAmbiente(atual, AMBIENTES.camaru, fatorDeSuavizacao(1 / 60, 2.2));
    expect(atual.intensidadeSol).toBeLessThan(AMBIENTES.aulas.intensidadeSol);
    expect(atual.intensidadeSol).toBeGreaterThan(AMBIENTES.camaru.intensidadeSol);
  });
});

describe('parâmetros por estação', () => {
  it('só o tempo seco tem rachaduras e o céu do Camaru é mais escuro que o das aulas', () => {
    expect(AMBIENTES.seco.rachaduras).toBeGreaterThan(0);
    expect(AMBIENTES.chuvas.rachaduras + AMBIENTES.camaru.rachaduras + AMBIENTES.aulas.rachaduras).toBe(0);
    expect(AMBIENTES.camaru.ceu).toBeLessThan(AMBIENTES.aulas.ceu);
  });
});

describe('orcamentoDeParticulas', () => {
  const desktop = { menorLado: 900, pixelRatio: 1, reduzido: false };

  it('celular e tela com muitos pixels recebem menos partículas que o desktop', () => {
    const celular = orcamentoDeParticulas({ menorLado: 390, pixelRatio: 2, reduzido: false });
    const grande = orcamentoDeParticulas(desktop);
    expect(celular.gotas).toBeLessThan(grande.gotas);
    expect(celular.fogos).toBeLessThan(grande.fogos);
  });

  it('reduzido deixa pouco e desliga flash e tremor', () => {
    const reduzido = orcamentoDeParticulas({ ...desktop, reduzido: true });
    expect(reduzido.gotas).toBeLessThan(orcamentoDeParticulas(desktop).gotas / 2);
    expect(reduzido.flashEClarao).toBe(false);
    expect(orcamentoDeParticulas(desktop).flashEClarao).toBe(true);
  });

  it('nunca zera os efeitos', () => {
    const minimo = orcamentoDeParticulas({ menorLado: 200, pixelRatio: 2, reduzido: true });
    expect(Object.values(minimo).every((v) => v === false || v > 0)).toBe(true);
  });
});

describe('pontoNoPercurso', () => {
  it('fecha a volta e fica sempre à mesma distância fora do tabuleiro', () => {
    const inicio = pontoNoPercurso(0, 1);
    const fim = pontoNoPercurso(1, 1);
    expect(fim.x).toBeCloseTo(inicio.x);
    expect(fim.z).toBeCloseTo(inicio.z);
    for (let i = 0; i < 40; i++) {
      const p = pontoNoPercurso(i / 40, 1);
      expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeCloseTo(6.5);
    }
  });
});
