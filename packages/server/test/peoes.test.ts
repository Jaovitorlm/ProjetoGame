// Peões criados por foto: fila, geração no PC, aprovação do admin e as rotas HTTP.
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { io as conectar } from 'socket.io-client';
import type { PeaoExtraPublico } from '@bi/shared';
import { CatalogoPeoes, MAXIMO_EM_ABERTO } from '../src/peoes';
import { ArmazemEmDisco, type Armazem } from '../src/persistencia';
import { iniciarServidor, type ServidorRodando } from '../src/servidor';
import { motorFalso } from './motorFalso';

const JPEG = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64')}`;
const WEBP = `data:image/webp;base64,${Buffer.from('RIFF\x10\x00\x00\x00WEBPVP8 ', 'latin1').toString('base64')}`;

class ArmazemNaMemoria implements Armazem {
  readonly descricao = 'memória';
  dados = new Map<string, string>();
  async gravar(chave: string, conteudo: string) {
    this.dados.set(chave, conteudo);
  }
  async apagar(chave: string) {
    this.dados.delete(chave);
  }
  async lerTodas() {
    return [...this.dados].map(([codigo, conteudo]) => ({ codigo, conteudo }));
  }
}

describe('CatalogoPeoes', () => {
  let armazem: ArmazemNaMemoria;
  let agora: number;
  let avisos: PeaoExtraPublico[][];
  let catalogo: CatalogoPeoes;

  beforeEach(() => {
    armazem = new ArmazemNaMemoria();
    agora = 1_000_000;
    avisos = [];
    catalogo = new CatalogoPeoes({ armazem, agora: () => agora, aoMudarAprovados: (l) => avisos.push(l) });
  });

  function pedirEGerar(nome = 'Tio Zé') {
    const r = catalogo.pedir(nome, JPEG);
    if (!r.ok) throw new Error(r.erro);
    expect(catalogo.proximoDaFila()?.id).toBe(r.pedido.id);
    expect(catalogo.entregarFigura(r.pedido.id, WEBP).ok).toBe(true);
    return r.pedido.id;
  }

  it('aprovar libera o peão para todos, com o nome escolhido pelo admin, e apaga a foto', async () => {
    const id = pedirEGerar();
    expect(catalogo.ehAprovado(id)).toBe(false);
    expect(catalogo.situacao([id])).toEqual([{ id, nome: 'Tio Zé', estado: 'para_aprovar' }]);

    expect(catalogo.aprovar(id, { nome: 'Zé do Pequi', emoji: '🌽' }).ok).toBe(true);

    expect(catalogo.ehAprovado(id)).toBe(true);
    expect(catalogo.aprovados()).toEqual([{ id, nome: 'Zé do Pequi', emoji: '🌽', descricao: 'Peão da turma.' }]);
    expect(avisos).toHaveLength(1);
    expect(catalogo.figura(id)).not.toBeNull();
    await catalogo.esperarGravacoes();
    expect(JSON.parse(armazem.dados.get(id)!).foto).toBeUndefined();
  });

  it('recusar apaga foto e figura; tirar um aprovado avisa os aparelhos', async () => {
    const id = pedirEGerar();
    catalogo.aprovar(id, {});
    expect(catalogo.recusar(id).ok).toBe(true);
    expect(catalogo.ehAprovado(id)).toBe(false);
    expect(catalogo.figura(id)).toBeNull();
    expect(avisos.at(-1)).toEqual([]);
    await catalogo.esperarGravacoes();
    const salvo = JSON.parse(armazem.dados.get(id)!);
    expect(salvo.foto).toBeUndefined();
    expect(salvo.figura).toBeUndefined();
  });

  it('refazer devolve à fila com o pedido de ajuste para o desenhista', () => {
    const id = pedirEGerar();
    expect(catalogo.refazer(id, 'mais sorridente').ok).toBe(true);
    const de_novo = catalogo.proximoDaFila();
    expect(de_novo).toMatchObject({ id, ajuste: 'mais sorridente', estado: 'gerando' });
  });

  it('geração esquecida (PC desligou no meio) volta para a fila depois de 10 minutos', () => {
    const r = catalogo.pedir('Ana', JPEG);
    if (!r.ok) throw new Error(r.erro);
    catalogo.proximoDaFila();
    expect(catalogo.proximoDaFila()).toBeNull();
    agora += 11 * 60_000;
    expect(catalogo.proximoDaFila()?.id).toBe(r.pedido.id);
  });

  it('falha do gerador fica registrada para o admin decidir', () => {
    const r = catalogo.pedir('Ana', JPEG);
    if (!r.ok) throw new Error(r.erro);
    catalogo.proximoDaFila();
    expect(catalogo.falhou(r.pedido.id, 'Codex sem limite').ok).toBe(true);
    expect(catalogo.painel().pedidos[0]).toMatchObject({ estado: 'para_aprovar', erro: 'Codex sem limite' });
    expect(catalogo.aprovar(r.pedido.id, {}).ok).toBe(false);
  });

  it('recusa foto que não é imagem, nome vazio e fila cheia', () => {
    const falsa = `data:image/jpeg;base64,${Buffer.from('<script>').toString('base64')}`;
    expect(catalogo.pedir('Ana', falsa).ok).toBe(false);
    expect(catalogo.pedir('   ', JPEG).ok).toBe(false);
    for (let i = 0; i < MAXIMO_EM_ABERTO; i++) expect(catalogo.pedir(`P${i}`, JPEG).ok).toBe(true);
    expect(catalogo.pedir('Mais um', JPEG).ok).toBe(false);
  });

  it('o gerador só entrega WebP, e só para pedido que ele pegou', () => {
    const r = catalogo.pedir('Ana', JPEG);
    if (!r.ok) throw new Error(r.erro);
    expect(catalogo.entregarFigura(r.pedido.id, WEBP).ok).toBe(false);
    catalogo.proximoDaFila();
    expect(catalogo.entregarFigura(r.pedido.id, JPEG).ok).toBe(false);
    expect(catalogo.entregarFigura(r.pedido.id, WEBP).ok).toBe(true);
  });

  it('carrega os pedidos salvos depois de reiniciar', async () => {
    const id = pedirEGerar();
    catalogo.aprovar(id, {});
    await catalogo.esperarGravacoes();
    const outro = new CatalogoPeoes({ armazem });
    await outro.carregar();
    expect(outro.ehAprovado(id)).toBe(true);
  });
});

