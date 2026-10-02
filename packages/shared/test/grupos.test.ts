import { describe, expect, it } from 'vitest';
import { GRUPOS } from '../src/index';

/** Cor sRGB "#rrggbb" em CIELAB (D65): a distância entre duas cores nesse espaço se parece com a diferença que o olho vê. */
function lab(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (v: number) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

function tingir(hex: string, luz: [number, number, number]): string {
  return '#' + [1, 3, 5].map((i, k) => Math.min(255, Math.floor(parseInt(hex.slice(i, i + 2), 16) * luz[k])).toString(16).padStart(2, '0')).join('');
}

function menorDistancia(luz: [number, number, number]): number {
  const cores = Object.values(GRUPOS).map((g) => lab(tingir(g.cor, luz)));
  let menor = Infinity;
  for (let i = 0; i < cores.length; i++) {
    for (let j = i + 1; j < cores.length; j++) {
      menor = Math.min(menor, Math.hypot(cores[i][0] - cores[j][0], cores[i][1] - cores[j][1], cores[i][2] - cores[j][2]));
    }
  }
  return menor;
}

describe('cores dos grupos', () => {
  it('são todas bem diferentes entre si, com luz branca', () => {
    expect(menorDistancia([1, 1, 1])).toBeGreaterThan(45);
  });

  it('continuam diferentes sob a luz alaranjada do tempo seco', () => {
    expect(menorDistancia([1, 0.82, 0.63])).toBeGreaterThan(34);
  });
});
