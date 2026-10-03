import { describe, expect, it } from 'vitest';
import { LISTA_ESTACOES } from '../src/index';
import { ctxCom, dados, dar, erro, eventosDo, jog, ok, partida } from './ajuda';

describe('rolar e andar', () => {
  it('anda a soma dos dados e gera eventos', () => {
    const { s, ev } = ok(partida(), { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 1)));
    expect(jog(s, 'ana').pos).toBe(3);
    expect(s.ultimosDados).toEqual([2, 1]);
    expect(eventosDo(ev, 'dados')[0]).toMatchObject({ jogador: 'ana', dados: [2, 1], dupla: false });
    expect(eventosDo(ev, 'moveu')[0]).toMatchObject({ de: 0, para: 3, passos: 3 });
    expect(s.fase).toBe('decisao_compra');
    expect(s.compraPendente).toEqual({ pos: 3, preco: 60 });
  });

  it('só quem tem a vez rola, e só na fase certa', () => {
    const s = partida();
    expect(erro(s, { tipo: 'rolar', jogador: 'beto' })).toMatch(/Não é a sua vez/);
    const depois = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(6, 4))).s;
    expect(depois.fase).toBe('pos_rolagem');
    expect(erro(depois, { tipo: 'rolar', jogador: 'ana' })).toMatch(/Agora não dá/);
    expect(erro(s, { tipo: 'rolar', jogador: 'zé' })).toMatch(/não encontrado/);
  });

  it('passar pelo Marco Zero paga honorários', () => {
    const s = partida({}, 2, (e) => { jog(e, 'ana').pos = 36; });
    const { s: d, ev } = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(3, 4)));
    expect(jog(d, 'ana').pos).toBe(3);
    expect(eventosDo(ev, 'passou_inicio')[0]).toMatchObject({ valor: 200 });
    expect(jog(d, 'ana').dinheiro).toBe(1700);
  });

  it('parar exatamente no Marco Zero paga um pouco mais (R$ 250)', () => {
    const s = partida({}, 2, (e) => { jog(e, 'ana').pos = 33; });
    const { s: d, ev } = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(3, 4)));
    expect(jog(d, 'ana').pos).toBe(0);
    expect(eventosDo(ev, 'passou_inicio')[0]).toMatchObject({ valor: 250 });
    expect(jog(d, 'ana').dinheiro).toBe(1750);
  });

  it('dupla joga de novo; três duplas seguidas vão para a Cadeia', () => {
    let s = partida({}, 2, (e) => { jog(e, 'ana').pos = 10; });
    s = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(5, 5))).s; // Parque do Sabiá
    expect(s.fase).toBe('rolar');
    expect(jog(s, 'ana').duplasSeguidas).toBe(1);
    const iAulas = LISTA_ESTACOES.indexOf('aulas');
    s = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom([...dados(1, 1), iAulas])).s; // Previsão do Tempo
    expect(s.fase).toBe('rolar');
    const r = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 2)));
    expect(jog(r.s, 'ana').pos).toBe(10);
    expect(jog(r.s, 'ana').naCadeia).toBe(true);
    expect(eventosDo(r.ev, 'cadeia_entrou')).toHaveLength(1);
    expect(r.s.fase).toBe('pos_rolagem');
  });

  it('encerrar a vez passa para o próximo e reinicia o cronômetro', () => {
    let s = ok(partida(), { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(6, 4))).s;
    expect(erro(s, { tipo: 'encerrar_vez', jogador: 'beto' })).toMatch(/Não é a sua vez/);
    const r = ok(s, { tipo: 'encerrar_vez', jogador: 'ana' }, ctxCom([], 2_000_000));
    s = r.s;
    expect(s.vez).toBe(1);
    expect(s.fase).toBe('rolar');
    expect(eventosDo(r.ev, 'vez')[0]).toMatchObject({ jogador: 'beto' });
    expect(s.prazoTurno).toBe(2_000_000 + s.regras.segundosTurno * 1000);
  });
});

