import { describe, expect, it } from 'vitest';
import { INCLINACAO_MAXIMA, INCLINACAO_MINIMA, limitarInclinacao, poseDaCamera, type EntradaCamera } from '../src/mesa/camera';

const base: EntradaCamera = { layout: 'pov', aspecto: 0.46, giro: 0, zoom: 0, foco: { x: 0, z: 0 } };

describe('poseDaCamera', () => {
  it('na tela principal olha o tabuleiro de cima, centrado', () => {
    const p = poseDaCamera({ ...base, layout: 'tela', aspecto: 1 });
    expect(p.alvo[0]).toBe(0);
    expect(p.alvo[2]).toBe(0);
    expect(p.posicao[1]).toBeGreaterThan(Math.hypot(p.posicao[0], p.posicao[2]));
  });

  it('no celular em pé a câmera fica atrás da borda de baixo e inclinada', () => {
    const p = poseDaCamera(base);
    expect(p.posicao[2]).toBeGreaterThan(5.5);
    expect(p.posicao[1]).toBeGreaterThan(3);
  });

  it('mudar a altura da tela (barra do navegador) não muda o tamanho do tabuleiro: só o campo de visão vertical', () => {
    const alta = poseDaCamera({ ...base, aspecto: 390 / 700 });
    const baixa = poseDaCamera({ ...base, aspecto: 390 / 640 });
    expect(alta.posicao).toEqual(baixa.posicao);
    expect(alta.fov).not.toBe(baixa.fov);
    // Largura visível à distância do alvo: igual nos dois casos.
    const largura = (p: typeof alta, aspecto: number) =>
      2 * Math.tan((p.fov * Math.PI) / 360) * aspecto * Math.hypot(...p.posicao.map((v, i) => v - p.alvo[i]));
    expect(largura(alta, 390 / 700)).toBeCloseTo(largura(baixa, 390 / 640), 5);
  });

  it('girar a mesa não aproxima nem afasta a câmera', () => {
    const dist = (giro: number) => {
      const p = poseDaCamera({ ...base, giro });
      return Math.hypot(...p.posicao.map((v, i) => v - p.alvo[i]));
    };
    expect(dist(0.7)).toBeCloseTo(dist(0), 5);
    expect(dist(Math.PI / 4)).toBeCloseTo(dist(0), 5);
  });

  it('a inclinação muda a elevação sem mexer na distância, e é limitada', () => {
    const dist = (p: ReturnType<typeof poseDaCamera>) => Math.hypot(...p.posicao.map((v, i) => v - p.alvo[i]));
    const reta = poseDaCamera(base);
    const alta = poseDaCamera({ ...base, inclinacao: 0.3 });
    const baixa = poseDaCamera({ ...base, inclinacao: -0.2 });
    expect(alta.posicao[1]).toBeGreaterThan(reta.posicao[1]);
    expect(baixa.posicao[1]).toBeLessThan(reta.posicao[1]);
    expect(dist(alta)).toBeCloseTo(dist(reta), 5);
    expect(poseDaCamera({ ...base, inclinacao: 5 }).posicao).toEqual(poseDaCamera({ ...base, inclinacao: INCLINACAO_MAXIMA }).posicao);
    expect(limitarInclinacao(-5)).toBe(INCLINACAO_MINIMA);
  });

  it('o zoom chega perto e olha para o foco', () => {
    const longe = poseDaCamera(base);
    const perto = poseDaCamera({ ...base, zoom: 1, foco: { x: 3, z: 4 } });
    const dist = (p: typeof longe) => Math.hypot(...p.posicao.map((v, i) => v - p.alvo[i]));
    expect(dist(perto)).toBeLessThan(dist(longe) * 0.5);
    expect(perto.alvo[0]).toBeCloseTo(3);
    expect(perto.alvo[2]).toBeCloseTo(4);
  });

  it('girar a mesa move a câmera em volta do alvo', () => {
    const a = poseDaCamera(base);
    const b = poseDaCamera({ ...base, giro: Math.PI / 2 });
    expect(b.posicao[0]).not.toBeCloseTo(a.posicao[0]);
    expect(b.alvo[1]).toBe(a.alvo[1]);
  });
});
