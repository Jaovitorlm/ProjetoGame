import { describe, expect, it } from 'vitest';
import { ctxCom, dados, jog, ok, partida } from './ajuda';
import { acoesNaCasa, custoDeshipoteca, custoIncorporacao, visaoPublica } from '../src/index';

describe('acoesNaCasa', () => {
  it('com a licença de construir, na própria vez: construir e hipotecar na casa; nada na casa alheia', () => {
    const s = partida({}, 2, (e) => {
      for (const pos of [6, 8, 9]) e.posses[pos].dono = 'ana';
      e.posses[11].dono = 'beto';
      e.construcaoLiberada = { grupo: 'azul_claro', restantes: 2 };
    });
    expect(acoesNaCasa(s, 'ana', 6).sort()).toEqual(['construir', 'hipotecar']);
    expect(acoesNaCasa(s, 'ana', 11)).toEqual([]);
    expect(acoesNaCasa(s, 'beto', 11)).toEqual([]);
  });

  it('funciona com o estado público e segue as validações do motor', () => {
    const s = partida({}, 2, (e) => {
      for (const pos of [6, 8, 9]) e.posses[pos].dono = 'ana';
      e.posses[6].construcoes = 2;
      e.posses[12].dono = 'ana';
      e.posses[12].hipotecada = true;
      e.construcaoLiberada = { grupo: 'azul_claro', restantes: 2 };
    });
    const pub = visaoPublica(s);
    expect(acoesNaCasa(pub, 'ana', 6).sort()).toEqual(['construir', 'vender_construcao']);
    expect(acoesNaCasa(pub, 'ana', 8)).toEqual(['construir']);
    expect(acoesNaCasa(pub, 'ana', 12)).toEqual(['deshipotecar']);
  });

  it('sem a licença (não caiu numa casa sua), não oferece construir', () => {
    const s = partida({}, 2, (e) => {
      for (const pos of [6, 8, 9]) e.posses[pos].dono = 'ana';
    });
    expect(acoesNaCasa(s, 'ana', 6)).toEqual(['hipotecar']);
  });

  it('sem dinheiro para tirar a hipoteca, não oferece', () => {
    const s = partida({}, 2, (e) => {
      e.posses[12].dono = 'ana';
      e.posses[12].hipotecada = true;
      jog(e, 'ana').dinheiro = custoDeshipoteca(12) - 1;
    });
    expect(acoesNaCasa(s, 'ana', 12)).toEqual([]);
  });

  it('Incorporadora: só no lote do adversário que fecha o grupo', () => {
    const s = partida({ incorporadora: true }, 2, (e) => {
      e.posses[6].dono = 'ana';
      e.posses[8].dono = 'ana';
      e.posses[9].dono = 'beto';
    });
    expect(acoesNaCasa(s, 'ana', 9)).toEqual(['incorporar']);
    expect(custoIncorporacao(9)).toBe(240);
  });

  it('fora da vez não oferece nada', () => {
    const s = partida({}, 2, (e) => {
      for (const pos of [6, 8, 9]) e.posses[pos].dono = 'beto';
    });
    expect(acoesNaCasa(s, 'beto', 6)).toEqual([]);
  });

  it('na dívida, só vender construção e hipotecar', () => {
    const s = partida({}, 2, (e) => {
      for (const pos of [6, 8, 9]) e.posses[pos].dono = 'ana';
      e.posses[6].construcoes = 1;
      e.fase = 'divida';
      e.divida = { devedor: 'ana', credores: [{ para: null, valor: 5000 }], motivo: 'teste' };
    });
    expect(acoesNaCasa(s, 'ana', 6)).toEqual(['vender_construcao']);
  });
});
