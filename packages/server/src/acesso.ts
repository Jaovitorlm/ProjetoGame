// Senha de entrada para o servidor online: sem ela, quem achar o endereço veria as caricaturas e as partidas.
// No PC de casa (sem SENHA_DO_JOGO) nada disto é ligado.
import { createHash, timingSafeEqual } from 'node:crypto';
import express, { type Express } from 'express';

const COOKIE = 'bi_acesso';
const UM_ANO_EM_SEGUNDOS = 365 * 24 * 60 * 60;

/** Caminhos que passam sem senha: a verificação de saúde do Render e o que o navegador busca sem cookie (manifest e ícones do app). */
const LIVRES = new Set(['/api/saude', '/manifest.webmanifest', '/icone.svg', '/icone-180.png', '/icone-192.png', '/icone-512.png']);

export function senhaDoJogo(): string | undefined {
  return process.env.SENHA_DO_JOGO?.trim() || undefined;
}

/** O cookie guarda um resumo da senha, nunca a senha em si. O uso separa senhas iguais em lugares diferentes. */
export function resumoDaSenha(senha: string, uso: 'acesso' | 'admin' = 'acesso'): Buffer {
  return createHash('sha256').update(`bi-${uso}:${senha}`).digest();
}

/** Comparação em tempo constante: não entrega pela demora quantos bytes acertou. */
export function iguais(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b);
}

function lerCookie(cabecalho: string | undefined, nome: string): string | undefined {
  for (const parte of (cabecalho ?? '').split(';')) {
    const [chave, ...resto] = parte.trim().split('=');
    if (chave === nome) return resto.join('=');
  }
  return undefined;
}

/** Só aceita voltar para um caminho deste mesmo site (evita redirecionar para outro endereço). */
function destinoSeguro(volta: unknown): string {
  return typeof volta === 'string' && volta.startsWith('/') && !volta.startsWith('//') ? volta : '/';
}

function escapar(texto: string): string {
  return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Página nativamente escura: o Chrome do dono escurece sites claros (ver CLAUDE.md).
function paginaDeEntrada(volta: string, erro: boolean): string {
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="robots" content="noindex">
<title>Banco Imobiliário Uberlândia</title>
<style>
body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#16212b;color:#f4efe2;font-family:system-ui,sans-serif}
form{width:min(340px,calc(100% - 32px));display:grid;gap:14px;text-align:center}
h1{font-size:24px;margin:0 0 4px}
p{margin:0;color:#c9d3da;line-height:1.4}
input{font-size:18px;padding:12px 14px;border-radius:10px;border:1px solid #4a5b68;background:#0f171e;color:#f4efe2}
button{font-size:18px;font-weight:700;padding:12px;border:0;border-radius:10px;background:#e8772e;color:#fff}
.erro{color:#ff9a8a}
</style></head>
<body><form method="post" action="/entrar">
<h1>Banco Imobiliário Uberlândia</h1>
<p>Digite a senha do jogo. Cada aparelho só precisa fazer isso uma vez.</p>
${erro ? '<p class="erro">Senha errada. Tente de novo.</p>' : ''}
<input type="password" name="senha" autocomplete="current-password" required autofocus aria-label="Senha do jogo">
<input type="hidden" name="volta" value="${escapar(volta)}">
<button type="submit">Entrar</button>
</form></body></html>`;
}

/**
 * Liga a senha no Express (antes das outras rotas) e devolve a verificação para o Socket.IO,
 * que recebe o mesmo cookie no pedido de conexão.
 */
export function exigirSenha(
  app: Express,
  senha: string,
  /** Chamado a cada senha certa: um aparelho novo entrando (métricas). */
  aoEntrar: (userAgent: string | undefined) => void = () => {},
): (cabecalhoCookie: string | undefined) => boolean {
  const esperado = resumoDaSenha(senha);
  const liberado = (cabecalhoCookie: string | undefined) => {
    const valor = lerCookie(cabecalhoCookie, COOKIE);
    return valor !== undefined && /^[0-9a-f]{64}$/.test(valor) && iguais(Buffer.from(valor, 'hex'), esperado);
  };

  // Atrás do proxy HTTPS do Render: sem isto o Express acha que a conexão é HTTP e o cookie não sai como Secure.
  app.set('trust proxy', 1);

  app.get('/entrar', (req, res) => {
    res.set('Cache-Control', 'no-store').type('html').send(paginaDeEntrada(destinoSeguro(req.query.volta), false));
  });

  app.post('/entrar', express.urlencoded({ extended: false, limit: '2kb' }), (req, res) => {
    const corpo = (req.body ?? {}) as { senha?: unknown; volta?: unknown };
    const volta = destinoSeguro(corpo.volta);
    if (typeof corpo.senha === 'string' && iguais(resumoDaSenha(corpo.senha), esperado)) {
      aoEntrar(req.headers['user-agent']);
      res.cookie(COOKIE, esperado.toString('hex'), {
        httpOnly: true,
        sameSite: 'lax',
        secure: req.secure,
        maxAge: UM_ANO_EM_SEGUNDOS * 1000,
        path: '/',
      });
      return res.redirect(303, volta);
    }
    // Uma pequena espera a cada erro torna tentar senhas no chute bem mais lento.
    setTimeout(() => res.status(401).type('html').send(paginaDeEntrada(volta, true)), 800);
  });

  app.use((req, res, next) => {
    if (LIVRES.has(req.path) || liberado(req.headers.cookie)) return next();
    if (req.path.startsWith('/api/')) return res.status(401).json({ ok: false, erro: 'Senha do jogo necessária.' });
    if (req.method === 'GET' || req.method === 'HEAD') {
      return res.redirect(302, `/entrar?volta=${encodeURIComponent(req.originalUrl)}`);
    }
    res.status(401).end();
  });

  return liberado;
}
