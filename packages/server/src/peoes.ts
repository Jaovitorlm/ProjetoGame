// Peões criados a partir da foto de um jogador: o pedido entra na fila, o gerador do PC do admin
// (assets/ferramentas/gerar-peoes.py, via Codex) desenha o papelão e o admin aprova, refaz ou recusa.
// Sem rede: as rotas HTTP ficam em rotasPeoes.ts.
import { randomBytes } from 'node:crypto';
import type {
  Ack,
  EstadoPedidoPeao,
  PainelAdmin,
  PedidoPeaoAdmin,
  PeaoExtra,
  PeaoExtraPublico,
  SituacaoPedidoPeao,
} from '@bi/shared';
import { ehPeaoExtra, pedidoDecidido } from '@bi/shared';
import type { Armazem } from './persistencia';

/** Pedidos ainda sem decisão ao mesmo tempo: segura quem mandar foto sem parar. */
export const MAXIMO_EM_ABERTO = 10;
/** Geração que não voltou nesse tempo (PC desligado no meio) volta para a fila. */
const GERACAO_ESQUECIDA_MS = 10 * 60_000;
/** Recusados ficam um tempo para quem pediu ver a resposta, e depois somem. */
const RECUSADO_DURA_MS = 30 * 24 * 60 * 60_000;
const FOTO_MAXIMA = 1_600_000;
const FIGURA_MAXIMA = 800_000;
const EMOJI_PADRAO = '🙂';
const DESCRICAO_PADRAO = 'Peão da turma.';

type Pedido = PedidoPeaoAdmin;

const erro = (texto: string): { ok: false; erro: string } => ({ ok: false, erro: texto });

