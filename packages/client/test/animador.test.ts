import { describe, expect, it } from 'vitest';
import { Animador } from '../src/mesa/animador';

describe('Animador', () => {
  it('chama o progresso até 1 e resolve ao terminar', async () => {
    const a = new Animador();
    const vistos: number[] = [];
    let resolvido = false;
    void a.tween(1, (t) => vistos.push(t)).then(() => (resolvido = true));
    a.atualizar(0.5);
    expect(vistos).toEqual([0.5]);
    a.atualizar(0.6);
    await Promise.resolve();
    expect(vistos.at(-1)).toBe(1);
    expect(resolvido).toBe(true);
    expect(a.ocupado).toBe(false);
  });

  it('respeita o atraso antes de começar', () => {
    const a = new Animador();
    const vistos: number[] = [];
    void a.tween(1, (t) => vistos.push(t), 0.5);
    a.atualizar(0.4);
    expect(vistos).toEqual([]);
    a.atualizar(0.3);
    expect(vistos[0]).toBeCloseTo(0.2, 5);
  });

  it('completarTudo leva todos ao estado final e resolve as promessas', async () => {
    const a = new Animador();
    let ultimo = 0;
    const p = a.tween(5, (t) => (ultimo = t));
    a.atualizar(0.1);
    a.completarTudo();
    await p;
    expect(ultimo).toBe(1);
    expect(a.ocupado).toBe(false);
  });
});
