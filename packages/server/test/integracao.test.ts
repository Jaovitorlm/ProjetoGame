// Fluxo real pela rede: servidor numa porta aleatória e clientes socket.io-client.
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { io as conectar, type Socket } from 'socket.io-client';
import type { ClienteParaServidor, PacoteEstado, SalaPublica, ServidorParaCliente } from '@bi/shared';
import { iniciarServidor, type OpcoesServidor, type ServidorRodando } from '../src/servidor';
import { motorFalso, motorRealPronto } from './motorFalso';

type Cliente = Socket<ServidorParaCliente, ClienteParaServidor>;

const pastas: string[] = [];
const servidores: ServidorRodando[] = [];
const clientes: Cliente[] = [];

function pastaTemp(): string {
  const p = mkdtempSync(path.join(os.tmpdir(), 'bi-int-'));
  pastas.push(p);
  return p;
}

async function subir(opcoes: Partial<OpcoesServidor> = {}): Promise<ServidorRodando> {
  const s = await iniciarServidor({
    porta: 0,
    host: '127.0.0.1',
    cronometro: false,
    pastaSaves: pastaTemp(),
    pastaCliente: path.join(pastaTemp(), 'sem-build'),
    ...opcoes,
  });
  servidores.push(s);
  return s;
}

async function cliente(s: ServidorRodando): Promise<Cliente> {
  const c: Cliente = conectar(`http://127.0.0.1:${s.porta}`, { transports: ['websocket'], forceNew: true, reconnection: false });
  clientes.push(c);
  await new Promise<void>((resolve, reject) => {
    c.once('connect', () => resolve());
    c.once('connect_error', reject);
  });
  return c;
}

/** Espera o próximo evento `sala` que satisfaça o filtro. */
function proximaSala(c: Cliente, filtro: (s: SalaPublica) => boolean = () => true): Promise<SalaPublica> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('sala não chegou')), 3000);
    const ouvir = (s: SalaPublica) => {
      if (!filtro(s)) return;
      clearTimeout(t);
      c.off('sala', ouvir);
      resolve(s);
    };
    c.on('sala', ouvir);
  });
}

function proximoEstado(c: Cliente): Promise<PacoteEstado> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('estado não chegou')), 3000);
    c.once('estado', (p) => {
      clearTimeout(t);
      resolve(p);
    });
  });
}

function proximoAviso(c: Cliente): Promise<string> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('aviso não chegou')), 3000);
    c.once('aviso', (texto) => {
      clearTimeout(t);
      resolve(texto);
    });
  });
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function salaCom2(s: ServidorRodando) {
  const a = await cliente(s);
  const criada = await a.emitWithAck('criar_sala', { nome: 'João', peao: 'joao' });
  if (!criada.ok) throw new Error(criada.erro);
  const b = await cliente(s);
  const entrou = await b.emitWithAck('entrar_sala', { sala: criada.sala, nome: 'Maria', peao: 'viola' });
  if (!entrou.ok) throw new Error(entrou.erro);
  return { a, b, codigo: criada.sala, tokenA: criada.token, idA: criada.jogador, tokenB: entrou.token, idB: entrou.jogador };
}

afterEach(async () => {
  clientes.splice(0).forEach((c) => c.disconnect());
  for (const s of servidores.splice(0)) await s.fechar();
});

afterAll(() => {
  pastas.forEach((p) => rmSync(p, { recursive: true, force: true }));
});

describe('HTTP', () => {
  it('responde saúde, info, QR code e página de fallback (inclusive /tela)', async () => {
    const s = await subir();
    const base = `http://127.0.0.1:${s.porta}`;
    expect(await (await fetch(`${base}/api/saude`)).json()).toEqual({ ok: true });
    const info = (await (await fetch(`${base}/api/info`)).json()) as { urls: string[] };
    expect(Array.isArray(info.urls)).toBe(true);
    info.urls.forEach((u) => expect(u).toMatch(new RegExp(`^http://.+:${s.porta}$`)));
    const qr = await fetch(`${base}/api/qr?sala=abcd`);
    expect(qr.headers.get('content-type')).toContain('image/svg+xml');
    expect(await qr.text()).toContain('<svg');
    const tela = await fetch(`${base}/tela`);
    expect(tela.status).toBe(200);
    expect(await tela.text()).toContain('pnpm');
    expect((await fetch(`${base}/api/nada`)).status).toBe(404);
  });
});

