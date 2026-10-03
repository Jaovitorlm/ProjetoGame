import type { EstadoPublico, Evento } from '@bi/shared';
import { describe, expect, it } from 'vitest';
import { comDinheiroAdiantado, variacoesDeDinheiro } from '../src/lib/dinheiro';

const estado = { jogadores: [{ id: 'a', dinheiro: 1000 }, { id: 'b', dinheiro: 500 }] } as unknown as EstadoPublico;

describe('dinheiro adiantado', () => {
  it('o Marco Zero soma os honorários só a quem passou', () => {
    const v = variacoesDeDinheiro({ tipo: 'passou_inicio', jogador: 'a', valor: 200 });
    const novo = comDinheiroAdiantado(estado, v);
    expect(novo.jogadores.map((j) => j.dinheiro)).toEqual([1200, 500]);
  });

  it('aluguel tira de quem paga e põe em quem recebe', () => {
    const v = variacoesDeDinheiro({ tipo: 'pagou', de: 'a', para: 'b', valor: 50, motivo: 'aluguel' });
    expect(comDinheiroAdiantado(estado, v).jogadores.map((j) => j.dinheiro)).toEqual([950, 550]);
  });

  it('pagar ao banco só tira de quem paga', () => {
    const v = variacoesDeDinheiro({ tipo: 'pagou', de: 'b', para: null, valor: 100, motivo: 'IPTU' });
    expect(comDinheiroAdiantado(estado, v).jogadores.map((j) => j.dinheiro)).toEqual([1000, 400]);
  });

  it('compra desconta o preço', () => {
    const v = variacoesDeDinheiro({ tipo: 'comprou', jogador: 'a', pos: 3, preco: 60 });
    expect(comDinheiroAdiantado(estado, v).jogadores[0]!.dinheiro).toBe(940);
  });

  it('eventos sem dinheiro não mudam nada e o estado original não é alterado', () => {
    const ev: Evento = { tipo: 'vez', jogador: 'b' };
    expect(variacoesDeDinheiro(ev)).toEqual([]);
    expect(comDinheiroAdiantado(estado, [])).toBe(estado);
    comDinheiroAdiantado(estado, [['a', 5]]);
    expect(estado.jogadores[0]!.dinheiro).toBe(1000);
  });
});
