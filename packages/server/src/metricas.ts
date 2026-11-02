// Métricas de uso (quem jogou, por quanto tempo, com gente ou com bots, quais aparelhos entraram).
// Ficam à parte do salvamento das salas para continuarem existindo depois que a partida é fechada ou apagada pela limpeza.
// Só o admin vê (GET /api/admin/metricas).
import type { EntradaNoSite, FichaDaPartida, MetricasAdmin } from '@bi/shared';
import type { Armazem } from './persistencia';

const CHAVE_DE_PARTIDA = /^p-[A-Z]{4}-\d{1,15}$/;
const CHAVE_DE_DIA = /^e-\d{4}-\d{2}-\d{2}$/;

/** Chaves do armazém de métricas: uma por partida (`p-ABCD-<criadaEm>`) e uma por dia de entradas (`e-2026-11-01`). */
export function chaveDeMetricaValida(chave: string): boolean {
  return CHAVE_DE_PARTIDA.test(chave) || CHAVE_DE_DIA.test(chave);
}

/**
 * Durante a partida, tempo jogado e número de ações só vão para o armazém de tempos em tempos:
 * o Upstash grátis conta comandos, e gravar a cada jogada dobraria o uso.
 */
export const INTERVALO_DE_GRAVACAO_MS = 2 * 60_000;

export function aparelhoDo(userAgent: string): EntradaNoSite['aparelho'] {
  if (/iPhone/.test(userAgent)) return 'iPhone';
  if (/iPad/.test(userAgent)) return 'iPad';
  if (/Android/.test(userAgent)) return 'Android';
  if (/Windows/.test(userAgent)) return 'Windows';
  if (/Macintosh/.test(userAgent)) return 'Mac';
  return 'outro';
}

/** Dia no horário de Brasília (o servidor online roda em UTC). */
function diaDe(ms: number): string {
  return new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
}

/** O que muda pouco (jogadores, início, fim): mudou, grava na hora. Tempo jogado e ações mudam a cada jogada e esperam. */
function marca(ficha: FichaDaPartida): string {
  const { minutosJogados: _m, acoes: _a, ultimaAtividade: _u, ...resto } = ficha;
  return JSON.stringify(resto);
}

export class Metricas {
  private readonly partidas = new Map<string, FichaDaPartida>();
  private readonly dias = new Map<string, EntradaNoSite[]>();
  private readonly gravadas = new Map<string, { marca: string; em: number }>();
  /** Partidas com mudança pequena ainda não gravada. */
  private readonly pendentes = new Set<string>();
  private fila: Promise<void> = Promise.resolve();
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly armazem: Armazem,
    private readonly agora: () => number = Date.now,
  ) {}

  async carregar(): Promise<void> {
    for (const { codigo: chave, conteudo } of await this.armazem.lerTodas()) {
      try {
        const dados: unknown = JSON.parse(conteudo);
        if (CHAVE_DE_PARTIDA.test(chave)) {
          const ficha = dados as FichaDaPartida;
          this.partidas.set(chave, ficha);
          this.gravadas.set(chave, { marca: marca(ficha), em: this.agora() });
        } else if (Array.isArray(dados)) {
          this.dias.set(chave, dados as EntradaNoSite[]);
        }
      } catch (e) {
        console.warn(`[métricas] ignorando ${chave}: ${(e as Error).message}`);
      }
    }
  }

  /** Grava de tempos em tempos o que ficou pendente (partida longa sem mudança grande). */
  ligarGravacaoPeriodica(): void {
    this.timer ??= setInterval(() => this.gravarPendentes(), INTERVALO_DE_GRAVACAO_MS);
    this.timer.unref();
  }

  registrarPartida(ficha: FichaDaPartida): void {
    const chave = `p-${ficha.codigo}-${ficha.criadaEm}`;
    this.partidas.set(chave, ficha);
    const anterior = this.gravadas.get(chave);
    if (anterior && anterior.marca === marca(ficha) && this.agora() - anterior.em < INTERVALO_DE_GRAVACAO_MS) {
      this.pendentes.add(chave);
      return;
    }
    this.gravar(chave);
  }

  registrarEntrada(userAgent: string | undefined): void {
    const em = this.agora();
    const chave = `e-${diaDe(em)}`;
    const lista = [...(this.dias.get(chave) ?? []), { em, aparelho: aparelhoDo(userAgent ?? '') }];
    this.dias.set(chave, lista);
    this.enfileirar(chave, JSON.stringify(lista));
  }

  painel(): MetricasAdmin {
    return {
      partidas: [...this.partidas.values()].sort((a, b) => b.criadaEm - a.criadaEm),
      entradas: [...this.dias.values()].flat().sort((a, b) => b.em - a.em),
    };
  }

  /** Grava o pendente e espera tudo terminar (ao desligar o servidor e nos testes). */
  async esperarGravacoes(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.gravarPendentes();
    await this.fila;
  }

  private gravarPendentes(): void {
    for (const chave of [...this.pendentes]) this.gravar(chave);
  }

  private gravar(chave: string): void {
    const ficha = this.partidas.get(chave)!;
    this.pendentes.delete(chave);
    this.gravadas.set(chave, { marca: marca(ficha), em: this.agora() });
    this.enfileirar(chave, JSON.stringify(ficha));
  }

  /** Uma fila só: as gravações nunca se sobrepõem e saem na ordem em que foram pedidas. */
  private enfileirar(chave: string, conteudo: string): void {
    this.fila = this.fila
      .then(() => this.armazem.gravar(chave, conteudo))
      .catch((e) => console.error(`[métricas] erro ao gravar ${chave}:`, e));
  }
}