describe('salas pela rede', () => {
  it('cria sala, segundo jogador entra e todos recebem a sala atualizada', async () => {
    const s = await subir();
    const a = await cliente(s);
    const primeiraSala = proximaSala(a);
    const criada = await a.emitWithAck('criar_sala', { nome: 'João', peao: 'joao' });
    expect(criada.ok).toBe(true);
    if (!criada.ok) return;
    expect(criada.sala).toMatch(/^[A-Z]{4}$/);
    expect((await primeiraSala).jogadores).toHaveLength(1);

    const b = await cliente(s);
    const doisNoA = proximaSala(a, (x) => x.jogadores.length === 2);
    const repetido = await b.emitWithAck('entrar_sala', { sala: criada.sala, nome: 'Maria', peao: 'joao' });
    expect(repetido.ok).toBe(false);
    const entrou = await b.emitWithAck('entrar_sala', { sala: criada.sala, nome: 'Maria', peao: 'viola' });
    expect(entrou.ok).toBe(true);
    const sala = await doisNoA;
    expect(sala.jogadores.map((j) => j.nome)).toEqual(['João', 'Maria']);
    expect(sala.jogadores[0].anfitriao).toBe(true);
    expect(JSON.stringify(sala)).not.toContain(criada.token);

    const lista = await b.emitWithAck('listar_salas', {});
    expect(lista.ok && lista.salas.some((x) => x.codigo === criada.sala && x.jogadores === 2)).toBe(true);
  });

  it('fechar a sala avisa quem estava nela e some da lista', async () => {
    const s = await subir();
    const { a, b, codigo, tokenA, tokenB } = await salaCom2(s);
    expect((await b.emitWithAck('fechar_sala', { sala: codigo, token: tokenB })).ok).toBe(false);
    const aviso = new Promise<string>((resolver) => b.once('sala_fechada', resolver));
    const r = await a.emitWithAck('fechar_sala', { sala: codigo, token: tokenA });
    expect(r.ok).toBe(true);
    expect(await aviso).toBe(codigo);
    const lista = await b.emitWithAck('listar_salas', {});
    expect(lista.ok && lista.salas.some((x) => x.codigo === codigo)).toBe(false);
    expect((await a.emitWithAck('fechar_sala', { sala: codigo, token: tokenA })).ok).toBe(false);
  });

  it('o admin fecha a sala de qualquer um; senha errada não fecha', async () => {
    const s = await subir({ senhaAdmin: 'chefe' });
    const { b, codigo } = await salaCom2(s);
    const outro = await cliente(s);
    expect((await outro.emitWithAck('fechar_sala', { sala: codigo, admin: 'errada' })).ok).toBe(false);
    const lista = await outro.emitWithAck('listar_salas', { admin: 'chefe' });
    expect(lista.ok && lista.salas.find((x) => x.codigo === codigo)?.podeFechar).toBe(true);
    const aviso = new Promise<string>((resolver) => b.once('sala_fechada', resolver));
    expect((await outro.emitWithAck('fechar_sala', { sala: codigo, admin: 'chefe' })).ok).toBe(true);
    expect(await aviso).toBe(codigo);
  });

  it('tela principal liga telaPrincipalAtiva e desliga quando desconecta', async () => {
    const s = await subir();
    const { a, codigo } = await salaCom2(s);
    const ligou = proximaSala(a, (x) => x.telaPrincipalAtiva);
    const tela = await cliente(s);
    const r = await tela.emitWithAck('tela_entrar', { sala: codigo.toLowerCase() });
    expect(r.ok).toBe(true);
    await ligou;
    const desligou = proximaSala(a, (x) => !x.telaPrincipalAtiva);
    tela.disconnect();
    await desligou;
    const inexistente = await (await cliente(s)).emitWithAck('tela_entrar', { sala: 'ZZZZ' });
    expect(inexistente.ok).toBe(false);
  });

  it('o admin assiste sem virar tela principal; sem a senha não assiste', async () => {
    const s = await subir({ senhaAdmin: 'chefe' });
    const { codigo } = await salaCom2(s);
    const espiao = await cliente(s);
    expect((await espiao.emitWithAck('tela_entrar', { sala: codigo, assistir: true, admin: 'errada' })).ok).toBe(false);
    const admin = await cliente(s);
    const recebeu = proximaSala(admin);
    expect((await admin.emitWithAck('tela_entrar', { sala: codigo, assistir: true, admin: 'chefe' })).ok).toBe(true);
    expect((await recebeu).telaPrincipalAtiva).toBe(false);
    const lista = await admin.emitWithAck('listar_salas', {});
    expect(lista.ok && lista.salas.find((x) => x.codigo === codigo)?.telaPrincipal).toBe(false);
  });

  it('resume com token depois de desconectar; token errado é recusado', async () => {
    const s = await subir();
    const { a, b, codigo, tokenB, idB } = await salaCom2(s);
    const caiu = proximaSala(a, (x) => x.jogadores.find((j) => j.id === idB)?.conectado === false);
    const aviso = proximoAviso(a);
    b.disconnect();
    await caiu;
    expect(await aviso).toContain('Maria');

    const novo = await cliente(s);
    expect((await novo.emitWithAck('resume', { sala: codigo, token: 'falso' })).ok).toBe(false);
    const voltou = proximaSala(a, (x) => x.jogadores.find((j) => j.id === idB)?.conectado === true);
    const r = await novo.emitWithAck('resume', { sala: codigo, token: tokenB });
    expect(r).toEqual({ ok: true, jogador: idB });
    await voltou;
  });

  it('o mesmo jogador em outro aparelho derruba a conexão antiga', async () => {
    const s = await subir();
    const { b, codigo, tokenB } = await salaCom2(s);
    const caiu = new Promise<void>((resolve) => b.once('disconnect', () => resolve()));
    const outro = await cliente(s);
    expect((await outro.emitWithAck('resume', { sala: codigo, token: tokenB })).ok).toBe(true);
    await caiu;
    const pub = s.gerenciador.publica(s.gerenciador.obter(codigo)!);
    expect(pub.jogadores.every((j) => j.conectado)).toBe(true);
  });

  it('sair no lobby remove o jogador', async () => {
    const s = await subir();
    const { a, b } = await salaCom2(s);
    const umSo = proximaSala(a, (x) => x.jogadores.length === 1);
    expect((await b.emitWithAck('sair_sala')).ok).toBe(true);
    expect((await umSo).jogadores[0].nome).toBe('João');
  });
});

