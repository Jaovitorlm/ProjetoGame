import { describe, expect, it } from 'vitest';
import { calcularAluguel, patrimonio, seloEstacao, tomSeloEstacao } from '../src/index';
import { ctxCom, dados, dar, eventosDo, jog, ok, partida } from './ajuda';

describe('calcularAluguel', () => {
  it('propriedade sem dono, hipotecada ou com construções', () => {
    const s = partida();
    expect(calcularAluguel(s, 6, 7)).toBe(0);
    dar(s, 'beto', 6);
    expect(calcularAluguel(s, 6, 7)).toBe(6);
    s.posses[6].construcoes = 2;
    expect(calcularAluguel(s, 6, 7)).toBe(90);
    s.posses[6].construcoes = 5;
    expect(calcularAluguel(s, 6, 7)).toBe(550);
    s.posses[6] = { dono: 'beto', construcoes: 0, hipotecada: true };
    expect(calcularAluguel(s, 6, 7)).toBe(0);
  });

  it('grupo completo sem casas cobra em dobro só com a regra ligada', () => {
    const sem = partida();
    dar(sem, 'beto', 6, 8, 9);
    expect(calcularAluguel(sem, 9, 7)).toBe(8);
    const com = partida({ aluguelDobroGrupoCompleto: true });
    dar(com, 'beto', 6, 8, 9);
    expect(calcularAluguel(com, 9, 7)).toBe(16);
    com.posses[9].construcoes = 1;
    expect(calcularAluguel(com, 9, 7)).toBe(40);
  });

  it('transporte: 50, 100, 200 conforme quantas o dono tem', () => {
    const s = partida({}, 2, (e) => { e.estacao = 'seco'; });
    dar(s, 'beto', 5);
    expect(calcularAluguel(s, 5, 7)).toBe(50);
    dar(s, 'beto', 15);
    expect(calcularAluguel(s, 5, 7)).toBe(100);
    dar(s, 'beto', 35);
    expect(calcularAluguel(s, 35, 7)).toBe(200);
  });

  it('serviço: soma dos dados x 4, 10, 20, 40', () => {
    const s = partida({}, 2, (e) => { e.estacao = 'aulas'; });
    dar(s, 'beto', 12);
    expect(calcularAluguel(s, 12, 8)).toBe(32);
    dar(s, 'beto', 25);
    expect(calcularAluguel(s, 12, 8)).toBe(80);
    dar(s, 'beto', 28);
    expect(calcularAluguel(s, 12, 8)).toBe(160);
    dar(s, 'beto', 36);
    expect(calcularAluguel(s, 36, 8)).toBe(320);
  });
});

describe('estações', () => {
  it('Distritos completos no Camaru cobram 4 vezes; no tempo seco, 1 vez', () => {
    const s = partida({ aluguelDobroGrupoCompleto: true });
    dar(s, 'beto', 1, 3);
    s.estacao = 'camaru';
    expect(calcularAluguel(s, 3, 7)).toBe(16);
    s.estacao = 'seco';
    expect(calcularAluguel(s, 3, 7)).toBe(4);
  });

  it('tempo seco: DMAE em dobro, Distritos pela metade', () => {
    const s = partida({}, 2, (e) => { e.estacao = 'seco'; });
    dar(s, 'beto', 28, 3);
    expect(calcularAluguel(s, 28, 5)).toBe(40);
    expect(calcularAluguel(s, 3, 5)).toBe(2);
    expect(seloEstacao(s, 28)).toBe('x2');
    expect(seloEstacao(s, 1)).toBe('½');
    expect(seloEstacao(s, 6)).toBeNull();
  });

  it('chuvas: Rondon Pacheco e CEMIG não cobram', () => {
    const s = partida({}, 2, (e) => { e.estacao = 'chuvas'; });
    dar(s, 'beto', 34, 12);
    expect(calcularAluguel(s, 34, 5)).toBe(0);
    expect(calcularAluguel(s, 12, 5)).toBe(0);
    expect(seloEstacao(s, 34)).toBe('R$ 0');
    expect(seloEstacao(s, 12)).toBe('R$ 0');
  });

  it('Camaru: Rodoviária e Aeroporto em dobro, selo de R$ 400 no Camaru', () => {
    const s = partida({}, 2, (e) => { e.estacao = 'camaru'; });
    dar(s, 'beto', 35, 15);
    expect(calcularAluguel(s, 35, 5)).toBe(200);
    expect(calcularAluguel(s, 5, 5)).toBe(0);
    expect(seloEstacao(s, 38)).toBe('R$ 400');
    expect(seloEstacao(s, 35)).toBe('x2');
    expect(seloEstacao(s, 3)).toBe('x2');
  });

  it('volta às aulas: amarelo e Transporte Coletivo em dobro', () => {
    const s = partida({}, 2, (e) => { e.estacao = 'aulas'; });
    dar(s, 'beto', 29, 5);
    expect(calcularAluguel(s, 29, 5)).toBe(48);
    expect(calcularAluguel(s, 5, 5)).toBe(100);
    expect(seloEstacao(s, 26)).toBe('x2');
  });
});

describe('cair em casa com dono', () => {
  it('paga o aluguel automaticamente', () => {
    const s = partida({}, 2, (e) => { dar(e, 'beto', 6); });
    const { s: d, ev } = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(2, 4)));
    expect(jog(d, 'ana').pos).toBe(6);
    expect(jog(d, 'ana').dinheiro).toBe(1494);
    expect(jog(d, 'beto').dinheiro).toBe(1506);
    expect(eventosDo(ev, 'pagou')[0]).toMatchObject({ de: 'ana', para: 'beto', valor: 6 });
    expect(d.fase).toBe('pos_rolagem');
  });

  it('serviço usa a soma dos dados', () => {
    const s = partida({}, 2, (e) => { dar(e, 'beto', 12); jog(e, 'ana').pos = 7; });
    const { s: d } = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(1, 4)));
    expect(jog(d, 'ana').dinheiro).toBe(1500 - 20);
  });

  it('patrimônio soma dinheiro, posses (hipotecadas pela diferença) e construções', () => {
    const s = partida();
    dar(s, 'ana', 6, 8);
    s.posses[6].construcoes = 2;
    s.posses[8].hipotecada = true;
    expect(patrimonio(s, 'ana')).toBe(1500 + 100 + 100 + 100 - 50);
  });
});

describe('tomSeloEstacao', () => {
  it('diz se o efeito aumenta, reduz, zera ou dá bônus', () => {
    const em = (estacao: 'seco' | 'chuvas' | 'camaru') => partida({}, 2, (e) => { e.estacao = estacao; });
    expect(tomSeloEstacao(em('seco'), 28)).toBe('aumenta');
    expect(tomSeloEstacao(em('seco'), 1)).toBe('reduz');
    expect(tomSeloEstacao(em('chuvas'), 34)).toBe('zera');
    expect(tomSeloEstacao(em('camaru'), 38)).toBe('bonus');
    expect(tomSeloEstacao(em('seco'), 6)).toBeNull();
  });
});