describe('rotas dos peões', () => {
  let pasta: string;
  let servidor: ServidorRodando;
  let base: string;

  beforeAll(async () => {
    pasta = mkdtempSync(path.join(os.tmpdir(), 'bi-peoes-'));
    servidor = await iniciarServidor({
      porta: 0,
      host: '127.0.0.1',
      cronometro: false,
      motor: motorFalso,
      pastaSaves: pasta,
      pastaCliente: path.join(pasta, 'sem-build'),
      senhaAdmin: 'pequi-admin',
    });
    base = `http://127.0.0.1:${servidor.porta}`;
  });

  afterAll(async () => {
    await servidor.fechar();
    rmSync(pasta, { recursive: true, force: true });
  });

  const json = (caminho: string, corpo: unknown, senha?: string) =>
    fetch(`${base}${caminho}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(senha ? { Authorization: `Bearer ${senha}` } : {}) },
      body: JSON.stringify(corpo),
    });

  it('foto, gerador, aprovação e o peão chegando a um aparelho conectado', async () => {
    const pedido = (await (await json('/api/peoes/pedidos', { nome: 'Raposão', foto: JPEG })).json()) as { pedido: { id: string } };
    expect(pedido).toMatchObject({ ok: true, pedido: { nome: 'Raposão', estado: 'na_fila' } });
    const id = pedido.pedido.id;

    expect((await json('/api/admin/fila', {}, 'chute')).status).toBe(401);
    const fila = (await (await json('/api/admin/fila', {}, 'pequi-admin')).json()) as { pedido: unknown };
    expect(fila.pedido).toMatchObject({ id, foto: JPEG });
    expect((await json(`/api/admin/pedidos/${id}/figura`, { figura: WEBP }, 'pequi-admin')).status).toBe(200);

    const cliente = conectar(base, { transports: ['websocket'], forceNew: true, reconnection: false });
    const listas: PeaoExtraPublico[][] = [];
    cliente.on('peoes', (l) => listas.push(l));
    await new Promise<void>((r) => cliente.once('connect', () => r()));

    expect((await json(`/api/admin/pedidos/${id}/aprovar`, { nome: 'Raposão Brabo' }, 'pequi-admin')).status).toBe(200);
    await expect.poll(() => listas.at(-1)?.map((p) => p.nome)).toEqual(['Raposão Brabo']);
    cliente.close();

    const figura = await fetch(`${base}/api/peoes/${id}.webp`);
    expect(figura.headers.get('content-type')).toBe('image/webp');
    expect((await json('/api/peoes/situacao', { ids: [id] })).ok).toBe(true);
    // O peão aprovado vale para criar sala.
    expect(servidor.gerenciador.criarSala('Ana', id).ok).toBe(true);
    expect(servidor.gerenciador.criarSala('Ana', 'extra_naoexist').ok).toBe(false);
  });

  it('sem SENHA_DO_ADMIN o admin fica desligado', async () => {
    const outra = await iniciarServidor({
      porta: 0,
      host: '127.0.0.1',
      cronometro: false,
      motor: motorFalso,
      pastaSaves: mkdtempSync(path.join(os.tmpdir(), 'bi-peoes-sem-')),
      pastaCliente: path.join(pasta, 'sem-build'),
      senhaAdmin: '',
    });
    const r = await fetch(`http://127.0.0.1:${outra.porta}/api/admin/painel`, { headers: { Authorization: 'Bearer x' } });
    expect(r.status).toBe(503);
    await outra.fechar();
  });
});

it('pedidos no disco ficam em saves/peoes', async () => {
  const pasta = mkdtempSync(path.join(os.tmpdir(), 'bi-peoes-disco-'));
  const armazem = new ArmazemEmDisco(path.join(pasta, 'peoes'), (c) => c.startsWith('extra_'));
  const catalogo = new CatalogoPeoes({ armazem });
  const r = catalogo.pedir('Ana', JPEG);
  await catalogo.esperarGravacoes();
  expect(r.ok && (await armazem.lerTodas()).map((x) => x.codigo)).toEqual([r.ok && r.pedido.id]);
  rmSync(pasta, { recursive: true, force: true });
});
