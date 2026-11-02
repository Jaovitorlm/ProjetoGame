// Monta o servidor HTTP (Express) e o Socket.IO. Usado pelo index.ts e pelos testes de integração.
import { existsSync } from 'node:fs';
import { createServer, type Server as HttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import QRCode from 'qrcode';
import { Server } from 'socket.io';
import { PORTA_PADRAO } from '@bi/shared';
import { exigirSenha, senhaDoJogo } from './acesso';
import { ipPrincipal, origemDaRedeLocal, urlPublica, urlsLocais } from './enderecos';
import { Metricas, chaveDeMetricaValida } from './metricas';
import { CatalogoPeoes } from './peoes';
import { ArmazemEmDisco, Persistencia, armazemDeMetricas, armazemDePeoes, armazemPadrao } from './persistencia';
import { ligarRede, type Io, type Rede } from './rede';
import { ligarRotasDoAdmin, ligarRotasDoJogo, senhaDoAdmin } from './rotasPeoes';
import { GerenciadorSalas, codigoValido, normalizarCodigo, type Motor } from './salas';

const AQUI = path.dirname(fileURLToPath(import.meta.url));

export interface OpcoesServidor {
  /** 0 = porta aleatória (testes). Padrão: env PORT ou 3000. */
  porta?: number;
  host?: string;
  /** Pasta dos saves. Padrão: Upstash se configurado (servidor online), senão `saves/` na raiz do projeto. */
  pastaSaves?: string;
  /** Senha de entrada no site. Padrão: env SENHA_DO_JOGO; sem ela o site fica aberto (rede de casa). */
  senha?: string;
  /** Senha do painel de admin e do gerador de peões. Padrão: env SENHA_DO_ADMIN; sem ela o admin fica desligado. */
  senhaAdmin?: string;
  /** Pasta do build do cliente. Padrão: packages/client/dist. */
  pastaCliente?: string;
  motor?: Motor;
  /** Relógio do servidor (os testes injetam um relógio falso). */
  agora?: () => number;
  /** Liga o cronômetro de turno e a limpeza periódica (padrão: true). */
  cronometro?: boolean;
  /** Multiplicador das esperas entre jogadas de bot: 1 é o ritmo normal, 0 joga sem esperar (testes). */
  ritmoBot?: number;
}

export interface ServidorRodando {
  porta: number;
  http: HttpServer;
  io: Io;
  gerenciador: GerenciadorSalas;
  persistencia: Persistencia;
  catalogo: CatalogoPeoes;
  metricas: Metricas;
  rede: Rede;
  /** Endereços da rede local (o principal primeiro). */
  urls(): string[];
  /** Endereço de entrada (com ?sala=ABCD se informado). */
  urlEntrada(sala?: string): string;
  salasCarregadas: number;
  fechar(): Promise<void>;
}

export function pastaClientePadrao(): string {
  return path.resolve(AQUI, '../../client/dist');
}

function paginaSemBuild(pasta: string): string {
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Banco Imobiliário Uberlândia</title>
<style>body{font-family:system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 16px;line-height:1.5;background:#fdf6e3;color:#222}
code{background:#eee;padding:2px 6px;border-radius:4px}</style></head>
<body><h1>Banco Imobiliário Uberlândia</h1>
<p>O servidor está no ar, mas a interface do jogo ainda não foi gerada.</p>
<p>No PC, na pasta do projeto, rode <code>pnpm --filter @bi/client build</code> e recarregue esta página.</p>
<p>Ou use o modo de desenvolvimento: <code>pnpm dev</code> e abra o endereço que o Vite mostrar (porta 5173).</p>
<p style="color:#888;font-size:12px">Pasta procurada: ${pasta.replace(/</g, '&lt;')}</p>
</body></html>`;
}

export async function iniciarServidor(opcoes: OpcoesServidor = {}): Promise<ServidorRodando> {
  const portaPedida = opcoes.porta ?? (Number(process.env.PORT) || PORTA_PADRAO);
  const host = opcoes.host ?? '0.0.0.0';
  const pastaCliente = opcoes.pastaCliente ?? pastaClientePadrao();
  const persistencia = new Persistencia(opcoes.pastaSaves ? new ArmazemEmDisco(opcoes.pastaSaves) : armazemPadrao());
  const senha = opcoes.senha ?? senhaDoJogo();
  let porta = portaPedida;

  const urlEntrada = (sala?: string) => {
    const base = `${urlPublica() ?? `http://${ipPrincipal()}:${porta}`}/`;
    const codigo = normalizarCodigo(sala);
    return codigoValido(codigo) ? `${base}?sala=${codigo}` : base;
  };

  const catalogo = new CatalogoPeoes({
    armazem: armazemDePeoes(opcoes.pastaSaves),
    agora: opcoes.agora,
    // Só é chamado depois que o servidor sobe (o admin aprova pela rede), quando o io já existe.
    aoMudarAprovados: (lista) => io.emit('peoes', lista),
  });
  await catalogo.carregar();

  const metricas = new Metricas(armazemDeMetricas(chaveDeMetricaValida, opcoes.pastaSaves), opcoes.agora);
  await metricas.carregar();
  if (opcoes.cronometro !== false) metricas.ligarGravacaoPeriodica();

  const gerenciador = new GerenciadorSalas({
    peaoExtraValido: (peao) => catalogo.ehAprovado(peao),
    motor: opcoes.motor,
    agora: opcoes.agora,
    salvar: (s) => void persistencia.salvar(s),
    apagar: (c) => void persistencia.apagar(c),
    urlSala: (c) => urlEntrada(c),
    registrar: (f) => metricas.registrarPartida(f),
  });
  const salasCarregadas = gerenciador.carregar(await persistencia.carregarTodas());

  const app = express();
  app.disable('x-powered-by');
  const senhaAdmin = opcoes.senhaAdmin ?? senhaDoAdmin();
  ligarRotasDoAdmin(app, catalogo, metricas, senhaAdmin);
  const liberado = senha ? exigirSenha(app, senha, (ua) => metricas.registrarEntrada(ua)) : () => true;
  ligarRotasDoJogo(app, catalogo);

  app.get('/api/saude', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/info', (_req, res) => {
    res.json({ urls: urlsLocais(porta) });
  });

  app.get('/api/qr', async (req, res) => {
    const sala = typeof req.query.sala === 'string' ? req.query.sala : undefined;
    try {
      const svg = await QRCode.toString(urlEntrada(sala), { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
      res.type('image/svg+xml').set('Cache-Control', 'no-cache').send(svg);
    } catch (e) {
      res.status(500).json({ ok: false, erro: 'Não foi possível gerar o QR code.' });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, erro: 'Rota não encontrada.' });
  });

  app.use(
    express.static(pastaCliente, {
      index: 'index.html',
      setHeaders(res, arquivo) {
        // index.html e service worker sempre frescos; arquivos com hash do Vite podem ficar em cache.
        if (/index\.html$|sw\.js$|manifest\.webmanifest$|registerSW\.js$/.test(arquivo)) {
          res.setHeader('Cache-Control', 'no-cache');
        } else if (arquivo.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    }),
  );

  // Fallback de SPA: qualquer GET de página (inclusive /tela) devolve o index.html.
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const index = path.join(pastaCliente, 'index.html');
    if (existsSync(index)) {
      res.set('Cache-Control', 'no-cache');
      return res.sendFile(index);
    }
    res.status(200).type('html').send(paginaSemBuild(pastaCliente));
  });

  const http = createServer(app);
  const io: Io = new Server(http, {
    cors: {
      origin: (origem, cb) => cb(null, origemDaRedeLocal(origem)),
      credentials: false,
    },
    pingInterval: 10_000,
    pingTimeout: 8_000,
  });
  io.use((socket, next) => (liberado(socket.request.headers.cookie) ? next() : next(new Error('Senha do jogo necessária.'))));
  io.on('connection', (socket) => socket.emit('peoes', catalogo.aprovados()));
  const rede = ligarRede(io, gerenciador, { cronometro: opcoes.cronometro, ritmoBot: opcoes.ritmoBot, senhaAdmin });

  await new Promise<void>((resolve, reject) => {
    const aoErro = (e: Error) => reject(e);
    http.once('error', aoErro);
    http.listen(portaPedida, host, () => {
      http.off('error', aoErro);
      porta = (http.address() as AddressInfo).port;
      resolve();
    });
  });

  return {
    get porta() {
      return porta;
    },
    http,
    io,
    gerenciador,
    persistencia,
    catalogo,
    metricas,
    rede,
    urls: () => urlsLocais(porta),
    urlEntrada,
    salasCarregadas,
    async fechar() {
      rede.parar();
      await new Promise<void>((resolve) => io.close(() => resolve()));
      if (http.listening) await new Promise<void>((resolve) => http.close(() => resolve()));
      await persistencia.esperarTudo();
      await catalogo.esperarGravacoes();
      await metricas.esperarGravacoes();
    },
  };
}
