import { describe, expect, it } from 'vitest';
import { ctxCom, dados, erro, eventosDo, jog, ok, partida } from './ajuda';
import type { Regras } from '../src/index';

/** Ana rola 1 e 2 e cai em Tapuirama (R$ 60), sem dono. */
function naCompra(regras: Partial<Regras> = {}, n = 2, ajuste?: (s: ReturnType<typeof partida>) => void) {
  return ok(partida(regras, n, ajuste), { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(1, 2))).s;
}

describe('compra', () => {
  it('comprar paga o preço e vira dono', () => {
    const { s, ev } = ok(naCompra(), { tipo: 'comprar', jogador: 'ana' });
    expect(s.posses[3].dono).toBe('ana');
    expect(jog(s, 'ana').dinheiro).toBe(1440);
    expect(eventosDo(ev, 'comprou')[0]).toMatchObject({ pos: 3, preco: 60 });
    expect(s.fase).toBe('pos_rolagem');
    expect(s.compraPendente).toBeNull();
  });

  it('sem dinheiro não compra', () => {
    const s = naCompra({}, 2, (e) => { jog(e, 'ana').dinheiro = 10; });
    expect(erro(s, { tipo: 'comprar', jogador: 'ana' })).toMatch(/Dinheiro insuficiente/);
  });

  it('só quem caiu decide', () => {
    expect(erro(naCompra(), { tipo: 'comprar', jogador: 'beto' })).toMatch(/Não é a sua vez/);
  });

  it('recusar sem leilão obrigatório só segue a vez', () => {
    const { s } = ok(naCompra(), { tipo: 'recusar_compra', jogador: 'ana' });
    expect(s.fase).toBe('pos_rolagem');
    expect(s.posses[3].dono).toBeNull();
  });
});

describe('leilão', () => {
  it('recusar abre leilão com todos; quem não é da vez também dá lance', () => {
    let s = ok(naCompra({ leilaoObrigatorio: true }, 3), { tipo: 'recusar_compra', jogador: 'ana' }).s;
    expect(s.fase).toBe('leilao');
    expect(s.leilao).toMatchObject({ pos: 3, lanceAtual: 0, lider: null, ativos: ['ana', 'beto', 'caio'] });
    s = ok(s, { tipo: 'lance', jogador: 'caio', valor: 20 }).s;
    expect(erro(s, { tipo: 'lance', jogador: 'beto', valor: 20 })).toMatch(/maior que/);
    expect(erro(s, { tipo: 'lance', jogador: 'beto', valor: 5000 })).toMatch(/só tem/);
    expect(erro(s, { tipo: 'desistir_leilao', jogador: 'caio' })).toMatch(/maior lance/);
    s = ok(s, { tipo: 'lance', jogador: 'beto', valor: 30 }).s;
    s = ok(s, { tipo: 'desistir_leilao', jogador: 'ana' }).s;
    expect(erro(s, { tipo: 'lance', jogador: 'ana', valor: 100 })).toMatch(/já saiu/);
    const r = ok(s, { tipo: 'desistir_leilao', jogador: 'caio' });
    expect(r.s.posses[3].dono).toBe('beto');
    expect(jog(r.s, 'beto').dinheiro).toBe(1470);
    expect(eventosDo(r.ev, 'leilao_fim')[0]).toMatchObject({ vencedor: 'beto', valor: 30 });
    expect(r.s.fase).toBe('pos_rolagem');
    expect(r.s.vez).toBe(0);
  });

  it('todos desistem sem lance: casa continua sem dono', () => {
    let s = ok(naCompra({ leilaoObrigatorio: true }), { tipo: 'recusar_compra', jogador: 'ana' }).s;
    s = ok(s, { tipo: 'desistir_leilao', jogador: 'ana' }).s;
    s = ok(s, { tipo: 'desistir_leilao', jogador: 'beto' }).s;
    expect(s.posses[3].dono).toBeNull();
    expect(s.fase).toBe('pos_rolagem');
  });

  it('lance-fantasma do banco fica entre 50% e 80% do preço', () => {
    const s0 = naCompra({ leilaoObrigatorio: true, lanceFantasma: true });
    const min = ok(s0, { tipo: 'recusar_compra', jogador: 'ana' }, ctxCom([0]));
    expect(min.s.leilao).toMatchObject({ lanceAtual: 30, lider: 'banco' });
    expect(eventosDo(min.ev, 'leilao_inicio')[0].lanceFantasma).toBe(30);
    const max = ok(s0, { tipo: 'recusar_compra', jogador: 'ana' }, ctxCom([30]));
    expect(max.s.leilao!.lanceAtual).toBe(48);
  });

  it('se ninguém cobre o fantasma, o banco segura a casa', () => {
    let s = ok(naCompra({ leilaoObrigatorio: true, lanceFantasma: true }), { tipo: 'recusar_compra', jogador: 'ana' }, ctxCom([10])).s;
    s = ok(s, { tipo: 'desistir_leilao', jogador: 'ana' }).s;
    const r = ok(s, { tipo: 'desistir_leilao', jogador: 'beto' });
    expect(r.s.posses[3].dono).toBeNull();
    expect(eventosDo(r.ev, 'leilao_fim')[0]).toMatchObject({ vencedor: null });
  });

  it('cobrir o fantasma e os outros desistirem arremata', () => {
    let s = ok(naCompra({ leilaoObrigatorio: true, lanceFantasma: true }), { tipo: 'recusar_compra', jogador: 'ana' }, ctxCom([10])).s;
    expect(s.leilao!.lanceAtual).toBe(36);
    s = ok(s, { tipo: 'lance', jogador: 'beto', valor: 37 }).s;
    const r = ok(s, { tipo: 'desistir_leilao', jogador: 'ana' });
    expect(r.s.posses[3].dono).toBe('beto');
  });
});

