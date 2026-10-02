import { LISTA_ESTACOES } from '@bi/shared';
import { describe, expect, it } from 'vitest';
import { FACES_DO_CUBO } from '../src/mesa/dados';
import { urlDaFaceDoDado } from '../src/mesa/arteMesa';
import { ORDEM_DOS_SETORES, estacaoSobOPonteiro, planoDaRoleta } from '../src/mesa/roleta';

describe('urlDaFaceDoDado', () => {
  it('há uma imagem para cada valor de 1 a 6 e todas as faces do cubo têm arte', () => {
    for (const valor of FACES_DO_CUBO) expect(urlDaFaceDoDado(valor)).toBe(`/arte/mesa/dado-${valor}.webp`);
  });

  it('recusa valores fora do dado', () => {
    expect(() => urlDaFaceDoDado(0)).toThrow();
    expect(() => urlDaFaceDoDado(7)).toThrow();
    expect(() => urlDaFaceDoDado(2.5)).toThrow();
  });
});

describe('ordem dos setores da arte da roleta', () => {
  it('usa cada estação exatamente uma vez', () => {
    expect([...ORDEM_DOS_SETORES].sort()).toEqual([...LISTA_ESTACOES].sort());
  });

  it('segue a arte no sentido horário a partir do ponteiro: normal, seco, chuvas, aulas, camaru', () => {
    expect(ORDEM_DOS_SETORES).toEqual(['normal', 'seco', 'chuvas', 'aulas', 'camaru']);
  });

  it('o ponteiro para na estação sorteada mesmo com a ordem diferente da lista', () => {
    const plano = planoDaRoleta('seco', 'camaru', 3, 0.3);
    expect(estacaoSobOPonteiro(plano.anguloFinal)).toBe('camaru');
    for (const de of ORDEM_DOS_SETORES) {
      for (const para of ORDEM_DOS_SETORES) {
        expect(estacaoSobOPonteiro(planoDaRoleta(de, para, 3, 0.3).anguloFinal)).toBe(para);
      }
    }
  });
});