describe('partida pela rede (motor simplificado)', () => {
  it('cada um recebe o próprio privado, a tela só o público; ações e erros voltam pelo ack', async () => {
    const s = await subir({ motor: motorFalso });
    const { a, b, codigo, idA, idB } = await salaCom2(s);
    const tela = await cliente(s);
    await tela.emitWithAck('tela_entrar', { sala: codigo });

    expect((await b.emitWithAck('iniciar_partida')).ok).toBe(false);
    const estA = proximoEstado(a);
    const estB = proximoEstado(b);
    const estTela = proximoEstado(tela);
    const comecou = proximaSala(a, (x) => x.status === 'jogo');
    expect((await a.emitWithAck('iniciar_partida')).ok).toBe(true);
    await comecou;
    const [pa, pb, pt] = await Promise.all([estA, estB, estTela]);
    expect(pa.privado?.cartasGuardadas).toEqual([`carta-de-${idA}`]);
    expect(pb.privado?.cartasGuardadas).toEqual([`carta-de-${idB}`]);
    expect(pt.privado).toBeUndefined();
    for (const p of [pa, pb, pt]) expect(JSON.stringify(p)).not.toContain('SEGREDO');
    expect(JSON.stringify(pa)).not.toContain(`carta-de-${idB}`);

    const depois = proximoEstado(b);
    // O cliente tenta se passar pelo outro jogador: o servidor usa o jogador do socket.
    expect(await a.emitWithAck('acao', { tipo: 'rolar', jogador: idB } as never)).toEqual({ ok: true });
    expect((await depois).eventos).toEqual([{ tipo: 'mensagem', texto: `${idA}:rolar` }]);
    expect(await a.emitWithAck('acao', { tipo: 'comprar' })).toEqual({ ok: false, erro: 'Não há nada para comprar.' });

    // Reconexão em jogo: estado completo com eventos vazios.
    const novo = await cliente(s);
    const estNovo = proximoEstado(novo);
    const tokenA = s.gerenciador.obter(codigo)!.jogadores[0].token;
    expect((await novo.emitWithAck('resume', { sala: codigo, token: tokenA })).ok).toBe(true);
    const pn = await estNovo;
    expect(pn.eventos).toEqual([]);
    expect(pn.publico.versao).toBe(1);
    expect(pn.privado?.jogador).toBe(idA);
  });

  it('cronômetro: espera o jogador desconectado e depois aplica tempo_esgotado', async () => {
    const s = await subir({ motor: motorFalso });
    const { a, b, codigo, idA } = await salaCom2(s);
    await a.emitWithAck('iniciar_partida');
    const sala = s.gerenciador.obter(codigo)!;
    sala.estado = { ...sala.estado!, prazoTurno: Date.now() - 1 };

    // Jogador da vez (A) acabou de cair: o cronômetro espera.
    a.disconnect();
    await espera(50);
    s.rede.verificarCronometros();
    await espera(50);
    expect(sala.estado.versao).toBe(0);

    // Caiu há mais de 60 s: jogada automática.
    sala.jogadores.find((j) => j.id === idA)!.desconectadoEm = Date.now() - 61_000;
    const est = proximoEstado(b);
    s.rede.verificarCronometros();
    expect((await est).eventos).toEqual([{ tipo: 'mensagem', texto: 'sistema:tempo_esgotado' }]);
    expect(sala.estado.versao).toBe(1);
  });

  it('salva no disco e retoma a partida depois de reiniciar o servidor', async () => {
    const pastaSaves = pastaTemp();
    const s1 = await subir({ motor: motorFalso, pastaSaves });
    const { a, codigo, tokenA, idA } = await salaCom2(s1);
    await a.emitWithAck('iniciar_partida');
    await a.emitWithAck('acao', { tipo: 'rolar' });
    await s1.fechar();
    servidores.splice(servidores.indexOf(s1), 1);

    const s2 = await subir({ motor: motorFalso, pastaSaves });
    expect(s2.salasCarregadas).toBe(1);
    const c = await cliente(s2);
    const est = proximoEstado(c);
    expect(await c.emitWithAck('resume', { sala: codigo, token: tokenA })).toEqual({ ok: true, jogador: idA });
    expect((await est).publico.versao).toBe(1);
  });
});