describe('construção', () => {
  const comGrupo = (regras: Partial<Regras> = {}) => partida(regras, 2, (e) => {
    for (const pos of [6, 8, 9]) e.posses[pos].dono = 'ana';
  });

  it('exige o grupo completo', () => {
    const s = partida({}, 2, (e) => { e.posses[6].dono = 'ana'; });
    expect(erro(s, { tipo: 'construir', jogador: 'ana', pos: 6 })).toMatch(/grupo Zona Oeste inteiro/);
  });

  it('constrói, cobra e gera evento; só na própria vez', () => {
    const { s, ev } = ok(comGrupo(), { tipo: 'construir', jogador: 'ana', pos: 6 });
    expect(s.posses[6].construcoes).toBe(1);
    expect(jog(s, 'ana').dinheiro).toBe(1450);
    expect(eventosDo(ev, 'construiu')[0]).toMatchObject({ pos: 6, construcoes: 1 });
    const outro = comGrupo();
    outro.vez = 1;
    expect(erro(outro, { tipo: 'construir', jogador: 'ana', pos: 6 })).toMatch(/Não é a sua vez/);
  });

  it('construção por igual dentro do grupo', () => {
    let s = ok(comGrupo({ construcaoPorIgual: true }), { tipo: 'construir', jogador: 'ana', pos: 6 }).s;
    expect(erro(s, { tipo: 'construir', jogador: 'ana', pos: 6 })).toMatch(/por igual/);
    s = ok(s, { tipo: 'construir', jogador: 'ana', pos: 8 }).s;
    expect(erro(s, { tipo: 'vender_construcao', jogador: 'ana', pos: 9 })).toMatch(/não tem construção/);
    s = ok(s, { tipo: 'construir', jogador: 'ana', pos: 9 }).s;
    s = ok(s, { tipo: 'construir', jogador: 'ana', pos: 9 }).s;
    expect(erro(s, { tipo: 'vender_construcao', jogador: 'ana', pos: 6 })).toMatch(/Venda por igual/);
  });

  it('condomínio depois de 3 casas com a regra; vender volta para 3', () => {
    const s = comGrupo({ condominioCom3Casas: true });
    s.posses[6].construcoes = 3;
    const r = ok(s, { tipo: 'construir', jogador: 'ana', pos: 6 });
    expect(r.s.posses[6].construcoes).toBe(5);
    expect(erro(r.s, { tipo: 'construir', jogador: 'ana', pos: 6 })).toMatch(/condomínio/);
    const v = ok(r.s, { tipo: 'vender_construcao', jogador: 'ana', pos: 6 });
    expect(v.s.posses[6].construcoes).toBe(3);
    expect(jog(v.s, 'ana').dinheiro).toBe(1450 + 25);
  });

  it('sem a regra, condomínio só depois de 4 casas e vender volta para 4', () => {
    const s = comGrupo();
    s.posses[6].construcoes = 3;
    const r = ok(s, { tipo: 'construir', jogador: 'ana', pos: 6 });
    expect(r.s.posses[6].construcoes).toBe(4);
    const c = ok(r.s, { tipo: 'construir', jogador: 'ana', pos: 6 });
    expect(c.s.posses[6].construcoes).toBe(5);
    expect(ok(c.s, { tipo: 'vender_construcao', jogador: 'ana', pos: 6 }).s.posses[6].construcoes).toBe(4);
  });

  it('Rondon Pacheco não aceita construção nas chuvas', () => {
    const s = partida({}, 2, (e) => { for (const pos of [31, 32, 34]) e.posses[pos].dono = 'ana'; e.estacao = 'chuvas'; });
    expect(erro(s, { tipo: 'construir', jogador: 'ana', pos: 34 })).toMatch(/alagada/);
    ok(s, { tipo: 'construir', jogador: 'ana', pos: 31 });
  });

  it('não constrói com casa hipotecada no grupo', () => {
    const s = comGrupo();
    s.posses[9].hipotecada = true;
    expect(erro(s, { tipo: 'construir', jogador: 'ana', pos: 6 })).toMatch(/hipotecada/);
  });
});

