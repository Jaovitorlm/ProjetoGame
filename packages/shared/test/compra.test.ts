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


describe('construção', () => {
  // Com a licença de quem acabou de cair numa casa sua (aqui sobram 9 níveis, para os testes das outras regras).
  const comGrupo = (regras: Partial<Regras> = {}) => partida(regras, 2, (e) => {
    for (const pos of [6, 8, 9]) e.posses[pos].dono = 'ana';
    e.construcaoLiberada = { grupo: 'azul_claro', restantes: 9 };
  });

  it('só constrói depois de cair numa casa sua do grupo', () => {
    const s = partida({}, 2, (e) => { e.posses[6].dono = 'ana'; });
    expect(erro(s, { tipo: 'construir', jogador: 'ana', pos: 6 })).toMatch(/cai numa casa sua do grupo Zona Oeste/);
  });

  it('não precisa ter o grupo inteiro: com a licença, constrói só com parte do grupo', () => {
    const s = partida({}, 2, (e) => {
      e.posses[6].dono = 'ana';
      e.posses[8].dono = 'beto';
      e.construcaoLiberada = { grupo: 'azul_claro', restantes: 2 };
    });
    expect(ok(s, { tipo: 'construir', jogador: 'ana', pos: 6 }).s.posses[6].construcoes).toBe(1);
    expect(erro(s, { tipo: 'construir', jogador: 'ana', pos: 8 })).toMatch(/não é sua/);
  });

  it('cair numa casa sua dá a licença de até 2 níveis, em qualquer casa sua do grupo', () => {
    const base = partida({}, 2, (e) => {
      e.posses[6].dono = 'ana';
      e.posses[9].dono = 'ana';
      e.posses[8].dono = 'beto';
    });
    // 2 + 4 = 6: cai no Luizote de Freitas, que é dela.
    let s = ok(base, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 4))).s;
    expect(s.construcaoLiberada).toEqual({ grupo: 'azul_claro', restantes: 2 });
    s = ok(s, { tipo: 'construir', jogador: 'ana', pos: 6 }).s;
    expect(s.construcaoLiberada?.restantes).toBe(1);
    // A outra casa dela no grupo também serve (e a do adversário não).
    s = ok(s, { tipo: 'construir', jogador: 'ana', pos: 9 }).s;
    expect(s.construcaoLiberada).toBeNull();
    expect(erro(s, { tipo: 'construir', jogador: 'ana', pos: 6 })).toMatch(/cai numa casa sua/);
  });

  it('a licença some ao encerrar a vez e ao rolar de novo', () => {
    const base = partida({}, 2, (e) => { e.posses[6].dono = 'ana'; });
    const s = ok(base, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 4))).s;
    expect(s.construcaoLiberada).not.toBeNull();
    expect(ok(s, { tipo: 'encerrar_vez', jogador: 'ana' }).s.construcaoLiberada).toBeNull();
  });

  it('cair numa casa de outro, numa companhia sua ou numa casa hipotecada não dá licença', () => {
    const outro = partida({}, 2, (e) => { e.posses[6].dono = 'beto'; });
    expect(ok(outro, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 4))).s.construcaoLiberada).toBeFalsy();
    const hip = partida({}, 2, (e) => { e.posses[6].dono = 'ana'; e.posses[6].hipotecada = true; });
    expect(ok(hip, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 4))).s.construcaoLiberada).toBeFalsy();
    const companhia = partida({}, 2, (e) => { e.posses[5].dono = 'ana'; });
    expect(ok(companhia, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 3))).s.construcaoLiberada).toBeFalsy();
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
    const s = partida({}, 2, (e) => {
      for (const pos of [31, 32, 34]) e.posses[pos].dono = 'ana';
      e.estacao = 'chuvas';
      e.construcaoLiberada = { grupo: 'verde', restantes: 2 };
    });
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