describe('pausa e reinício', () => {
  it('servidor reinicia horas depois e a partida não termina nem vira jogada automática ao voltar', async () => {
    const H = 60 * 60 * 1000;
    let agora = Date.now();
    const relogio = () => agora;
    const pastaSaves = pastaTemp();
    const s1 = await subir({ motor: motorFalso, pastaSaves, agora: relogio });
    const { a, codigo, tokenA, idA } = await salaCom2(s1);
    await a.emitWithAck('iniciar_partida');
    await a.emitWithAck('acao', { tipo: 'rolar' });
    await s1.fechar();
    servidores.splice(servidores.indexOf(s1), 1);

    agora += 20 * H;
    const s2 = await subir({ motor: motorFalso, pastaSaves, agora: relogio });
    const c = await cliente(s2);
    const est = proximoEstado(c);
    expect(await c.emitWithAck('resume', { sala: codigo, token: tokenA })).toEqual({ ok: true, jogador: idA });
    const pacote = await est;
    expect(pacote.publico.prazoTurno!).toBeGreaterThan(agora);

    s2.rede.verificarCronometros();
    await espera(50);
    const sala = s2.gerenciador.obter(codigo)!;
    expect(sala.status).toBe('jogo');
    expect(sala.estado!.versao).toBe(1);
  });
});

