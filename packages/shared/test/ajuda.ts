// Ajudantes dos testes: RNG com semente, sorteios roteirizados e montagem de estados.
import { expect } from 'vitest';
import {
  aplicarAcao, criarPartida, REGRAS_PADRAO, type Acao, type AcaoSistema, type Contexto, type EstadoJogo,
  type Evento, type JogadorInicial, type Regras,
} from '../src/index';
import { rngComSemente } from '../src/sim/rng';

/**
 * Contexto com sorteios roteirizados: cada chamada a rng usa o próximo valor da fila
 * (precisa ser menor que max); quando a fila acaba, usa o PRNG com semente.
 */
export function ctxCom(fila: number[] = [], agora = 1_000_000, semente = 42): Contexto & { fila: number[] } {
  const aleatorio = rngComSemente(semente);
  const c = {
    fila: [...fila],
    agora,
    rng: (max: number) => {
      if (c.fila.length > 0) {
        const v = c.fila.shift()!;
        if (v >= max || v < 0) throw new Error(`valor roteirizado ${v} fora de [0, ${max})`);
        return v;
      }
      return aleatorio(max);
    },
  };
  return c;
}

/** Valores de rng para dois dados. */
export function dados(d1: number, d2: number): number[] {
  return [d1 - 1, d2 - 1];
}

export const JOGADORES: JogadorInicial[] = [
  { id: 'ana', nome: 'Ana', peao: 'periquito', cor: '#e4572e' },
  { id: 'beto', nome: 'Beto', peao: 'sabia', cor: '#2e86de' },
  { id: 'caio', nome: 'Caio', peao: 'viola', cor: '#17b978' },
  { id: 'duda', nome: 'Duda', peao: 'concha', cor: '#f4a83a' },
];

/** Regras "neutras" para testes: sem regras de 2 jogadores, salvo quando o teste liga. */
export const REGRAS_TESTE: Regras = {
  ...REGRAS_PADRAO,
  leilaoObrigatorio: false,
  propriedadesIniciais: false,
  construcaoPorIgual: false,
  aluguelDobroGrupoCompleto: false,
  condominioCom3Casas: false,
  incorporadora: false,
  lanceFantasma: false,
  minutosLimite: 0,
  fimNaPrimeiraFalencia: false,
};

/** Partida nova com estação 'aulas' sorteada por padrão (sem efeito nas casas baratas). */
export function partida(regras: Partial<Regras> = {}, n = 2, ajustes?: (s: EstadoJogo) => void): EstadoJogo {
  const s = criarPartida('teste', JOGADORES.slice(0, n), { ...REGRAS_TESTE, ...regras }, ctxCom([], 1_000_000, 7));
  s.estacao = 'aulas';
  ajustes?.(s);
  return s;
}

export function dar(s: EstadoJogo, dono: string, ...posicoes: number[]): void {
  for (const pos of posicoes) s.posses[pos].dono = dono;
}

export function jog(s: EstadoJogo, id: string) {
  return s.jogadores.find((j) => j.id === id)!;
}

type Entrada = (Acao & { jogador: string }) | AcaoSistema;

/** Aplica e exige sucesso. */
export function ok(s: EstadoJogo, acao: Entrada, ctx: Contexto = ctxCom()): { s: EstadoJogo; ev: Evento[] } {
  const r = aplicarAcao(s, acao, ctx);
  if (!r.ok) throw new Error(`esperava sucesso em ${acao.tipo}, veio erro: ${r.erro}`);
  return { s: r.estado, ev: r.eventos };
}

/** Aplica e exige erro; devolve a mensagem. */
export function erro(s: EstadoJogo, acao: Entrada, ctx: Contexto = ctxCom()): string {
  const r = aplicarAcao(s, acao, ctx);
  expect(r.ok, `esperava erro em ${acao.tipo}`).toBe(false);
  return r.ok ? '' : r.erro;
}

export function eventosDo<T extends Evento['tipo']>(ev: Evento[], tipo: T): Extract<Evento, { tipo: T }>[] {
  return ev.filter((e): e is Extract<Evento, { tipo: T }> => e.tipo === tipo);
}

/** Coloca a carta `id` no topo do baralho. */
export function cartaNoTopo(s: EstadoJogo, id: string): void {
  s.baralho = [id, ...s.baralho.filter((c) => c !== id)];
}
