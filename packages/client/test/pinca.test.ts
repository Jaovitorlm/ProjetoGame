import { describe, expect, it } from 'vitest';
import { fatorDeDistancia } from '../src/mesa/camera';
import { centroDepoisDoGesto, diferencaAngular, limitarCentro } from '../src/mesa/pinca';

describe('zoom no ponto entre os dedos', () => {
  const base = { centro: { x: 0, z: 0 }, giro: 0, zoomAntes: 0.5, zoomDepois: 0.5 };

  it('sem mudar o zoom nem andar os dedos, o centro não muda', () => {
    const c = centroDepoisDoGesto({ ...base, pontoAntes: { x: 2, z: 1 }, pontoDepois: { x: 2, z: 1 } });
    expect(c.x).toBeCloseTo(0, 9);
    expect(c.z).toBeCloseTo(0, 9);
  });

  it('aproximando, o centro anda em direção ao ponto sob os dedos (e não para o meio da mesa)', () => {
    const c = centroDepoisDoGesto({ ...base, zoomDepois: 1, pontoAntes: { x: 3, z: 0 }, pontoDepois: { x: 3, z: 0 } });
    expect(c.x).toBeGreaterThan(0);
    expect(c.x).toBeLessThan(3);
  });

  it('o ponto sob os dedos fica no mesmo lugar da tela: a distância dele ao centro encolhe na mesma proporção da câmera', () => {
    const zoomDepois = 1.2;
    const escala = fatorDeDistancia(zoomDepois) / fatorDeDistancia(0.5);
    const centroNovo = centroDepoisDoGesto({ ...base, zoomAntes: 0.5, zoomDepois, giro: 0, pontoAntes: { x: 4, z: -2 }, pontoDepois: { x: 4, z: -2 } });
    // Sem o recuo (giro 0 e zoom alto) o recuo é pequeno: compara as distâncias descontando-o.
    const recuoAntes = Math.max(0, 1 - 0.5) * 5.5 * 0.18;
    const olhandoAntes = { x: 0, z: recuoAntes };
    const olhandoDepois = { x: centroNovo.x, z: centroNovo.z };
    expect(4 - olhandoDepois.x).toBeCloseTo((4 - olhandoAntes.x) * escala, 6);
    expect(-2 - olhandoDepois.z).toBeCloseTo((-2 - olhandoAntes.z) * escala, 6);
  });

  it('arrastar com os dedos leva a mesa junto: o centro anda no sentido contrário ao do dedo', () => {
    const c = centroDepoisDoGesto({ ...base, pontoAntes: { x: 1, z: 0 }, pontoDepois: { x: 0, z: 0 } });
    expect(c.x).toBeGreaterThan(0);
  });
});

describe('limites e giro', () => {
  it('o centro nunca sai do tabuleiro', () => {
    expect(limitarCentro({ x: 9, z: -9 }, 5)).toEqual({ x: 5, z: -5 });
    expect(limitarCentro({ x: 1, z: 2 }, 5)).toEqual({ x: 1, z: 2 });
  });

  it('o giro vai pelo caminho mais curto', () => {
    expect(diferencaAngular(0, Math.PI / 2)).toBeCloseTo(Math.PI / 2, 9);
    expect(diferencaAngular(Math.PI * 0.9, -Math.PI * 0.9)).toBeCloseTo(Math.PI * 0.2, 9);
    expect(diferencaAngular(0.3, 0.3)).toBeCloseTo(0, 9);
  });
});
