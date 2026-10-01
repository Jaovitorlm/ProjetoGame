import { describe, expect, it } from 'vitest';
import { poseDaCamera, type EntradaCamera } from '../src/mesa/camera';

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

  it('afasta a câmera quando a tela é mais estreita', () => {
    const larga = poseDaCamera({ ...base, aspecto: 0.8 });
    const estreita = poseDaCamera({ ...base, aspecto: 0.4 });
    expect(estreita.posicao[2]).toBeGreaterThan(larga.posicao[2]);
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
