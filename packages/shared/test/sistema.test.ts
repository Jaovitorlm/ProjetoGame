import { describe, expect, it } from 'vitest';
import { acoesDisponiveis, aplicarAcao, visaoPrivada, visaoPublica } from '../src/index';
import { cartaNoTopo, ctxCom, dados, eventosDo, jog, ok, partida } from './ajuda';

describe('tempo esgotado', () => {
  it('na fase de rolar, rola sozinho', () => {
    const { s, ev } = ok(partida(), { tipo: 'tempo_esgotado' }, ctxCom(dados(6, 4)));
    expect(eventosDo(ev, 'dados')).toHaveLength(1);
    expect(jog(s, 'ana').pos).toBe(10);
  });

  it('na decisão de compra, recusa', () => {
    const s = ok(partida(), { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(1, 2))).s;
    const r = ok(s, { tipo: 'tempo_esgotado' });
    expect(r.s.posses[3].dono).toBeNull();
    expect(r.s.fase).toBe('pos_rolagem');
  });

  it('no leilão, quem não é o líder desiste', () => {
    let s = ok(partida({ leilaoObrigatorio: true }, 3), { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(1, 2))).s;
    s = ok(s, { tipo: 'recusar_compra', jogador: 'ana' }).s;
    s = ok(s, { tipo: 'lance', jogador: 'caio', valor: 40 }).s;
    const r = ok(s, { tipo: 'tempo_esgotado' });
    expect(r.s.posses[3].dono).toBe('caio');
    expect(r.s.fase).toBe('pos_rolagem');
  });

  it('na votação, quem não votou aprova', () => {
    let s = partida({}, 3, (e) => cartaNoTopo(e, 'desafio'));
    s = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(1, 1))).s;
    s = ok(s, { tipo: 'votar', jogador: 'beto', aprovar: false }).s;
    expect(jog(ok(s, { tipo: 'tempo_esgotado' }).s, 'ana').dinheiro).toBe(1600);
  });

  it('no pós-rolagem, encerra a vez', () => {
    const s = ok(partida(), { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(6, 4))).s;
    expect(ok(s, { tipo: 'tempo_esgotado' }).s.vez).toBe(1);
  });

  it('na dívida, vende e hipoteca o necessário e paga', () => {
    let s = partida({}, 2, (e) => {
      e.posses[6].dono = 'beto';
      for (const pos of [21, 23, 24]) e.posses[pos].dono = 'ana';
      e.posses[21].construcoes = 1;
      e.posses[12].dono = 'ana';
      jog(e, 'ana').dinheiro = 0;
    });
    s = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 4))).s;
    expect(s.fase).toBe('divida');
    const r = ok(s, { tipo: 'tempo_esgotado' });
    expect(r.s.posses[21].construcoes).toBe(0);
    expect(jog(r.s, 'ana').dinheiro).toBe(75 - 6);
    expect(r.s.posses[12].hipotecada).toBe(false);
    expect(r.s.fase).toBe('pos_rolagem');
  });

  it('na dívida impagável, declara falência', () => {
    let s = partida({}, 3, (e) => { e.posses[6].dono = 'beto'; jog(e, 'ana').dinheiro = 0; });
    s = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 4))).s;
    const r = ok(s, { tipo: 'tempo_esgotado' });
    expect(jog(r.s, 'ana').falido).toBe(true);
  });
});

describe('fim por tempo', () => {
  it('verificar_fim só encerra depois do limite', () => {
    const s = partida({ minutosLimite: 60 });
    const cedo = aplicarAcao(s, { tipo: 'verificar_fim' }, ctxCom([], s.inicio + 59 * 60_000));
    expect(cedo.ok && cedo.estado).toBe(s);
    const tarde = ok(s, { tipo: 'verificar_fim' }, ctxCom([], s.inicio + 60 * 60_000));
    expect(tarde.s.fase).toBe('fim');
    expect(eventosDo(tarde.ev, 'fim')[0].motivo).toMatch(/tempo/);
  });

  it('vence o maior patrimônio', () => {
    const s = partida({ minutosLimite: 1 }, 2, (e) => { e.posses[39].dono = 'beto'; });
    const r = ok(s, { tipo: 'verificar_fim' }, ctxCom([], s.inicio + 60_000));
    expect(r.s.vencedor).toBe('beto');
    expect(eventosDo(r.ev, 'fim')[0].patrimonios).toEqual({ ana: 1500, beto: 1900 });
  });

  it('sem limite, nunca acaba por tempo', () => {
    const s = partida({ minutosLimite: 0 });
    const r = aplicarAcao(s, { tipo: 'verificar_fim' }, ctxCom([], s.inicio + 10 ** 9));
    expect(r.ok && r.estado.fase).toBe('rolar');
  });
});

