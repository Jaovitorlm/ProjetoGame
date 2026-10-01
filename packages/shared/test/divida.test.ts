import { describe, expect, it } from 'vitest';
import { cartaNoTopo, ctxCom, dados, erro, eventosDo, jog, ok, partida } from './ajuda';
import type { Regras } from '../src/index';

/** Ana tem pouco dinheiro e cai no Luizote do Beto com 2 casas (aluguel 90). */
function emDivida(regras: Partial<Regras> = {}, n = 2, ajuste?: (s: ReturnType<typeof partida>) => void) {
  const s = partida(regras, n, (e) => {
    for (const pos of [6, 8, 9]) e.posses[pos].dono = 'beto';
    e.posses[6].construcoes = 2;
    jog(e, 'ana').dinheiro = 40;
    ajuste?.(e);
  });
  return ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 4)));
}

describe('dívida', () => {
  it('pagamento maior que o dinheiro abre a fase de dívida, sem dinheiro negativo', () => {
    const { s, ev } = emDivida();
    expect(s.fase).toBe('divida');
    expect(s.divida).toMatchObject({ devedor: 'ana', credores: [{ para: 'beto', valor: 90 }] });
    expect(jog(s, 'ana').dinheiro).toBe(40);
    expect(eventosDo(ev, 'divida')[0]).toMatchObject({ jogador: 'ana', valor: 90 });
    expect(erro(s, { tipo: 'pagar_divida', jogador: 'ana' })).toMatch(/Ainda faltam/);
    expect(erro(s, { tipo: 'pagar_divida', jogador: 'beto' })).toMatch(/Quem está devendo/);
    expect(erro(s, { tipo: 'encerrar_vez', jogador: 'ana' })).toMatch(/dívida/);
  });

  it('hipotecar e pagar volta para o pós-rolagem', () => {
    let s = emDivida({}, 2, (e) => { e.posses[12].dono = 'ana'; }).s;
    s = ok(s, { tipo: 'hipotecar', jogador: 'ana', pos: 12 }).s;
    const r = ok(s, { tipo: 'pagar_divida', jogador: 'ana' });
    expect(jog(r.s, 'ana').dinheiro).toBe(40 + 75 - 90);
    expect(jog(r.s, 'beto').dinheiro).toBe(1590);
    expect(r.s.divida).toBeNull();
    expect(r.s.fase).toBe('pos_rolagem');
  });

  it('dívida depois de dupla volta para rolar', () => {
    const s0 = partida({}, 2, (e) => {
      for (const pos of [6, 8, 9]) e.posses[pos].dono = 'beto';
      e.posses[6].construcoes = 2;
      e.posses[12].dono = 'ana';
      jog(e, 'ana').dinheiro = 40;
    });
    let s = ok(s0, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(3, 3))).s;
    expect(s.fase).toBe('divida');
    s = ok(s, { tipo: 'hipotecar', jogador: 'ana', pos: 12 }).s;
    expect(ok(s, { tipo: 'pagar_divida', jogador: 'ana' }).s.fase).toBe('rolar');
  });

  it('negociar durante a dívida ajuda a pagar', () => {
    let s = emDivida({}, 3, (e) => { e.posses[12].dono = 'ana'; }).s;
    s = ok(s, {
      tipo: 'propor_troca', jogador: 'ana', para: 'caio',
      oferece: { dinheiro: 0, posses: [12], habeasCorpus: 0 }, pede: { dinheiro: 100, posses: [], habeasCorpus: 0 },
    }).s;
    s = ok(s, { tipo: 'aceitar_troca', jogador: 'caio', id: s.propostas[0].id }).s;
    expect(ok(s, { tipo: 'pagar_divida', jogador: 'ana' }).s.fase).toBe('pos_rolagem');
  });
});

