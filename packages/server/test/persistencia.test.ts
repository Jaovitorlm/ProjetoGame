import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { REGRAS_PADRAO } from '@bi/shared';
import { Persistencia } from '../src/persistencia';
import type { SalaSalva } from '../src/salas';

function sala(codigo: string, extra: Partial<SalaSalva> = {}): SalaSalva {
  return {
    formato: 1,
    codigo,
    status: 'lobby',
    jogadores: [{ id: 'j1', nome: 'João', peao: 'sabia', cor: '#000', token: 'tok', anfitriao: true }],
    regras: REGRAS_PADRAO,
    estado: null,
    criadaEm: 1,
    ultimaAtividade: 2,
    terminadaEm: null,
    ...extra,
  };
}

describe('persistência', () => {
  let pasta: string;
  beforeEach(() => {
    pasta = mkdtempSync(path.join(os.tmpdir(), 'bi-saves-'));
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  it('salva em <CODIGO>.json sem deixar temporários e carrega de volta', async () => {
    const p = new Persistencia(pasta);
    await p.salvar(sala('ABCD'));
    expect(readdirSync(pasta)).toEqual(['ABCD.json']);
    expect(JSON.parse(readFileSync(path.join(pasta, 'ABCD.json'), 'utf8')).jogadores[0].token).toBe('tok');
    expect(new Persistencia(pasta).carregarTodas()).toEqual([sala('ABCD')]);
  });

  it('várias escritas seguidas terminam com o conteúdo mais novo', async () => {
    const p = new Persistencia(pasta);
    const escritas = [];
    for (let i = 0; i < 20; i++) escritas.push(p.salvar(sala('ABCD', { ultimaAtividade: i })));
    await Promise.all(escritas);
    await p.esperarTudo();
    expect(p.carregarTodas()[0].ultimaAtividade).toBe(19);
    expect(readdirSync(pasta)).toEqual(['ABCD.json']);
  });

  it('apaga o arquivo da sala', async () => {
    const p = new Persistencia(pasta);
    await p.salvar(sala('ABCD'));
    await p.apagar('ABCD');
    expect(readdirSync(pasta)).toEqual([]);
  });

  it('nunca usa código inválido como nome de arquivo', () => {
    const p = new Persistencia(pasta);
    expect(() => p.salvar(sala('../../etc'))).toThrow();
    expect(() => p.apagar('ab/cd')).toThrow();
  });

  it('ignora arquivos corrompidos ou com nome estranho', async () => {
    const p = new Persistencia(pasta);
    await p.salvar(sala('WXYZ'));
    writeFileSync(path.join(pasta, 'QQQQ.json'), '{ quebrado');
    writeFileSync(path.join(pasta, 'outra-coisa.json'), JSON.stringify(sala('ABCD')));
    expect(p.carregarTodas().map((s) => s.codigo)).toEqual(['WXYZ']);
  });

  it('cria a pasta se não existir', () => {
    const p = new Persistencia(path.join(pasta, 'nova'));
    expect(p.carregarTodas()).toEqual([]);
  });
});
