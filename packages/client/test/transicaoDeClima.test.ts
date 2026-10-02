import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight } from 'three';
import { describe, expect, it } from 'vitest';
import { SEGUNDOS_DE_ENTRADA, SEGUNDOS_DE_SAIDA, avancarDesvanecer } from '../src/mesa/clima/clima';
import { Desvanecedor } from '../src/mesa/clima/desvanecer';
import { aberturaDaAsa, posicaoDaBorboleta } from '../src/mesa/clima/diaNormal';

function cena() {
  const grupo = new Group();
  const solido = new MeshBasicMaterial({ color: 0xffffff });
  const translucido = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
  grupo.add(new Mesh(new PlaneGeometry(1, 1), solido), new Mesh(new PlaneGeometry(1, 1), translucido));
  const luz = new PointLight(0xffffff, 3);
  grupo.add(luz);
  return { grupo, solido, translucido, luz };
}

describe('Desvanecedor', () => {
  it('multiplica a opacidade e a intensidade da luz pelo fator, sem o efeito perceber', () => {
    const { grupo, solido, translucido, luz } = cena();
    const d = new Desvanecedor(grupo);
    d.definir(0.5);
    expect(solido.opacity).toBeCloseTo(0.5);
    expect(translucido.opacity).toBeCloseTo(0.4);
    expect(luz.intensity).toBeCloseTo(1.5);
    // O efeito continua escrevendo o valor dele a cada quadro; o fator segue valendo por cima.
    translucido.opacity = 0.6;
    expect(translucido.opacity).toBeCloseTo(0.3);
    d.definir(1);
    expect(translucido.opacity).toBeCloseTo(0.6);
    expect(luz.intensity).toBeCloseTo(3);
  });

  it('só deixa o material transparente enquanto desvanece e devolve o que era depois', () => {
    const { grupo, solido, translucido } = cena();
    const d = new Desvanecedor(grupo);
    d.definir(0.3);
    expect(solido.transparent).toBe(true);
    d.definir(1);
    expect(solido.transparent).toBe(false);
    expect(translucido.transparent).toBe(true);
  });

  it('limita o fator entre 0 e 1', () => {
    const { grupo, solido } = cena();
    const d = new Desvanecedor(grupo);
    d.definir(-2);
    expect(solido.opacity).toBe(0);
    d.definir(5);
    expect(solido.opacity).toBe(1);
  });
});

describe('avancarDesvanecer', () => {
  it('o efeito novo leva a entrada inteira para aparecer e o antigo a saída inteira para sumir', () => {
    const { grupo, solido } = cena();
    const p = { efeito: { grupo, atualizar() {}, dispose() {} }, desvanecedor: new Desvanecedor(grupo), progresso: 0 };
    expect(avancarDesvanecer(p, SEGUNDOS_DE_ENTRADA / 2, true)).toBe(false);
    expect(solido.opacity).toBeGreaterThan(0.2);
    expect(solido.opacity).toBeLessThan(0.8);
    expect(avancarDesvanecer(p, SEGUNDOS_DE_ENTRADA, true)).toBe(true);
    expect(solido.opacity).toBe(1);
    expect(avancarDesvanecer(p, SEGUNDOS_DE_SAIDA / 2, false)).toBe(false);
    expect(avancarDesvanecer(p, SEGUNDOS_DE_SAIDA, false)).toBe(true);
    expect(solido.opacity).toBe(0);
  });
});

describe('borboletas do dia normal', () => {
  it('passeiam perto da mesa, a baixa altura, de frente para onde vão', () => {
    for (let i = 0; i < 5; i++) {
      for (let t = 0; t < 60; t += 4.3) {
        const p = posicaoDaBorboleta(i, t);
        expect(p.y).toBeGreaterThan(0.4);
        expect(p.y).toBeLessThan(2.5);
        expect(Math.hypot(p.x, p.z)).toBeLessThan(6.5);
        const depois = posicaoDaBorboleta(i, t + 0.05);
        const rumo = Math.atan2(depois.x - p.x, depois.z - p.z);
        expect(Math.abs(Math.atan2(Math.sin(rumo - p.giro), Math.cos(rumo - p.giro)))).toBeLessThan(0.01);
      }
    }
  });

  it('as asas batem entre fechadas e abertas', () => {
    let menor = Infinity;
    let maior = 0;
    for (let t = 0; t < 2; t += 0.01) {
      const a = aberturaDaAsa(0, t);
      menor = Math.min(menor, a);
      maior = Math.max(maior, a);
    }
    expect(menor).toBeLessThan(0.3);
    expect(maior).toBeGreaterThan(0.9);
  });
});
