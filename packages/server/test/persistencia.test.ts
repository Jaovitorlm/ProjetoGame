import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { REGRAS_PADRAO } from '@bi/shared';
import { ArmazemEmDisco, ArmazemUpstash, Persistencia } from '../src/persistencia';
import type { SalaSalva } from '../src/salas';

function sala(codigo: string, extra: Partial<SalaSalva> = {}): SalaSalva {
  return {
    formato: 1,
    codigo,
    status: 'lobby',
    jogadores: [{ id: 'j1', nome: 'João', peao: 'joao', cor: '#000', token: 'tok', anfitriao: true }],
    regras: REGRAS_PADRAO,
    estado: null,
    criadaEm: 1,
    ultimaAtividade: 2,
    terminadaEm: null,
    ...extra,
  };
}

describe('persistência no disco', () => {
  let pasta: string;
  const emDisco = (p = pasta) => new Persistencia(new ArmazemEmDisco(p));
  beforeEach(() => {
    pasta = mkdtempSync(path.join(os.tmpdir(), 'bi-saves-'));
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  it('salva em <CODIGO>.json sem deixar temporários e carrega de volta', async () => {
    const p = emDisco();
    await p.salvar(sala('ABCD'));
    expect(readdirSync(pasta)).toEqual(['ABCD.json']);
    expect(JSON.parse(readFileSync(path.join(pasta, 'ABCD.json'), 'utf8')).jogadores[0].token).toBe('tok');
    expect(await emDisco().carregarTodas()).toEqual([sala('ABCD')]);
  });

  it('várias escritas seguidas terminam com o conteúdo mais novo', async () => {
    const p = emDisco();
    const escritas = [];
    for (let i = 0; i < 20; i++) escritas.push(p.salvar(sala('ABCD', { ultimaAtividade: i })));
    await Promise.all(escritas);
    await p.esperarTudo();
    expect((await p.carregarTodas())[0].ultimaAtividade).toBe(19);
    expect(readdirSync(pasta)).toEqual(['ABCD.json']);
  });

  it('apaga o arquivo da sala', async () => {
    const p = emDisco();
    await p.salvar(sala('ABCD'));
    await p.apagar('ABCD');
    expect(readdirSync(pasta)).toEqual([]);
  });

  it('nunca usa código inválido como nome de arquivo', () => {
    const p = emDisco();
    expect(() => p.salvar(sala('../../etc'))).toThrow();
    expect(() => p.apagar('ab/cd')).toThrow();
  });

  it('ignora arquivos corrompidos ou com nome estranho', async () => {
    const p = emDisco();
    await p.salvar(sala('WXYZ'));
    writeFileSync(path.join(pasta, 'QQQQ.json'), '{ quebrado');
    writeFileSync(path.join(pasta, 'outra-coisa.json'), JSON.stringify(sala('ABCD')));
    expect((await p.carregarTodas()).map((s) => s.codigo)).toEqual(['WXYZ']);
  });

  it('cria a pasta se não existir', async () => {
    expect(await emDisco(path.join(pasta, 'nova')).carregarTodas()).toEqual([]);
  });
});

/** Imita a API REST do Upstash com um hash em memória, conferindo o token. */
function upstashFalso(token: string) {
  const hash = new Map<string, string>();
  const pedidos: string[][] = [];
  const buscar = (async (_url: string | URL | Request, init?: RequestInit) => {
    const responder = (status: number, corpo: unknown) =>
      new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } });
    if ((init?.headers as Record<string, string>).Authorization !== `Bearer ${token}`) {
      return responder(401, { error: 'Unauthorized' });
    }
    const [comando, chave, campo, valor] = JSON.parse(String(init?.body)) as string[];
    pedidos.push([comando!, chave!]);
    if (comando === 'HSET') hash.set(campo!, valor!);
    if (comando === 'HDEL') hash.delete(campo!);
    if (comando === 'HGETALL') return responder(200, { result: [...hash].flat() });
    return responder(200, { result: 1 });
  }) as typeof fetch;
  return { hash, pedidos, buscar };
}

describe('persistência no Upstash', () => {
  const URL_FALSA = 'https://exemplo.upstash.io';

  it('salva, carrega de volta e apaga a sala no hash bi:salas', async () => {
    const falso = upstashFalso('segredo');
    const p = new Persistencia(new ArmazemUpstash(URL_FALSA, 'segredo', falso.buscar));
    await p.salvar(sala('ABCD'));
    await p.salvar(sala('WXYZ'));
    expect(falso.pedidos.every(([, chave]) => chave === ArmazemUpstash.CHAVE)).toBe(true);
    const outra = new Persistencia(new ArmazemUpstash(URL_FALSA, 'segredo', falso.buscar));
    expect((await outra.carregarTodas()).map((s) => s.codigo).sort()).toEqual(['ABCD', 'WXYZ']);
    await p.apagar('ABCD');
    expect([...falso.hash.keys()]).toEqual(['WXYZ']);
  });

  it('ignora campos com código inválido ou conteúdo corrompido', async () => {
    const falso = upstashFalso('segredo');
    falso.hash.set('QQQQ', '{ quebrado');
    falso.hash.set('../x', JSON.stringify(sala('ABCD')));
    falso.hash.set('WXYZ', JSON.stringify(sala('WXYZ')));
    const p = new Persistencia(new ArmazemUpstash(URL_FALSA, 'segredo', falso.buscar));
    expect((await p.carregarTodas()).map((s) => s.codigo)).toEqual(['WXYZ']);
  });

  it('falha ao carregar com o token errado, em vez de começar sem as partidas', async () => {
    const falso = upstashFalso('segredo');
    const p = new Persistencia(new ArmazemUpstash(URL_FALSA, 'errado', falso.buscar));
    await expect(p.carregarTodas()).rejects.toThrow(/401/);
  });
});
