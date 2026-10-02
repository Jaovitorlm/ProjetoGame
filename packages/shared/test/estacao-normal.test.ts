import { describe, expect, it } from 'vitest';
import { ESTACOES, LISTA_ESTACOES, TABULEIRO, calcularAluguel, seloEstacao } from '../src/index';
import { ctxCom, dados, dar, eventosDo, jog, ok, partida } from './ajuda';

describe('dia normal', () => {
  it('é uma estação sem efeito em nenhuma casa', () => {
    const s = partida({}, 2, (e) => { e.estacao = 'normal'; });
    for (const casa of TABULEIRO) expect(seloEstacao(s, casa.pos)).toBeNull();
    dar(s, 'beto', 1);
    expect(calcularAluguel(s, 1, 7)).toBe(2);
    expect(ESTACOES.normal.nome).toBe('Dia normal');
  });

  it('entra na roleta como uma das opções, e volta o jogo ao normal', () => {
    expect(LISTA_ESTACOES).toContain('normal');
    expect(LISTA_ESTACOES).toHaveLength(5);
    const iNormal = LISTA_ESTACOES.indexOf('normal');
    const { s, ev } = ok(partida(), { tipo: 'rolar', jogador: 'ana' }, ctxCom([...dados(3, 4), iNormal]));
    expect(jog(s, 'ana').pos).toBe(7);
    expect(eventosDo(ev, 'roleta')[0]).toMatchObject({ resultado: 'normal', anterior: 'aulas' });
    expect(s.estacao).toBe('normal');
  });
});
