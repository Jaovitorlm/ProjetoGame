// Rotas HTTP dos peões criados por foto: as do jogo (mandar a foto, acompanhar, baixar a figura)
// e as do admin (painel, métricas de uso e gerador do PC), que têm senha própria (SENHA_DO_ADMIN).
import express, { type Express, type Request, type Response } from 'express';
import { ehPeaoExtra, type Ack, type MetricasAdmin, type RespostaFila, type RespostaSituacao, type ResumoAdmin } from '@bi/shared';
import { iguais, resumoDaSenha } from './acesso';
import type { Metricas } from './metricas';
import type { CatalogoPeoes } from './peoes';

/** A foto chega reduzida pelo aparelho (uns 150 KB), mas o celular pode mandar maior se o navegador não reduzir. */
const LIMITE_DA_FOTO = '3mb';

export function senhaDoAdmin(): string | undefined {
  return process.env.SENHA_DO_ADMIN?.trim() || undefined;
}

function responder(res: Response, r: Ack<object>): void {
  res.status(r.ok ? 200 : 400).json(r);
}

/** Rotas do jogo: ficam atrás da senha do jogo, como o resto do site. */
export function ligarRotasDoJogo(app: Express, catalogo: CatalogoPeoes): void {
  app.get('/api/peoes/:arquivo', (req, res) => {
    const id = req.params.arquivo.replace(/\.webp$/, '');
    const figura = ehPeaoExtra(id) ? catalogo.figura(id) : null;
    if (!figura) return void res.status(404).json({ ok: false, erro: 'Peão não encontrado.' });
    // Cache curto: um peão tirado do jogo pelo admin some dos aparelhos logo.
    res.type('image/webp').set('Cache-Control', 'public, max-age=300').send(figura);
  });

  app.post('/api/peoes/pedidos', express.json({ limit: LIMITE_DA_FOTO }), (req, res) => {
    const corpo = (req.body ?? {}) as { nome?: unknown; foto?: unknown };
    const r = catalogo.pedir(corpo.nome, corpo.foto);
    if (r.ok) console.log(`[peões] novo pedido: ${r.pedido.nome} (${r.pedido.id})`);
    responder(res, r);
  });

  app.post('/api/peoes/situacao', express.json({ limit: '4kb' }), (req, res) => {
    const resposta: RespostaSituacao = { pedidos: catalogo.situacao((req.body as { ids?: unknown } | undefined)?.ids) };
    res.json({ ok: true, ...resposta });
  });
}

/**
 * Rotas do admin: ligadas antes da senha do jogo, porque o gerador do PC não tem o cookie de entrada.
 * Sem SENHA_DO_ADMIN definida, ficam desligadas.
 */
export function ligarRotasDoAdmin(app: Express, catalogo: CatalogoPeoes, metricas: Metricas, senha: string | undefined): void {
  const esperado = senha ? resumoDaSenha(senha, 'admin') : null;

  const admin = express.Router();
  admin.use(express.json({ limit: '2mb' }));
  admin.use((req: Request, res: Response, next) => {
    if (!esperado) {
      return void res.status(503).json({ ok: false, erro: 'O admin está desligado: defina SENHA_DO_ADMIN no servidor.' });
    }
    const enviada = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1];
    if (enviada && iguais(resumoDaSenha(enviada, 'admin'), esperado)) return next();
    // Espera a cada erro, para tentar senhas no chute ficar lento.
    setTimeout(() => res.status(401).json({ ok: false, erro: 'Senha do admin errada.' }), 800);
  });

  admin.get('/resumo', (_req, res) => {
    const resposta: ResumoAdmin = { paraAprovar: catalogo.paraAprovar() };
    res.json({ ok: true, ...resposta });
  });

  admin.get('/painel', (_req, res) => {
    res.set('Cache-Control', 'no-store').json({ ok: true, ...catalogo.painel() });
  });

  admin.get('/metricas', (_req, res) => {
    const resposta: MetricasAdmin = metricas.painel();
    res.set('Cache-Control', 'no-store').json({ ok: true, ...resposta });
  });

  admin.post('/fila', (_req, res) => {
    const pedido = catalogo.proximoDaFila();
    if (pedido) console.log(`[peões] gerador pegou ${pedido.nome} (${pedido.id})`);
    // Pedido na fila sempre tem foto: ela só some depois da decisão do admin.
    const resposta: RespostaFila = { pedido: pedido && { id: pedido.id, nome: pedido.nome, foto: pedido.foto!, ajuste: pedido.ajuste } };
    res.json({ ok: true, ...resposta });
  });

  admin.post('/pedidos/:id/figura', (req, res) => responder(res, catalogo.entregarFigura(req.params.id, req.body?.figura)));
  admin.post('/pedidos/:id/falhou', (req, res) => responder(res, catalogo.falhou(req.params.id, req.body?.erro)));
  admin.post('/pedidos/:id/aprovar', (req, res) => responder(res, catalogo.aprovar(req.params.id, req.body ?? {})));
  admin.post('/pedidos/:id/refazer', (req, res) => responder(res, catalogo.refazer(req.params.id, req.body?.ajuste)));
  admin.post('/pedidos/:id/recusar', (req, res) => responder(res, catalogo.recusar(req.params.id)));

  app.use('/api/admin', admin);
}