/** Assinatura dos primeiros bytes de cada formato aceito: não basta o cabeçalho do data URL dizer que é imagem. */
const ASSINATURAS: Record<string, (b: Buffer) => boolean> = {
  jpeg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  webp: (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
};

/** Confere um data URL de imagem (formato, assinatura e tamanho) e devolve os bytes. */
function lerImagem(valor: unknown, formatos: string[], maximo: number): Buffer | null {
  if (typeof valor !== 'string' || valor.length > maximo) return null;
  const partes = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(valor);
  if (!partes || !formatos.includes(partes[1]!)) return null;
  const bytes = Buffer.from(partes[2]!, 'base64');
  return ASSINATURAS[partes[1]!]!(bytes) ? bytes : null;
}

function textoLimpo(valor: unknown, maximo: number): string | null {
  if (typeof valor !== 'string') return null;
  const limpo = valor.replace(/\s+/g, ' ').trim();
  return limpo && [...limpo].length <= maximo ? limpo : null;
}

function validarNome(nome: unknown): Ack<{ nome: string }> {
  const limpo = textoLimpo(nome, 20);
  return limpo ? { ok: true, nome: limpo } : erro('O nome do peão precisa ter de 1 a 20 letras.');
}

export interface OpcoesCatalogo {
  armazem: Armazem;
  agora?: () => number;
  /** Avisado quando a lista de peões aprovados muda (para mandar a todos os aparelhos). */
  aoMudarAprovados?: (lista: PeaoExtraPublico[]) => void;
}

export class CatalogoPeoes {
  private pedidos = new Map<PeaoExtra, Pedido>();
  private readonly armazem: Armazem;
  private readonly agora: () => number;
  private readonly aoMudarAprovados: (lista: PeaoExtraPublico[]) => void;
  /** Uma escrita depois da outra: o armazém nunca recebe duas versões do mesmo pedido fora de ordem. */
  private gravacoes: Promise<void> = Promise.resolve();
  private geradorVistoEm: number | null = null;

  constructor(opcoes: OpcoesCatalogo) {
    this.armazem = opcoes.armazem;
    this.agora = opcoes.agora ?? Date.now;
    this.aoMudarAprovados = opcoes.aoMudarAprovados ?? (() => {});
  }

  async carregar(): Promise<void> {
    for (const { codigo, conteudo } of await this.armazem.lerTodas()) {
      try {
        const pedido = JSON.parse(conteudo) as Pedido;
        if (pedido.id !== codigo) throw new Error('id não confere');
        if (pedido.estado === 'recusado' && this.agora() - pedido.atualizadoEm > RECUSADO_DURA_MS) {
          void this.armazem.apagar(codigo).catch(() => {});
          continue;
        }
        this.pedidos.set(pedido.id, pedido);
      } catch (e) {
        console.warn(`[peões] ignorando o pedido ${codigo}: ${(e as Error).message}`);
      }
    }
  }

  /** Espera as escritas pendentes (ao desligar e nos testes). */
  esperarGravacoes(): Promise<void> {
    return this.gravacoes;
  }

  aprovados(): PeaoExtraPublico[] {
    return [...this.pedidos.values()]
      .filter((p) => p.estado === 'aprovado')
      .sort((a, b) => a.atualizadoEm - b.atualizadoEm)
      .map(({ id, nome, emoji, descricao }) => ({ id, nome, emoji, descricao }));
  }

  ehAprovado(peao: string): boolean {
    return ehPeaoExtra(peao) && this.pedidos.get(peao)?.estado === 'aprovado';
  }

  /** Figura de papelão de um peão aprovado (WebP), para o jogo baixar. */
  figura(id: string): Buffer | null {
    if (!this.ehAprovado(id)) return null;
    return lerImagem(this.pedidos.get(id as PeaoExtra)!.figura, ['webp'], FIGURA_MAXIMA);
  }

  /** Um jogador manda a foto: o pedido entra na fila do gerador. */
  pedir(nome: unknown, foto: unknown): Ack<{ pedido: SituacaoPedidoPeao }> {
    const n = validarNome(nome);
    if (!n.ok) return n;
    if (!lerImagem(foto, ['jpeg', 'png', 'webp'], FOTO_MAXIMA)) return erro('Não deu para ler a foto. Tente outra imagem.');
    const emAberto = [...this.pedidos.values()].filter((p) => !pedidoDecidido(p.estado)).length;
    if (emAberto >= MAXIMO_EM_ABERTO) return erro('Já tem muito peão esperando avaliação. Tente de novo mais tarde, sô.');
    const agora = this.agora();
    const pedido: Pedido = {
      id: this.novoId(),
      nome: n.nome,
      emoji: EMOJI_PADRAO,
      descricao: DESCRICAO_PADRAO,
      estado: 'na_fila',
      criadoEm: agora,
      atualizadoEm: agora,
      foto: foto as string,
    };
    this.gravar(pedido);
    return { ok: true, pedido: this.situacaoDe(pedido) };
  }

  /** Quem pediu acompanha só os próprios pedidos (os ids ficam guardados no aparelho). */
  situacao(ids: unknown): SituacaoPedidoPeao[] {
    if (!Array.isArray(ids)) return [];
    return ids
      .slice(0, 20)
      .map((id) => (typeof id === 'string' && ehPeaoExtra(id) ? this.pedidos.get(id) : undefined))
      .filter((p): p is Pedido => !!p)
      .map((p) => this.situacaoDe(p));
  }

  painel(): PainelAdmin {
    const pedidos = [...this.pedidos.values()].sort((a, b) => b.atualizadoEm - a.atualizadoEm);
    const visto = this.geradorVistoEm;
    return { pedidos, geradorVistoHa: visto === null ? null : Math.round((this.agora() - visto) / 1000) };
  }

  /** Quantos pedidos esperam o admin decidir (para o aviso na tela inicial do admin). */
  paraAprovar(): number {
    return [...this.pedidos.values()].filter((p) => p.estado === 'para_aprovar').length;
  }

  /** O gerador do PC pede trabalho: recebe o pedido mais antigo da fila, que passa a "gerando". */
  proximoDaFila(): Pedido | null {
    const agora = this.agora();
    this.geradorVistoEm = agora;
    for (const p of this.pedidos.values()) {
      if (p.estado === 'gerando' && agora - p.atualizadoEm > GERACAO_ESQUECIDA_MS) this.gravar({ ...p, estado: 'na_fila', atualizadoEm: agora });
    }
    const proximo = [...this.pedidos.values()].filter((p) => p.estado === 'na_fila').sort((a, b) => a.criadoEm - b.criadoEm)[0];
    if (!proximo) return null;
    const gerando: Pedido = { ...proximo, estado: 'gerando', atualizadoEm: agora };
    delete gerando.erro;
    this.gravar(gerando);
    return gerando;
  }

  /** O gerador devolve o papelão pronto (WebP com transparência). */
  entregarFigura(id: unknown, figura: unknown): Ack {
    const p = this.buscar(id, ['gerando']);
    if (!p.ok) return p;
    if (!lerImagem(figura, ['webp'], FIGURA_MAXIMA)) return erro('Figura inválida: precisa ser WebP.');
    this.gravar({ ...p.pedido, estado: 'para_aprovar', figura: figura as string, atualizadoEm: this.agora() });
    return { ok: true };
  }

  /** A geração deu errado no PC: vai para o admin com o motivo, e ele decide se gera de novo ou recusa. */
  falhou(id: unknown, motivo: unknown): Ack {
    const p = this.buscar(id, ['gerando']);
    if (!p.ok) return p;
    const texto = textoLimpo(motivo, 300) ?? 'Erro sem detalhe.';
    this.gravar({ ...p.pedido, estado: 'para_aprovar', erro: texto, atualizadoEm: this.agora() });
    return { ok: true };
  }

  aprovar(id: unknown, dados: { nome?: unknown; emoji?: unknown; descricao?: unknown }): Ack {
    const p = this.buscar(id, ['para_aprovar']);
    if (!p.ok) return p;
    if (!p.pedido.figura) return erro('Esse pedido ainda não tem figura. Gere de novo.');
    const n = validarNome(dados.nome ?? p.pedido.nome);
    if (!n.ok) return n;
    const emoji = dados.emoji === undefined ? p.pedido.emoji : textoLimpo(dados.emoji, 8);
    if (!emoji) return erro('Escolha um emoji para o peão.');
    const descricao = dados.descricao === undefined ? p.pedido.descricao : textoLimpo(dados.descricao, 60);
    if (!descricao) return erro('A descrição precisa ter de 1 a 60 letras.');
    const aprovado: Pedido = { ...p.pedido, nome: n.nome, emoji, descricao, estado: 'aprovado', atualizadoEm: this.agora() };
    // A foto só servia para gerar o desenho: depois da decisão ela não fica guardada.
    delete aprovado.foto;
    delete aprovado.ajuste;
    delete aprovado.erro;
    this.gravar(aprovado);
    this.aoMudarAprovados(this.aprovados());
    return { ok: true };
  }

  /** Manda de volta ao gerador, com um pedido de ajuste opcional para o desenho. */
  refazer(id: unknown, ajuste: unknown): Ack {
    const p = this.buscar(id, ['para_aprovar']);
    if (!p.ok) return p;
    if (!p.pedido.foto) return erro('A foto desse pedido não está mais guardada.');
    const pedido: Pedido = { ...p.pedido, estado: 'na_fila', atualizadoEm: this.agora() };
    delete pedido.erro;
    const texto = ajuste === undefined || ajuste === '' ? null : textoLimpo(ajuste, 200);
    if (texto) pedido.ajuste = texto;
    else delete pedido.ajuste;
    this.gravar(pedido);
    return { ok: true };
  }

  /** Recusa um pedido em aberto ou tira do jogo um peão já aprovado. */
  recusar(id: unknown): Ack {
    const p = this.buscar(id, ['na_fila', 'gerando', 'para_aprovar', 'aprovado']);
    if (!p.ok) return p;
    const eraAprovado = p.pedido.estado === 'aprovado';
    const { id: pid, nome, emoji, descricao, criadoEm } = p.pedido;
    this.gravar({ id: pid, nome, emoji, descricao, criadoEm, estado: 'recusado', atualizadoEm: this.agora() });
    if (eraAprovado) this.aoMudarAprovados(this.aprovados());
    return { ok: true };
  }

  private situacaoDe({ id, nome, estado }: Pedido): SituacaoPedidoPeao {
    return { id, nome, estado };
  }

  private buscar(id: unknown, estados: EstadoPedidoPeao[]): Ack<{ pedido: Pedido }> {
    const pedido = typeof id === 'string' && ehPeaoExtra(id) ? this.pedidos.get(id) : undefined;
    if (!pedido) return erro('Pedido não encontrado.');
    if (!estados.includes(pedido.estado)) return erro('Esse pedido já mudou. Atualize a lista.');
    return { ok: true, pedido };
  }

  private novoId(): PeaoExtra {
    for (;;) {
      const id: PeaoExtra = `extra_${randomBytes(6).toString('base64url').toLowerCase().replace(/[^a-z0-9]/g, '0').slice(0, 8)}`;
      if (!this.pedidos.has(id)) return id;
    }
  }

  private gravar(pedido: Pedido): void {
    this.pedidos.set(pedido.id, pedido);
    const conteudo = JSON.stringify(pedido);
    this.gravacoes = this.gravacoes
      .then(() => this.armazem.gravar(pedido.id, conteudo))
      .catch((e) => console.error(`[peões] erro ao salvar o pedido ${pedido.id}:`, e));
  }
}
