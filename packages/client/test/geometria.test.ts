import { describe, expect, it } from 'vitest';
import { CANTO, LADO, casaNoPonto, distribuirPeoes, poseDaCasa, posicaoDoPeao } from '../src/mesa/geometria';

describe('poseDaCasa', () => {
  it('põe o Marco Zero no canto inferior direito e a Cadeia no inferior esquerdo', () => {
    const marco = poseDaCasa(0);
    const cadeia = poseDaCasa(10);
    expect(marco.canto && marco.x > 0 && marco.z > 0).toBe(true);
    expect(cadeia.canto && cadeia.x < 0 && cadeia.z > 0).toBe(true);
  });

  it('segue o sentido horário: a casa 1 fica à esquerda do Marco Zero na borda de baixo', () => {
    const [a, b] = [poseDaCasa(0), poseDaCasa(1)];
    expect(b.z).toBeCloseTo(a.z);
    expect(b.x).toBeLessThan(a.x);
    expect(poseDaCasa(11).x).toBeLessThan(0);
    expect(poseDaCasa(11).z).toBeLessThan(poseDaCasa(10).z);
  });

  it('mantém as 40 casas dentro da borda do tabuleiro, sem repetir lugar', () => {
    const vistos = new Set<string>();
    for (let pos = 0; pos < 40; pos++) {
      const { x, z } = poseDaCasa(pos);
      expect(Math.abs(x)).toBeLessThanOrEqual(LADO / 2 - CANTO / 2 + 1e-9);
      expect(Math.abs(z)).toBeLessThanOrEqual(LADO / 2 - CANTO / 2 + 1e-9);
      vistos.add(`${x.toFixed(3)},${z.toFixed(3)}`);
    }
    expect(vistos.size).toBe(40);
  });

  it('aponta o eixo local -z de cada casa para o centro', () => {
    for (const pos of [1, 14, 25, 37]) {
      const { x, z, giro } = poseDaCasa(pos);
      // O vetor (0, -1) girado em Y por `giro` vira (-sen, -cos).
      const dentro = { x: -Math.sin(giro), z: -Math.cos(giro) };
      expect(dentro.x * -x + dentro.z * -z).toBeGreaterThan(0);
    }
  });
});

describe('distribuirPeoes', () => {
  const j = (id: string, pos: number, falido = false) => ({ id, pos, falido });

  it('numera quem divide a casa pela ordem dos jogadores e ignora falidos', () => {
    const lugares = distribuirPeoes([j('a', 5), j('b', 5), j('c', 9, true), j('d', 5)]);
    expect(lugares.get('a')).toEqual({ pos: 5, indice: 0, total: 3 });
    expect(lugares.get('d')).toEqual({ pos: 5, indice: 2, total: 3 });
    expect(lugares.has('c')).toBe(false);
  });

  it('espalha os peões da mesma casa e deixa o sozinho no centro', () => {
    const lugares = distribuirPeoes([j('a', 5), j('b', 5), j('c', 6)]);
    const [pa, pb, pc] = ['a', 'b', 'c'].map((id) => posicaoDoPeao(lugares.get(id)!));
    expect(Math.hypot(pa.x - pb.x, pa.z - pb.z)).toBeGreaterThan(0.3);
    expect(pc).toEqual({ x: poseDaCasa(6).x, z: poseDaCasa(6).z });
  });
});

describe('casaNoPonto', () => {
  it('acha cada casa pelo seu centro', () => {
    for (let pos = 0; pos < 40; pos++) {
      const { x, z } = poseDaCasa(pos);
      expect(casaNoPonto(x, z)).toBe(pos);
    }
  });

  it('devolve null no centro do tabuleiro e fora dele', () => {
    expect(casaNoPonto(0, 0)).toBeNull();
    expect(casaNoPonto(20, 20)).toBeNull();
  });
});
