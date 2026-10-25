import { describe, expect, it } from 'vitest';
import { desvioDasAmostras } from '../src/lib/relogio';

describe('acerto do relógio com o servidor', () => {
  it('usa a resposta mais rápida e conta metade da viagem', () => {
    const desvio = desvioDasAmostras([
      { enviado: 1000, servidor: 6200, recebido: 1400 },
      { enviado: 2000, servidor: 7050, recebido: 2100 },
      { enviado: 3000, servidor: 8300, recebido: 3600 },
    ]);
    // A segunda voltou em 100 ms: o servidor leu a hora por volta de 2050 do aparelho.
    expect(desvio).toBe(5000);
  });

  it('sem amostras não acerta nada', () => {
    expect(desvioDasAmostras([])).toBeNull();
  });
});
