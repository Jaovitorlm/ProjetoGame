import { SEGUNDOS_ATE_A_ESTACAO, SEGUNDOS_ATE_GIRAR, TEMPOS_DA_MESA, type Evento } from '@bi/shared';
import { describe, expect, it } from 'vitest';
import { efeitosDoEvento, sonsDoLote, type Ouvinte } from '../src/lib/audio/eventosSom';

const jogador: Ouvinte = { meuId: 'a', tela: false, modoControle: false };
const celularComTela: Ouvinte = { ...jogador, modoControle: true };
const tela: Ouvinte = { meuId: null, tela: true, modoControle: false };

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

  it('os dados soam para quem vê a mesa', () => {
    const dados: Evento = { tipo: 'dados', jogador: 'b', dados: [3, 4], dupla: false };
    expect(efeitosDoEvento(dados, jogador)).toEqual(['dados']);
    expect(efeitosDoEvento(dados, celularComTela)).toEqual([]);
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

describe('sons de uma jogada na linha do tempo', () => {
  const T = TEMPOS_DA_MESA;
  const momentos = (sons: ReturnType<typeof sonsDoLote>, efeito: string) => sons.filter((s) => s.efeito === efeito).map((s) => s.aos);

  it('os dados soam no começo e cada pulo quando o peão pousa', () => {
    const sons = sonsDoLote([
      { tipo: 'dados', jogador: 'b', dados: [1, 2], dupla: false },
      { tipo: 'moveu', jogador: 'b', de: 5, para: 8, passos: 3 },
    ], jogador);
    expect(momentos(sons, 'dados')).toEqual([0]);
    const pulos = momentos(sons, 'pulo');
    expect(pulos).toHaveLength(3);
    pulos.forEach((aos, k) => expect(aos).toBeCloseTo(T.dados + (k + 1) * T.pulo, 6));
  });

  it('a carta sai do monte com um sopro e o som dela entra quando chega na tela', () => {
    const sons = sonsDoLote([{ tipo: 'carta', jogador: 'b', carta: { id: 'x', tipo: 'sorte', texto: '', efeito: { tipo: 'receber', valor: 10 } } } as Evento], jogador);
    expect(momentos(sons, 'carta_voa')).toEqual([0]);
    expect(momentos(sons, 'carta')[0]).toBeCloseTo(T.vooDaCarta, 6);
  });

  it('a roleta faz tique-tique durante o giro, o fim quando para e a troca de estação quando o cartaz sai', () => {
    const sons = sonsDoLote([
      { tipo: 'roleta', jogador: 'b', resultado: 'chuvas', anterior: 'seco' },
      { tipo: 'estacao', estacao: 'chuvas' },
    ], jogador);
    const tiques = momentos(sons, 'roleta_tique');
    expect(tiques.length).toBeGreaterThan(10);
    expect(Math.min(...tiques)).toBeGreaterThanOrEqual(SEGUNDOS_ATE_GIRAR);
    expect(momentos(sons, 'roleta_fim')[0]).toBeCloseTo(SEGUNDOS_ATE_GIRAR + T.roleta.girando, 6);
    expect(momentos(sons, 'estacao')[0]).toBeCloseTo(SEGUNDOS_ATE_A_ESTACAO, 6);
  });

  it('a roleta que repete a estação não toca a troca', () => {
    const sons = sonsDoLote([{ tipo: 'roleta', jogador: 'b', resultado: 'seco', anterior: 'seco' }], jogador);
    expect(momentos(sons, 'estacao')).toEqual([]);
  });

  it('o celular em modo controle não ouve a mesa, só o que é dele', () => {
    const sons = sonsDoLote([
      { tipo: 'moveu', jogador: 'a', de: 5, para: 8, passos: 3 },
      { tipo: 'comprou', jogador: 'a', pos: 8, preco: 100 },
    ], celularComTela);
    expect(sons.map((s) => s.efeito)).toEqual(['comprar']);
  });

  it('sai em ordem de tempo', () => {
    const sons = sonsDoLote([
      { tipo: 'dados', jogador: 'b', dados: [3, 4], dupla: false },
      { tipo: 'moveu', jogador: 'b', de: 0, para: 7, passos: 7 },
      { tipo: 'roleta', jogador: 'b', resultado: 'aulas', anterior: 'normal' },
      { tipo: 'estacao', estacao: 'aulas' },
    ], jogador);
    expect(sons.map((s) => s.aos)).toEqual([...sons.map((s) => s.aos)].sort((a, b) => a - b));
  });
});
