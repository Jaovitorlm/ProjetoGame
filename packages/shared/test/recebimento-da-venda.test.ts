import { describe, expect, it } from 'vitest';
import { eventosDo, jog, ok, partida } from './ajuda';

describe('dinheiro de vender construção e de hipotecar aparece como recebimento', () => {
  it('vender uma casa gera o evento recebeu com o valor e o motivo', () => {
    const s = partida({}, 2, (e) => {
      for (const pos of [6, 8, 9]) e.posses[pos].dono = 'ana';
      e.posses[6].construcoes = 1;
    });
    const r = ok(s, { tipo: 'vender_construcao', jogador: 'ana', pos: 6 });
    const recebeu = eventosDo(r.ev, 'recebeu');
    expect(recebeu).toHaveLength(1);
    expect(recebeu[0]).toMatchObject({ jogador: 'ana', valor: 25, motivo: expect.stringContaining('Luizote de Freitas') });
    expect(jog(r.s, 'ana').dinheiro).toBe(jog(s, 'ana').dinheiro + 25);
  });

  it('hipotecar gera o evento recebeu com a metade do preço', () => {
    const s = partida({}, 2, (e) => { e.posses[6].dono = 'ana'; });
    const r = ok(s, { tipo: 'hipotecar', jogador: 'ana', pos: 6 });
    expect(eventosDo(r.ev, 'recebeu')[0]).toMatchObject({ jogador: 'ana', valor: 50 });
  });
});