describe('visões', () => {
  it('visão pública esconde baralho, cartas e propostas', () => {
    const s = partida({}, 2, (e) => { e.cartasGuardadas.ana = ['habeas_corpus']; });
    const pub = visaoPublica(s);
    expect(pub).not.toHaveProperty('baralho');
    expect(pub).not.toHaveProperty('cartasGuardadas');
    expect(pub).not.toHaveProperty('propostas');
    expect(pub.qtdCartasGuardadas).toEqual({ ana: 1, beto: 0 });
  });

  it('visão privada só mostra o que é do jogador', () => {
    let s = partida({}, 3, (e) => { e.cartasGuardadas.ana = ['habeas_corpus']; });
    const oferta = { dinheiro: 10, posses: [], habeasCorpus: 0 };
    const vazia = { dinheiro: 0, posses: [], habeasCorpus: 0 };
    s = ok(s, { tipo: 'propor_troca', jogador: 'beto', para: 'caio', oferece: oferta, pede: vazia }).s;
    expect(visaoPrivada(s, 'ana')).toEqual({ jogador: 'ana', cartasGuardadas: ['habeas_corpus'], propostas: [] });
    expect(visaoPrivada(s, 'caio').propostas).toHaveLength(1);
  });
});

describe('acoesDisponiveis', () => {
  it('na vez de rolar', () => {
    const s = partida();
    expect(acoesDisponiveis(s, 'ana')).toEqual(['rolar', 'propor_troca']);
    expect(acoesDisponiveis(s, 'beto')).toEqual(['propor_troca']);
  });

  it('preso, com Habeas Corpus, pelo estado público', () => {
    const s = partida({}, 2, (e) => {
      Object.assign(jog(e, 'ana'), { naCadeia: true, pos: 10 });
      e.cartasGuardadas.ana = ['habeas_corpus'];
    });
    expect(acoesDisponiveis(visaoPublica(s), 'ana')).toEqual(['rolar', 'pagar_fianca', 'usar_habeas_corpus', 'propor_troca']);
  });

  it('na decisão de compra, no pós-rolagem e com propostas', () => {
    let s = ok(partida({}, 2, (e) => { e.posses[12].dono = 'ana'; }), { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(1, 2))).s;
    expect(acoesDisponiveis(s, 'ana')).toEqual(['comprar', 'recusar_compra', 'propor_troca']);
    s = ok(s, { tipo: 'comprar', jogador: 'ana' }).s;
    expect(acoesDisponiveis(s, 'ana')).toEqual(['encerrar_vez', 'hipotecar', 'propor_troca']);
    s = ok(s, { tipo: 'propor_troca', jogador: 'beto', para: 'ana', oferece: { dinheiro: 1, posses: [], habeasCorpus: 0 }, pede: { dinheiro: 0, posses: [3], habeasCorpus: 0 } }).s;
    expect(acoesDisponiveis(s, 'ana')).toContain('aceitar_troca');
    expect(acoesDisponiveis(s, 'beto')).toContain('cancelar_troca');
    expect(acoesDisponiveis(visaoPublica(s), 'ana')).not.toContain('aceitar_troca');
  });

  it('no leilão e na dívida', () => {
    let s = ok(partida({ leilaoObrigatorio: true }), { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(1, 2))).s;
    s = ok(s, { tipo: 'recusar_compra', jogador: 'ana' }).s;
    expect(acoesDisponiveis(s, 'beto')).toEqual(['lance', 'desistir_leilao']);
    const d = ok(partida({}, 2, (e) => { e.posses[6].dono = 'beto'; jog(e, 'ana').dinheiro = 0; }), { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 4))).s;
    expect(acoesDisponiveis(d, 'ana')).toEqual(['declarar_falencia', 'propor_troca']);
    expect(acoesDisponiveis(d, 'beto')).toEqual(['propor_troca']);
  });
});
