import { describe, expect, it } from 'vitest';
import { CASAS_DA_AULA, cicloDoIcone, posicaoDoAviao } from '../src/mesa/clima/aulasAmbiente';

describe('aviõezinhos de papel', () => {
  it('voam em volta da mesa, acima do tabuleiro, e o nariz aponta para onde vão', () => {
    for (let i = 0; i < 5; i++) {
      for (let t = 0; t < 40; t += 3.7) {
        const p = posicaoDoAviao(i, t);
        expect(p.y).toBeGreaterThan(1);
        expect(Math.hypot(p.x, p.z)).toBeGreaterThan(3.5);
        // A direção do nariz bate com o deslocamento um instante depois.
        const depois = posicaoDoAviao(i, t + 0.05);
        const rumo = Math.atan2(depois.x - p.x, depois.z - p.z);
        const diferenca = Math.abs(Math.atan2(Math.sin(rumo - p.giro), Math.cos(rumo - p.giro)));
        expect(diferenca).toBeLessThan(0.15);
      }
    }
  });

  it('cada avião tem um caminho diferente', () => {
    expect(posicaoDoAviao(0, 5).x).not.toBeCloseTo(posicaoDoAviao(1, 5).x);
  });
});

describe('ícones escolares', () => {
  it('o progresso vai de 0 a 1 e a cada ciclo sai de uma casa afetada', () => {
    for (let t = 0; t < 30; t += 0.7) {
      const c = cicloDoIcone(2, t);
      expect(c.progresso).toBeGreaterThanOrEqual(0);
      expect(c.progresso).toBeLessThan(1);
      expect(CASAS_DA_AULA).toContain(c.casa);
      expect(c.icone).toBeGreaterThanOrEqual(0);
      expect(c.icone).toBeLessThan(6);
    }
  });

  it('o mesmo ciclo dá sempre a mesma casa e o mesmo ícone', () => {
    expect(cicloDoIcone(1, 4)).toEqual(cicloDoIcone(1, 4));
  });
});