describe('partida pela rede (motor real)', () => {
  let pronto = false;
  beforeAll(() => {
    pronto = motorRealPronto();
  });

  it.skipIf(!motorRealPronto())('inicia a partida e rola os dados com o motor de verdade', async () => {
    expect(pronto).toBe(true);
    const s = await subir();
    const { a, b, codigo } = await salaCom2(s);
    const estA = proximoEstado(a);
    const estB = proximoEstado(b);
    expect(await a.emitWithAck('iniciar_partida')).toEqual({ ok: true });
    const [pa, pb] = await Promise.all([estA, estB]);
    expect(JSON.stringify(pa)).not.toContain('"baralho"');
    expect(pb.privado?.jogador).toBeDefined();
    const sala = s.gerenciador.obter(codigo)!;
    const daVez = sala.estado!.jogadores[sala.estado!.vez].id;
    const socketDaVez = daVez === pa.privado?.jogador ? a : b;
    const depois = proximoEstado(socketDaVez);
    const r = await socketDaVez.emitWithAck('acao', { tipo: 'rolar' });
    expect(r).toEqual({ ok: true });
    const pacote = await depois;
    expect(pacote.eventos.some((e) => e.tipo === 'dados')).toBe(true);
  });

  it.skipIf(!motorRealPronto())('a proposta de troca só chega a quem propôs e a quem recebeu', async () => {
    const s = await subir();
    const { a, b, codigo, idB } = await salaCom2(s);
    const c = await cliente(s);
    const entrou = await c.emitWithAck('entrar_sala', { sala: codigo, nome: 'Caio', peao: 'murillo' });
    expect(entrou.ok).toBe(true);
    const tela = await cliente(s);
    await tela.emitWithAck('tela_entrar', { sala: codigo });
    const comecou = proximoEstado(c);
    expect(await a.emitWithAck('iniciar_partida')).toEqual({ ok: true });
    await comecou;

    const [ea, eb, ec, et] = [a, b, c, tela].map(proximoEstado);
    const oferta = { dinheiro: 77, posses: [], habeasCorpus: 0 };
    const vazia = { dinheiro: 0, posses: [], habeasCorpus: 0 };
    expect(await a.emitWithAck('acao', { tipo: 'propor_troca', para: idB, oferece: oferta, pede: vazia })).toEqual({ ok: true });
    const [pa, pb, pc, pt] = await Promise.all([ea, eb, ec, et]);
    expect(pa.eventos.some((e) => e.tipo === 'troca_proposta')).toBe(true);
    expect(pb.eventos.some((e) => e.tipo === 'troca_proposta')).toBe(true);
    for (const p of [pc, pt]) {
      expect(p.eventos.some((e) => e.tipo === 'troca_proposta')).toBe(false);
      expect(JSON.stringify(p)).not.toContain('"oferece"');
    }
  });

  it.skipIf(!motorRealPronto())('um dos dois jogadores encerra a partida na hora e a sala vira "fim" para todos', async () => {
    const s = await subir();
    const { a, b, codigo } = await salaCom2(s);
    const comecou = proximoEstado(b);
    expect(await a.emitWithAck('iniciar_partida')).toEqual({ ok: true });
    await comecou;
    const salaFim = proximaSala(a, (x) => x.status === 'fim');
    const estadoB = proximoEstado(b);
    // Mesmo fora da vez, qualquer um dos dois pode encerrar.
    const sala = s.gerenciador.obter(codigo)!;
    const foraDaVez = sala.estado!.jogadores[sala.estado!.vez].id === sala.jogadores[0].id ? b : a;
    expect(await foraDaVez.emitWithAck('acao', { tipo: 'encerrar_partida' })).toEqual({ ok: true });
    expect((await salaFim).status).toBe('fim');
    const pacote = await estadoB;
    expect(pacote.eventos.some((e) => e.tipo === 'fim')).toBe(true);
    expect(pacote.publico.fase).toBe('fim');
  });
});

