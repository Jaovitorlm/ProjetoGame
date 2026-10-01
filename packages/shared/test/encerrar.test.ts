import { describe, expect, it } from 'vitest';
import { aplicarAcao, patrimonio } from '../src/index';
import { ctxCom, dar, eventosDo, jog, ok, partida } from './ajuda';

describe('encerrar a partida a pedido', () => {
  it('com 2 jogadores, um só basta, mesmo fora da vez, e vence o maior patrimônio', () => {
    const s = partida({}, 2);
    dar(s, 'beto', 37, 39);
    const { s: fim, ev } = ok(s, { tipo: 'encerrar_partida', jogador: 'beto' });
    expect(fim.fase).toBe('fim');
    expect(fim.vencedor).toBe(patrimonio(fim, 'beto') > patrimonio(fim, 'ana') ? 'beto' : 'ana');
    expect(eventosDo(ev, 'fim')[0].motivo).toContain('Beto encerrou');
  });

  it('com 3 ou mais, espera todos os ativos concordarem', () => {
    let s = partida({}, 3);
    s = ok(s, { tipo: 'encerrar_partida', jogador: 'ana' }).s;
    expect(s.fase).not.toBe('fim');
    expect(s.encerrarPedidos).toEqual(['ana']);
    s = ok(s, { tipo: 'encerrar_partida', jogador: 'beto' }).s;
    expect(s.fase).not.toBe('fim');
    const final = ok(s, { tipo: 'encerrar_partida', jogador: 'caio' });
    expect(final.s.fase).toBe('fim');
    expect(eventosDo(final.ev, 'fim')[0].motivo).toContain('Todos concordaram');
  });

  it('quem já faliu não conta: dois ativos bastam para um encerrar', () => {
    const s = partida({}, 3, (e) => { e.jogadores[2].falido = true; });
    expect(ok(s, { tipo: 'encerrar_partida', jogador: 'ana' }).s.fase).toBe('fim');
  });

  it('pedir duas vezes não muda nada e dá para desistir do pedido', () => {
    let s = partida({}, 3);
    s = ok(s, { tipo: 'encerrar_partida', jogador: 'ana' }).s;
    const repetido = aplicarAcao(s, { tipo: 'encerrar_partida', jogador: 'ana' }, ctxCom());
    expect(repetido.ok && repetido.estado === s).toBe(true);
    s = ok(s, { tipo: 'cancelar_encerrar', jogador: 'ana' }).s;
    expect(s.encerrarPedidos).toEqual([]);
  });

  it('funciona em save antigo sem a lista de pedidos', () => {
    const s = partida({}, 3);
    delete (s as Partial<typeof s>).encerrarPedidos;
    expect(ok(s, { tipo: 'encerrar_partida', jogador: 'ana' }).s.encerrarPedidos).toEqual(['ana']);
    expect(jog(s, 'ana').falido).toBe(false);
  });
});
