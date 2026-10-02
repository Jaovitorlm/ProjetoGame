import { describe, expect, it } from 'vitest';
import { gerarTerraRachada } from '../src/mesa/clima/terraRachada';

const LADO = 128;

function brilho(pixels: Uint8ClampedArray, x: number, y: number): number {
  const i = (y * LADO + x) * 4;
  return pixels[i] + pixels[i + 1] + pixels[i + 2];
}

describe('terra rachada', () => {
  const pixels = gerarTerraRachada(LADO, 4, 7);

  it('é opaca e tem o tamanho certo', () => {
    expect(pixels).toHaveLength(LADO * LADO * 4);
    for (let i = 3; i < pixels.length; i += 4) expect(pixels[i]).toBe(255);
  });

  it('a mesma semente dá a mesma terra, e outra semente dá outra', () => {
    expect(Array.from(gerarTerraRachada(LADO, 4, 7).slice(0, 64))).toEqual(Array.from(pixels.slice(0, 64)));
    expect(Array.from(gerarTerraRachada(LADO, 4, 8).slice(0, 4000))).not.toEqual(Array.from(pixels.slice(0, 4000)));
  });

  it('tem rachaduras bem escuras entre placas mais claras', () => {
    let menor = Infinity;
    let maior = 0;
    for (let y = 0; y < LADO; y++) {
      for (let x = 0; x < LADO; x++) {
        const b = brilho(pixels, x, y);
        menor = Math.min(menor, b);
        maior = Math.max(maior, b);
      }
    }
    expect(menor).toBeLessThan(120);
    expect(maior).toBeGreaterThan(380);
  });

  it('se repete sem emenda: as bordas opostas têm o mesmo tipo de pixel', () => {
    // Sem emenda não pode haver salto grande entre a última coluna e a primeira, em média.
    let saltoDaBorda = 0;
    let saltoNormal = 0;
    for (let y = 0; y < LADO; y++) {
      saltoDaBorda += Math.abs(brilho(pixels, LADO - 1, y) - brilho(pixels, 0, y));
      saltoNormal += Math.abs(brilho(pixels, 63, y) - brilho(pixels, 64, y));
    }
    expect(saltoDaBorda).toBeLessThan(saltoNormal * 1.6 + 200);
  });
});
