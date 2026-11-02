// Métricas de uso: a ficha de cada partida sobrevive à sala, grava pouco no armazém e conta os aparelhos que entram.
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FichaDaPartida, MetricasAdmin } from '@bi/shared';
import { INTERVALO_DE_GRAVACAO_MS, Metricas, aparelhoDo } from '../src/metricas';
import type { Armazem } from '../src/persistencia';
import { GerenciadorSalas } from '../src/salas';
import { iniciarServidor, type ServidorRodando } from '../src/servidor';
import { motorFalso } from './motorFalso';

class ArmazemNaMemoria implements Armazem {
  readonly descricao = 'memória';
  readonly dados = new Map<string, string>();
  gravacoes = 0;
  async gravar(chave: string, conteudo: string) {
    this.gravacoes++;
    this.dados.set(chave, conteudo);
  }
  async apagar(chave: string) {
    this.dados.delete(chave);
  }
  async lerTodas() {
    return [...this.dados].map(([codigo, conteudo]) => ({ codigo, conteudo }));
  }
}

function montar() {
  let agora = Date.UTC(2026, 10, 1, 15, 0);
  const relogio = { avancar: (ms: number) => (agora += ms) };
  const armazem = new ArmazemNaMemoria();
  const metricas = new Metricas(armazem, () => agora);
  const g = new GerenciadorSalas({ motor: motorFalso, agora: () => agora, registrar: (f) => metricas.registrarPartida(f) });
  return { g, metricas, armazem, relogio };
}

const unica = (m: Metricas): FichaDaPartida => {
  const { partidas } = m.painel();
  expect(partidas).toHaveLength(1);
  return partidas[0]!;
};

describe('ficha da partida', () => {
  it('acompanha a sala do lobby ao fim, com pessoas, bots, tempo jogado, vencedor e motivo', async () => {
    const { g, metricas, relogio } = montar();
    const a = g.criarSala('João', 'joao');
    if (!a.ok) throw new Error(a.erro);
    expect(unica(metricas)).toMatchObject({ codigo: a.sala.codigo, iniciadaEm: null, minutosJogados: 0, sumiu: null });

    g.adicionarBot(a.sala.codigo, a.jogador.id);
    g.iniciarPartida(a.sala.codigo, a.jogador.id);
    relogio.avancar(25 * 60_000);
    g.aplicarAcaoJogador(a.sala.codigo, a.jogador.id, { tipo: 'rolar' });

    const ficha = unica(metricas);
    expect(ficha.jogadores.map((j) => j.bot)).toEqual([false, true]);
    expect(ficha.iniciadaEm).not.toBeNull();
    expect(ficha.minutosJogados).toBe(25);
    expect(ficha.acoes).toBe(1);
  });

  it('as pausas (ninguém conectado) não contam como tempo jogado', () => {
    const { g, metricas, relogio } = montar();
    const a = g.criarSala('João', 'joao');
    if (!a.ok) throw new Error(a.erro);
    const b = g.entrarSala(a.sala.codigo, 'Fernanda', 'viola');
    if (!b.ok) throw new Error(b.erro);
    g.iniciarPartida(a.sala.codigo, a.jogador.id);
    relogio.avancar(10 * 60_000);
    g.marcarConexao(a.sala, a.jogador.id, false);
    g.marcarConexao(a.sala, b.jogador.id, false);
    relogio.avancar(5 * 60 * 60_000);
    g.marcarConexao(a.sala, a.jogador.id, true);
    relogio.avancar(5 * 60_000);
    g.aplicarAcaoJogador(a.sala.codigo, a.jogador.id, { tipo: 'rolar' });
    expect(unica(metricas).minutosJogados).toBe(15);
  });

  it('continua guardada depois que a sala é fechada, dizendo por quem', () => {
    const { g, metricas } = montar();
    const a = g.criarSala('João', 'joao');
    if (!a.ok) throw new Error(a.erro);
    g.fecharSala(a.sala.codigo, a.jogador.token);
    expect(g.salas.size).toBe(0);
    expect(unica(metricas).sumiu).toBe('fechada_pelo_anfitriao');
  });

  it('grava na hora o que muda de importante e segura o resto até passar o intervalo', async () => {
    const { g, metricas, armazem, relogio } = montar();
    const a = g.criarSala('João', 'joao');
    if (!a.ok) throw new Error(a.erro);
    g.adicionarBot(a.sala.codigo, a.jogador.id);
    g.iniciarPartida(a.sala.codigo, a.jogador.id);
    await metricas.esperarGravacoes();
    const depoisDeIniciar = armazem.gravacoes;

    for (let i = 0; i < 20; i++) g.aplicarAcaoJogador(a.sala.codigo, a.jogador.id, { tipo: 'rolar' });
    await metricas.esperarGravacoes();
    // Só a gravação do pendente ao esperar: as 20 jogadas não viram 20 gravações.
    expect(armazem.gravacoes).toBe(depoisDeIniciar + 1);

    relogio.avancar(INTERVALO_DE_GRAVACAO_MS);
    g.aplicarAcaoJogador(a.sala.codigo, a.jogador.id, { tipo: 'rolar' });
    await metricas.esperarGravacoes();
    expect(armazem.gravacoes).toBe(depoisDeIniciar + 2);
    const [salva] = [...armazem.dados.values()].map((c) => JSON.parse(c) as FichaDaPartida);
    expect(salva!.acoes).toBe(21);
  });

  it('volta do armazém ao reiniciar o servidor', async () => {
    const { g, metricas, armazem } = montar();
    g.criarSala('João', 'joao');
    await metricas.esperarGravacoes();
    const outra = new Metricas(armazem);
    await outra.carregar();
    expect(outra.painel().partidas.map((p) => p.jogadores[0]!.nome)).toEqual(['João']);
  });
});

describe('aparelhos que entram', () => {
  it('reconhece o tipo de aparelho pelo navegador', () => {
    expect(aparelhoDo('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)')).toBe('iPhone');
    expect(aparelhoDo('Mozilla/5.0 (Linux; Android 16; SM-S948B)')).toBe('Android');
    expect(aparelhoDo('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('Windows');
    expect(aparelhoDo('curl/8')).toBe('outro');
  });

  it('a senha certa registra a entrada, e o admin vê em /api/admin/metricas', async () => {
    const r = await fetch(`${base}/entrar`, {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0)' },
      body: new URLSearchParams({ senha: 'pequi', volta: '/' }).toString(),
    });
    expect(r.status).toBe(303);
    const semSenha = await fetch(`${base}/api/admin/metricas`);
    expect(semSenha.status).toBe(401);
    const resposta = await fetch(`${base}/api/admin/metricas`, { headers: { Authorization: 'Bearer queijo' } });
    const corpo = (await resposta.json()) as MetricasAdmin;
    expect(corpo.entradas.map((e) => e.aparelho)).toEqual(['iPhone']);
  });
});

let pasta: string;
let servidor: ServidorRodando;
let base: string;

beforeAll(async () => {
  pasta = mkdtempSync(path.join(os.tmpdir(), 'bi-metricas-'));
  servidor = await iniciarServidor({
    porta: 0,
    host: '127.0.0.1',
    cronometro: false,
    motor: motorFalso,
    pastaSaves: pasta,
    pastaCliente: path.join(pasta, 'sem-build'),
    senha: 'pequi',
    senhaAdmin: 'queijo',
  });
  base = `http://127.0.0.1:${servidor.porta}`;
});

afterAll(async () => {
  await servidor.fechar();
  rmSync(pasta, { recursive: true, force: true });
});
