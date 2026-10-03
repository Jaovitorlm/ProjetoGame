import type { Evento } from '@bi/shared';
import { describe, expect, it } from 'vitest';
import { efeitosDoEvento, type Ouvinte } from '../src/lib/audio/eventosSom';

const jogador: Ouvinte = { meuId: 'a', tela: false, modoControle: false, mesaNestaTela: true };
const celularComTela: Ouvinte = { ...jogador, modoControle: true, mesaNestaTela: false };
const tela: Ouvinte = { meuId: null, tela: true, modoControle: false, mesaNestaTela: true };

const comprouB: Evento = { tipo: 'comprou', jogador: 'b', pos: 3, preco: 60 };
const comprouA: Evento = { tipo: 'comprou', jogador: 'a', pos: 3, preco: 60 };

describe('som dos eventos', () => {
  it('sem tela principal, o celular ouve o que os outros fazem na mesa', () => {
    expect(efeitosDoEvento(comprouB, jogador)).toEqual(['comprar']);
  });

  it('com tela principal, o celular só ouve o que é dele', () => {
    expect(efeitosDoEvento(comprouB, celularComTela)).toEqual([]);
    expect(efeitosDoEvento(comprouA, celularComTela)).toEqual(['comprar']);
  });

  it('a tela principal ouve tudo', () => {
    expect(efeitosDoEvento(comprouB, tela)).toEqual(['comprar']);
  });

  it('os dados não tocam duas vezes quando a mesa 3D já faz o som', () => {
    const dados: Evento = { tipo: 'dados', jogador: 'a', dados: [3, 4], dupla: false };
    expect(efeitosDoEvento(dados, jogador)).toEqual([]);
    expect(efeitosDoEvento(dados, { ...jogador, mesaNestaTela: false })).toEqual(['dados']);
  });

  it('aluguel: quem recebe ouve moeda e quem paga ouve a saída do dinheiro', () => {
    const pagou: Evento = { tipo: 'pagou', de: 'a', para: 'b', valor: 50, motivo: 'aluguel' };
    expect(efeitosDoEvento(pagou, celularComTela)).toEqual(['pagar']);
    expect(efeitosDoEvento(pagou, { ...celularComTela, meuId: 'b' })).toEqual(['moeda']);
  });

  it('o Marco Zero soa como caixa registradora', () => {
    expect(efeitosDoEvento({ tipo: 'passou_inicio', jogador: 'a', valor: 200 }, celularComTela)).toEqual(['salario']);
  });

  it('o fim da partida soa para todos: vitória para quem ganhou e derrota para os outros', () => {
    const fim: Evento = { tipo: 'fim', vencedor: 'a', motivo: 'tempo', patrimonios: {} };
    expect(efeitosDoEvento(fim, celularComTela)).toEqual(['vitoria']);
    expect(efeitosDoEvento(fim, { ...celularComTela, meuId: 'b' })).toEqual(['derrota']);
    expect(efeitosDoEvento(fim, tela)).toEqual(['vitoria']);
  });

  it('a proposta de troca só toca para quem a recebe, mesmo com tela principal', () => {
    const proposta: Evento = {
      tipo: 'troca_proposta',
      proposta: { id: 'x', de: 'b', para: 'a', oferece: { dinheiro: 0, propriedades: [], habeasCorpus: 0 }, pede: { dinheiro: 0, propriedades: [], habeasCorpus: 0 } },
    } as unknown as Evento;
    expect(efeitosDoEvento(proposta, celularComTela)).toEqual(['proposta']);
    expect(efeitosDoEvento(proposta, { ...celularComTela, meuId: 'c' })).toEqual([]);
  });

  it('Cadeia e falência têm som próprio', () => {
    expect(efeitosDoEvento({ tipo: 'cadeia_entrou', jogador: 'b' }, jogador)).toEqual(['cadeia']);
    expect(efeitosDoEvento({ tipo: 'cadeia_saiu', jogador: 'b', como: 'dupla' }, jogador)).toEqual(['liberdade']);
    expect(efeitosDoEvento({ tipo: 'falencia', jogador: 'b', credor: null }, jogador)).toEqual(['falencia']);
  });
});
