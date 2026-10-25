import { LISTA_ESTACOES } from '@bi/shared';
import { describe, expect, it } from 'vitest';
import {
  ARCO_DO_SETOR, ORDEM_DOS_SETORES, divisasCruzadas, estacaoSobOPonteiro, giroDaRoleta, planoDaRoleta, progressoDaRoleta, tiquesDaRoleta,
} from '../src/mesa/roleta';

const PARES = LISTA_ESTACOES.flatMap((a) => LISTA_ESTACOES.map((r) => [a, r] as const));

describe('planoDaRoleta', () => {
  it.each(PARES)('de %s para %s termina com o setor do resultado sob o ponteiro', (anterior, resultado) => {
    for (const folga of [-0.35, 0, 0.35]) {
      const plano = planoDaRoleta(anterior, resultado, 3, folga);
      expect(estacaoSobOPonteiro(plano.anguloInicial)).toBe(anterior);
      expect(estacaoSobOPonteiro(plano.anguloFinal)).toBe(resultado);
      expect(plano.anguloFinal).toBeGreaterThan(plano.anguloInicial + Math.PI * 2 * 2);
    }
  });

  it('cair na estação atual ainda dá voltas inteiras', () => {
    const plano = planoDaRoleta('seco', 'seco', 3, 0.2);
    expect(plano.anguloFinal - plano.anguloInicial).toBeGreaterThan(Math.PI * 6);
  });
});

describe('progressoDaRoleta', () => {
  it('começa em 0, termina em 1 e desacelera', () => {
    expect(progressoDaRoleta(0)).toBe(0);
    expect(progressoDaRoleta(1)).toBe(1);
    const inicio = progressoDaRoleta(0.1) - progressoDaRoleta(0);
    const fim = progressoDaRoleta(1) - progressoDaRoleta(0.9);
    expect(inicio).toBeGreaterThan(fim * 10);
  });

  it('nunca recua', () => {
    let anterior = 0;
    for (let i = 1; i <= 50; i++) {
      const p = progressoDaRoleta(i / 50);
      expect(p).toBeGreaterThanOrEqual(anterior);
      anterior = p;
    }
  });
});

describe('divisasCruzadas', () => {
  it('conta as divisas entre setores no caminho', () => {
    expect(divisasCruzadas(0, ARCO_DO_SETOR * 2)).toBe(2);
    expect(divisasCruzadas(0, ARCO_DO_SETOR * 0.3)).toBe(0);
  });
});

describe('giro igual em todos os aparelhos', () => {
  it('o mesmo par de estações dá o mesmo giro e para no setor certo', () => {
    expect(giroDaRoleta('seco', 'camaru')).toEqual(giroDaRoleta('seco', 'camaru'));
    for (const de of ORDEM_DOS_SETORES) {
      for (const para of ORDEM_DOS_SETORES) expect(estacaoSobOPonteiro(giroDaRoleta(de, para).anguloFinal)).toBe(para);
    }
  });

  it('os tiques ficam dentro do giro e cada vez mais espaçados no fim', () => {
    const tiques = tiquesDaRoleta(giroDaRoleta('normal', 'aulas'), 3.2);
    expect(tiques.length).toBeGreaterThan(10);
    expect(Math.max(...tiques)).toBeLessThanOrEqual(3.2);
    const ultimo = tiques.at(-1)! - tiques.at(-2)!;
    expect(ultimo).toBeGreaterThan(tiques[1]! - tiques[0]!);
  });
});