describe('casas especiais', () => {
  it('IPTU cobra 200 do banco', () => {
    const { s } = ok(partida(), { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(1, 3)));
    expect(jog(s, 'ana').dinheiro).toBe(1300);
  });

  it('Camaru paga 200, ou 400 no Tempo do Camaru', () => {
    const base = partida({}, 2, (e) => { jog(e, 'ana').pos = 32; });
    expect(jog(ok(base, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 4))).s, 'ana').dinheiro).toBe(1700);
    const festa = partida({}, 2, (e) => { jog(e, 'ana').pos = 32; e.estacao = 'camaru'; });
    expect(jog(ok(festa, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 4))).s, 'ana').dinheiro).toBe(1900);
  });

  it('Previsão do Tempo gira a roleta e troca a estação', () => {
    const iSeco = LISTA_ESTACOES.indexOf('seco');
    const { s, ev } = ok(partida(), { tipo: 'rolar', jogador: 'ana' }, ctxCom([...dados(3, 4), iSeco]));
    expect(jog(s, 'ana').pos).toBe(7);
    expect(eventosDo(ev, 'roleta')[0]).toMatchObject({ resultado: 'seco', anterior: 'aulas' });
    expect(eventosDo(ev, 'estacao')[0]).toMatchObject({ estacao: 'seco' });
    expect(s.estacao).toBe('seco');
  });

  it('roleta na mesma estação não gera troca', () => {
    const iAulas = LISTA_ESTACOES.indexOf('aulas');
    const { s, ev } = ok(partida(), { tipo: 'rolar', jogador: 'ana' }, ctxCom([...dados(3, 4), iAulas]));
    expect(s.estacao).toBe('aulas');
    expect(eventosDo(ev, 'estacao')).toHaveLength(0);
  });

  it('Vá para a Cadeia leva direto, sem honorários', () => {
    const s = partida({}, 2, (e) => { jog(e, 'ana').pos = 25; });
    const { s: d, ev } = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 3)));
    expect(jog(d, 'ana')).toMatchObject({ pos: 10, naCadeia: true, dinheiro: 1500 });
    expect(eventosDo(ev, 'moveu')[1]).toMatchObject({ para: 10, direto: true });
  });
});

describe('Cadeia', () => {
  const preso = (ajuste?: (s: ReturnType<typeof partida>) => void) =>
    partida({}, 2, (e) => { Object.assign(jog(e, 'ana'), { pos: 10, naCadeia: true }); ajuste?.(e); });

  it('pagar fiança libera e depois rola normalmente', () => {
    let s = ok(preso(), { tipo: 'pagar_fianca', jogador: 'ana' }).s;
    expect(jog(s, 'ana')).toMatchObject({ naCadeia: false, dinheiro: 1450 });
    expect(s.fase).toBe('rolar');
    s = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 3))).s;
    expect(jog(s, 'ana').pos).toBe(15);
  });

  it('Habeas Corpus libera e volta para o baralho', () => {
    const s = preso((e) => { e.cartasGuardadas.ana = ['habeas_corpus']; e.baralho = e.baralho.filter((c) => c !== 'habeas_corpus'); });
    const { s: d, ev } = ok(s, { tipo: 'usar_habeas_corpus', jogador: 'ana' });
    expect(jog(d, 'ana').naCadeia).toBe(false);
    expect(d.cartasGuardadas.ana).toEqual([]);
    expect(d.baralho).toContain('habeas_corpus');
    expect(eventosDo(ev, 'cadeia_saiu')[0].como).toBe('habeas_corpus');
    expect(erro(preso(), { tipo: 'usar_habeas_corpus', jogador: 'ana' })).toMatch(/não tem a carta/);
  });

  it('tirar dupla sai e anda, sem jogar de novo', () => {
    const { s } = ok(preso(), { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(4, 4)));
    expect(jog(s, 'ana')).toMatchObject({ naCadeia: false, pos: 18 });
    expect(s.fase).toBe('decisao_compra');
    const d = ok(s, { tipo: 'comprar', jogador: 'ana' }).s;
    expect(d.fase).toBe('pos_rolagem');
  });

  it('sem dupla continua preso; na terceira tentativa paga 50 e anda', () => {
    let s = preso();
    s = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(1, 2))).s;
    expect(jog(s, 'ana')).toMatchObject({ naCadeia: true, tentativasCadeia: 1, pos: 10 });
    expect(s.fase).toBe('pos_rolagem');
    s.fase = 'rolar';
    s = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(1, 2))).s;
    s.fase = 'rolar';
    const r = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(6, 4)));
    expect(jog(r.s, 'ana')).toMatchObject({ naCadeia: false, pos: 20, dinheiro: 1450 });
    expect(eventosDo(r.ev, 'cadeia_saiu')[0].como).toBe('terceira_tentativa');
  });

  it('terceira tentativa sem dinheiro vira dívida; depois de pagar, sai e anda', () => {
    let s = preso((e) => { jog(e, 'ana').tentativasCadeia = 2; jog(e, 'ana').dinheiro = 20; dar(e, 'ana', 6); });
    s = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(6, 4))).s;
    expect(s.fase).toBe('divida');
    s = ok(s, { tipo: 'hipotecar', jogador: 'ana', pos: 6 }).s;
    s = ok(s, { tipo: 'pagar_divida', jogador: 'ana' }).s;
    expect(jog(s, 'ana')).toMatchObject({ naCadeia: false, pos: 20, dinheiro: 20 });
    expect(s.fase).toBe('pos_rolagem');
  });
});

describe('perder a vez', () => {
  it('quem tem perderVezes é pulado', () => {
    let s = partida({}, 3, (e) => { jog(e, 'beto').perderVezes = 1; });
    s = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(6, 4))).s;
    const r = ok(s, { tipo: 'encerrar_vez', jogador: 'ana' });
    expect(eventosDo(r.ev, 'perdeu_vez')[0]).toMatchObject({ jogador: 'beto' });
    expect(r.s.jogadores[r.s.vez].id).toBe('caio');
    expect(jog(r.s, 'beto').perderVezes).toBe(0);
  });
});
