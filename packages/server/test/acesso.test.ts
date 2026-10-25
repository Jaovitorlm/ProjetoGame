// Senha de entrada do servidor online: página, cookie e conexão do Socket.IO.
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io as conectar } from 'socket.io-client';
import { iniciarServidor, type ServidorRodando } from '../src/servidor';
import { motorFalso } from './motorFalso';

let pasta: string;
let servidor: ServidorRodando;
let base: string;

beforeAll(async () => {
  pasta = mkdtempSync(path.join(os.tmpdir(), 'bi-acesso-'));
  servidor = await iniciarServidor({
    porta: 0,
    host: '127.0.0.1',
    cronometro: false,
    motor: motorFalso,
    pastaSaves: pasta,
    pastaCliente: path.join(pasta, 'sem-build'),
    senha: 'pequi',
  });
  base = `http://127.0.0.1:${servidor.porta}`;
});

afterAll(async () => {
  await servidor.fechar();
  rmSync(pasta, { recursive: true, force: true });
});

const pedir = (caminho: string, init: RequestInit = {}) => fetch(`${base}${caminho}`, { redirect: 'manual', ...init });

function entrar(senha: string, volta = '/'): Promise<Response> {
  return pedir('/entrar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ senha, volta }).toString(),
  });
}

async function cookieDeEntrada(): Promise<string> {
  const r = await entrar('pequi');
  return r.headers.get('set-cookie')!.split(';')[0]!;
}

function conecta(cookie?: string): Promise<boolean> {
  const c = conectar(base, {
    transports: ['websocket'],
    forceNew: true,
    reconnection: false,
    extraHeaders: cookie ? { Cookie: cookie } : {},
  });
  return new Promise((resolve) => {
    c.once('connect', () => (c.close(), resolve(true)));
    c.once('connect_error', () => (c.close(), resolve(false)));
  });
}

describe('senha de entrada', () => {
  it('sem senha, as páginas levam para /entrar guardando o destino', async () => {
    const r = await pedir('/tela?sala=ABCD');
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).toBe('/entrar?volta=%2Ftela%3Fsala%3DABCD');
    expect((await pedir('/entrar')).status).toBe(200);
  });

  it('sem senha, a API responde 401, menos a verificação de saúde e o manifest', async () => {
    expect((await pedir('/api/info')).status).toBe(401);
    expect((await pedir('/api/saude')).status).toBe(200);
    expect((await pedir('/manifest.webmanifest')).status).not.toBe(302);
  });

  it('senha errada não dá cookie', async () => {
    const r = await entrar('jiló');
    expect(r.status).toBe(401);
    expect(r.headers.get('set-cookie')).toBeNull();
  });

  it('senha certa dá o cookie e volta para o destino', async () => {
    const r = await entrar('pequi', '/tela');
    expect(r.status).toBe(303);
    expect(r.headers.get('location')).toBe('/tela');
    expect(r.headers.get('set-cookie')).toMatch(/HttpOnly/);
    expect(r.headers.get('set-cookie')).not.toContain('pequi');
  });

  it('não redireciona para outro site depois de entrar', async () => {
    const r = await entrar('pequi', '//golpe.example/');
    expect(r.headers.get('location')).toBe('/');
  });

  it('com o cookie, as páginas e a API abrem', async () => {
    const cookie = await cookieDeEntrada();
    expect((await pedir('/', { headers: { Cookie: cookie } })).status).toBe(200);
    expect((await pedir('/api/info', { headers: { Cookie: cookie } })).status).toBe(200);
  });

  it('o Socket.IO só conecta com o cookie', async () => {
    expect(await conecta()).toBe(false);
    expect(await conecta('bi_acesso=' + '0'.repeat(64))).toBe(false);
    expect(await conecta(await cookieDeEntrada())).toBe(true);
  });
});