describe('hipoteca', () => {
  it('hipotecar recebe metade; tirar a hipoteca custa mais 10%', () => {
    const s = partida({}, 2, (e) => { e.posses[12].dono = 'ana'; });
    const h = ok(s, { tipo: 'hipotecar', jogador: 'ana', pos: 12 });
    expect(h.s.posses[12].hipotecada).toBe(true);
    expect(jog(h.s, 'ana').dinheiro).toBe(1575);
    expect(erro(h.s, { tipo: 'hipotecar', jogador: 'ana', pos: 12 })).toMatch(/já está hipotecada/);
    const d = ok(h.s, { tipo: 'deshipotecar', jogador: 'ana', pos: 12 });
    expect(d.s.posses[12].hipotecada).toBe(false);
    expect(jog(d.s, 'ana').dinheiro).toBe(1575 - 83);
  });

  it('não hipoteca com construção no grupo', () => {
    const s = partida({}, 2, (e) => { for (const pos of [6, 8, 9]) e.posses[pos].dono = 'ana'; e.posses[8].construcoes = 1; });
    expect(erro(s, { tipo: 'hipotecar', jogador: 'ana', pos: 6 })).toMatch(/Venda as construções/);
  });

  it('não hipoteca o que não é seu', () => {
    const s = partida({}, 2, (e) => { e.posses[12].dono = 'beto'; });
    expect(erro(s, { tipo: 'hipotecar', jogador: 'ana', pos: 12 })).toMatch(/não é sua/);
  });
});

describe('Incorporadora', () => {
  const montar = (regras: Partial<Regras> = { incorporadora: true }) => partida(regras, 2, (e) => {
    e.posses[6].dono = 'ana';
    e.posses[8].dono = 'ana';
    e.posses[9] = { dono: 'beto', construcoes: 0, hipotecada: true };
  });

  it('compra à força por 2x o preço, com a hipoteca junto, uma vez por partida', () => {
    const { s, ev } = ok(montar(), { tipo: 'incorporar', jogador: 'ana', pos: 9 });
    expect(s.posses[9]).toEqual({ dono: 'ana', construcoes: 0, hipotecada: true });
    expect(jog(s, 'ana').dinheiro).toBe(1500 - 240);
    expect(jog(s, 'beto').dinheiro).toBe(1500 + 240);
    expect(jog(s, 'ana').incorporadoraUsada).toBe(true);
    expect(eventosDo(ev, 'incorporou')[0]).toMatchObject({ pos: 9, de: 'beto', valor: 240 });
    const outra = structuredClone(s);
    for (const pos of [11, 13]) outra.posses[pos].dono = 'ana';
    outra.posses[14].dono = 'beto';
    expect(erro(outra, { tipo: 'incorporar', jogador: 'ana', pos: 14 })).toMatch(/já usou/);
  });

  it('regra desligada, grupo de 2 lotes ou sem os outros lotes: recusa', () => {
    expect(erro(montar({ incorporadora: false }), { tipo: 'incorporar', jogador: 'ana', pos: 9 })).toMatch(/desligada/);
    const marrom = partida({ incorporadora: true }, 2, (e) => { e.posses[1].dono = 'ana'; e.posses[3].dono = 'beto'; });
    expect(erro(marrom, { tipo: 'incorporar', jogador: 'ana', pos: 3 })).toMatch(/3 lotes/);
    const s = montar();
    s.posses[8].dono = null;
    expect(erro(s, { tipo: 'incorporar', jogador: 'ana', pos: 9 })).toMatch(/outros 2 lotes/);
  });
});
