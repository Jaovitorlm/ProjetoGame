import { describe, expect, it } from 'vitest';
import { CARTAS, criarPartida, LISTA_ESTACOES, REGRAS_PADRAO, TABULEIRO } from '../src/index';
import { ctxCom, dados, erro, JOGADORES, ok, partida, REGRAS_TESTE } from './ajuda';

describe('criarPartida', () => {
  it('monta jogadores, posses, baralho e cronômetro', () => {
    const s = criarPartida('p1', JOGADORES.slice(0, 3), REGRAS_TESTE, ctxCom([], 5000));
    expect(s.jogadores.map((j) => j.dinheiro)).toEqual([1500, 1500, 1500]);
    expect(s.jogadores.every((j) => j.pos === 0 && !j.naCadeia && !j.falido)).toBe(true);
    expect(Object.keys(s.posses)).toHaveLength(29);
    expect(new Set(s.baralho).size).toBe(CARTAS.length);
    expect(LISTA_ESTACOES).toContain(s.estacao);
    expect(s.vez).toBe(0);
    expect(s.fase).toBe('rolar');
    expect(s.inicio).toBe(5000);
    expect(s.prazoTurno).toBe(5000 + REGRAS_TESTE.segundosTurno * 1000);
    expect(s.versao).toBe(0);
  });

  it('cronômetro desligado deixa prazoTurno nulo', () => {
    const s = criarPartida('p1', JOGADORES.slice(0, 2), { ...REGRAS_TESTE, segundosTurno: 0 }, ctxCom());
    expect(s.prazoTurno).toBeNull();
  });

  it('a partida começa num dia normal, sem nada acontecendo', () => {
    const s = criarPartida('p1', JOGADORES.slice(0, 2), REGRAS_TESTE, ctxCom());
    expect(s.estacao).toBe('normal');
    expect(s.historico[0]).toContain('Dia normal');
  });

  it('propriedades iniciais: 3 por jogador, sem repetir, pagas pelo preço de tabela', () => {
    const s = criarPartida('p1', JOGADORES.slice(0, 4), REGRAS_PADRAO, ctxCom([], 0, 99));
    const vistas = new Set<number>();
    for (const j of s.jogadores) {
      const minhas = Object.entries(s.posses).filter(([, p]) => p.dono === j.id).map(([k]) => Number(k));
      expect(minhas).toHaveLength(3);
      for (const pos of minhas) {
        expect(TABULEIRO[pos].tipo).toBe('propriedade');
        expect(vistas.has(pos)).toBe(false);
        vistas.add(pos);
      }
      const gasto = minhas.reduce((a, pos) => a + TABULEIRO[pos].preco!, 0);
      expect(j.dinheiro).toBe(1500 - gasto);
    }
  });

  it('recusa menos de 2 jogadores', () => {
    expect(() => criarPartida('p1', JOGADORES.slice(0, 1), REGRAS_TESTE, ctxCom())).toThrow();
  });
});

describe('pureza', () => {
  it('aplicarAcao não muta a entrada e incrementa a versão', () => {
    const s = partida();
    const copia = structuredClone(s);
    const r = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(3, 4)));
    expect(s).toEqual(copia);
    expect(r.s).not.toBe(s);
    expect(r.s.versao).toBe(s.versao + 1);
  });

  it('não muta a entrada numa sequência longa de ações', () => {
    let s = partida({});
    const ctx = ctxCom([], 0, 123);
    for (let i = 0; i < 150; i++) {
      const antes = JSON.stringify(s);
      const acao = s.fase === 'decisao_compra' ? { tipo: 'recusar_compra' as const, jogador: s.jogadores[s.vez].id }
        : s.fase === 'pos_rolagem' ? { tipo: 'encerrar_vez' as const, jogador: s.jogadores[s.vez].id }
        : { tipo: 'tempo_esgotado' as const };
      const r = ok(s, acao, ctx);
      expect(JSON.stringify(s)).toBe(antes);
      s = r.s;
      if (s.fase === 'fim') break;
    }
    expect(s.historico.length).toBeLessThanOrEqual(100);
  });

  it('fase fim recusa qualquer ação', () => {
    const s = partida({}, 2, (e) => { e.fase = 'fim'; });
    expect(erro(s, { tipo: 'rolar', jogador: 'ana' })).toMatch(/A partida já acabou/);
    expect(erro(s, { tipo: 'tempo_esgotado' })).toMatch(/A partida já acabou/);
  });
});