describe('modo solo (bots)', () => {
  it('o anfitrião põe e tira bots no lobby; os bots jogam sozinhos e esperam a pessoa na vez dela', async () => {
    const s = await subir({ ritmoBot: 0 });
    const a = await cliente(s);
    const criada = await a.emitWithAck('criar_sala', { nome: 'João', peao: 'joao' });
    if (!criada.ok) throw new Error(criada.erro);
    const sala = s.gerenciador.obter(criada.sala)!;

    expect((await a.emitWithAck('adicionar_bot')).ok).toBe(true);
    expect((await a.emitWithAck('adicionar_bot')).ok).toBe(true);
    expect(sala.jogadores.map((j) => !!j.bot)).toEqual([false, true, true]);
    const publica = s.gerenciador.publica(sala);
    expect(publica.jogadores.filter((j) => j.bot)).toHaveLength(2);
    expect(publica.jogadores.every((j) => j.conectado)).toBe(true);
    expect(JSON.stringify(publica)).not.toContain('token');

    const bot = sala.jogadores[2];
    expect((await a.emitWithAck('remover_bot', { jogador: criada.jogador })).ok).toBe(false);
    expect((await a.emitWithAck('remover_bot', { jogador: bot.id })).ok).toBe(true);
    expect(sala.jogadores).toHaveLength(2);

    // Outro jogador não pode mexer nos bots.
    const b = await cliente(s);
    const entrou = await b.emitWithAck('entrar_sala', { sala: criada.sala, nome: 'Maria', peao: 'viola' });
    expect(entrou.ok).toBe(true);
    expect((await b.emitWithAck('adicionar_bot')).ok).toBe(false);
    await b.emitWithAck('sair_sala');

    expect((await a.emitWithAck('iniciar_partida')).ok).toBe(true);
    expect((await a.emitWithAck('adicionar_bot')).ok).toBe(false);

    // Faz o bot jogar até chegar a vez da pessoa: nunca joga por ela.
    const idBot = sala.jogadores[1].id;
    sala.estado = { ...sala.estado!, vez: 1 };
    for (let i = 0; i < 60 && sala.estado!.jogadores[sala.estado!.vez].id === idBot; i++) {
      s.rede.jogarBots();
      await espera(20);
    }
    expect(sala.estado!.jogadores[sala.estado!.vez].id).toBe(criada.jogador);
    const versao = sala.estado!.versao;
    s.rede.jogarBots();
    await espera(50);
    expect(sala.estado!.versao).toBe(versao);
  });

  it('com a pessoa desconectada a partida pausa e os bots não jogam; ao voltar, retomam', async () => {
    const s = await subir({ ritmoBot: 0 });
    const a = await cliente(s);
    const criada = await a.emitWithAck('criar_sala', { nome: 'João', peao: 'joao' });
    if (!criada.ok) throw new Error(criada.erro);
    await a.emitWithAck('adicionar_bot');
    await a.emitWithAck('iniciar_partida');
    const sala = s.gerenciador.obter(criada.sala)!;
    sala.estado = { ...sala.estado!, vez: 1 };

    a.disconnect();
    await espera(80);
    expect(sala.pausadaEm).not.toBeNull();
    const versao = sala.estado!.versao;
    s.rede.jogarBots();
    await espera(50);
    expect(sala.estado!.versao).toBe(versao);

    const volta = await cliente(s);
    expect((await volta.emitWithAck('resume', { sala: criada.sala, token: criada.token })).ok).toBe(true);
    expect(sala.pausadaEm).toBeNull();
    s.rede.jogarBots();
    await espera(50);
    expect(sala.estado!.versao).toBeGreaterThan(versao);
  });

  it('sala que só tem bots e ninguém mais some quando o anfitrião sai do lobby', async () => {
    const s = await subir();
    const a = await cliente(s);
    const criada = await a.emitWithAck('criar_sala', { nome: 'João', peao: 'joao' });
    if (!criada.ok) throw new Error(criada.erro);
    await a.emitWithAck('adicionar_bot');
    expect((await a.emitWithAck('sair_sala')).ok).toBe(true);
    expect(s.gerenciador.obter(criada.sala)).toBeUndefined();
  });
});