describe('falência', () => {
  it('para um jogador: o credor leva dinheiro, posses (com hipoteca) e cartas', () => {
    let s = emDivida({}, 3, (e) => {
      e.posses[12] = { dono: 'ana', construcoes: 0, hipotecada: true };
      e.cartasGuardadas.ana = ['habeas_corpus'];
    }).s;
    const r = ok(s, { tipo: 'declarar_falencia', jogador: 'ana' });
    s = r.s;
    expect(jog(s, 'ana')).toMatchObject({ falido: true, dinheiro: 0 });
    expect(jog(s, 'beto').dinheiro).toBe(1540);
    expect(s.posses[12]).toEqual({ dono: 'beto', construcoes: 0, hipotecada: true });
    expect(s.cartasGuardadas.beto).toEqual(['habeas_corpus']);
    expect(eventosDo(r.ev, 'falencia')[0]).toMatchObject({ jogador: 'ana', credor: 'beto' });
    expect(s.jogadores[s.vez].id).toBe('beto');
    expect(s.fase).toBe('rolar');
    expect(erro(s, { tipo: 'propor_troca', jogador: 'ana', para: 'beto', oferece: { dinheiro: 0, posses: [], habeasCorpus: 0 }, pede: { dinheiro: 1, posses: [], habeasCorpus: 0 } })).toMatch(/faliu/);
  });

  it('para o banco: posses voltam sem dono e sem construções', () => {
    const s0 = partida({}, 3, (e) => {
      for (const pos of [6, 8, 9]) e.posses[pos].dono = 'ana';
      e.posses[6].construcoes = 1;
      e.posses[12] = { dono: 'ana', construcoes: 0, hipotecada: true };
      jog(e, 'ana').dinheiro = 100;
      jog(e, 'ana').pos = 1;
    });
    let s = ok(s0, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(1, 2))).s; // IPTU
    expect(s.fase).toBe('divida');
    expect(s.divida!.credores).toEqual([{ para: null, valor: 200 }]);
    s = ok(s, { tipo: 'declarar_falencia', jogador: 'ana' }).s;
    for (const pos of [6, 8, 9, 12]) expect(s.posses[pos]).toEqual({ dono: null, construcoes: 0, hipotecada: false });
    expect(s.fase).toBe('rolar');
  });

  it('com fim na primeira falência, a partida acaba e vence o maior patrimônio', () => {
    const r = ok(emDivida({ fimNaPrimeiraFalencia: true }, 3, (e) => { jog(e, 'caio').dinheiro = 5000; }).s,
      { tipo: 'declarar_falencia', jogador: 'ana' });
    expect(r.s.fase).toBe('fim');
    expect(r.s.vencedor).toBe('caio');
    const fim = eventosDo(r.ev, 'fim')[0];
    expect(fim.patrimonios.caio).toBe(5000);
    expect(fim.patrimonios.ana).toBe(0);
    expect(r.s.prazoTurno).toBeNull();
  });

  it('vários credores (rodada de chope): dinheiro dividido e posses voltam ao banco', () => {
    const s0 = partida({}, 3, (e) => {
      cartaNoTopo(e, 'chope');
      jog(e, 'ana').dinheiro = 30;
      e.posses[12].dono = 'ana';
    });
    let s = ok(s0, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(1, 1))).s;
    expect(s.divida!.credores).toEqual([{ para: 'beto', valor: 20 }, { para: 'caio', valor: 20 }]);
    s = ok(s, { tipo: 'declarar_falencia', jogador: 'ana' }).s;
    expect(jog(s, 'beto').dinheiro).toBe(1520);
    expect(jog(s, 'caio').dinheiro).toBe(1510);
    expect(s.posses[12].dono).toBeNull();
  });

  it('com 2 jogadores, a falência encerra a partida', () => {
    const r = ok(emDivida().s, { tipo: 'declarar_falencia', jogador: 'ana' });
    expect(r.s.fase).toBe('fim');
    expect(r.s.vencedor).toBe('beto');
  });
});
