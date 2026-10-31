// Peões: nome e emoji de qualquer peão (os fixos e os criados por foto), o envio da foto
// e os pedidos feitos por este aparelho, que ficam esperando a avaliação do admin.
import {
  LISTA_PEOES, infoPeao,
  type Ack, type InfoPeao, type Peao, type PeaoExtra, type RespostaSituacao, type SituacaoPedidoPeao,
} from '@bi/shared';
import { gravarLocal, jogo, lerLocal } from './conexao.svelte';

export function infoDoPeao(peao: Peao): InfoPeao {
  return infoPeao(peao, jogo.peoesExtras);
}

/** Todos os peões que dá para escolher agora: os fixos e os extras aprovados. */
export function listaDePeoes(): Peao[] {
  return [...LISTA_PEOES, ...jogo.peoesExtras.map((p) => p.id)];
}

const CHAVE_DOS_PEDIDOS = 'bi.pedidosDePeao';
/** A foto vai reduzida: o desenho não precisa de mais, e o envio fica rápido no 4G. */
const LADO_MAXIMO_DA_FOTO = 1024;

/** Lê o arquivo escolhido (inclusive a foto do iPhone, que o Safari já entrega como JPEG) e devolve um JPEG menor. */
async function reduzirFoto(arquivo: File): Promise<string> {
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, LADO_MAXIMO_DA_FOTO / Math.max(imagem.width, imagem.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(imagem.width * escala);
  canvas.height = Math.round(imagem.height * escala);
  canvas.getContext('2d')!.drawImage(imagem, 0, 0, canvas.width, canvas.height);
  imagem.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}

async function postar<T>(caminho: string, corpo: unknown): Promise<Ack<T>> {
  try {
    const resposta = await fetch(caminho, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    });
    return (await resposta.json()) as Ack<T>;
  } catch {
    return { ok: false, erro: 'Sem conexão com o servidor. Tente de novo.' };
  }
}

class MeusPedidos {
  lista = $state<SituacaoPedidoPeao[]>([]);

  private ids(): PeaoExtra[] {
    try {
      const salvos = JSON.parse(lerLocal(CHAVE_DOS_PEDIDOS) ?? '[]') as unknown;
      return Array.isArray(salvos) ? (salvos as PeaoExtra[]) : [];
    } catch {
      return [];
    }
  }

  private guardar(ids: PeaoExtra[]): void {
    gravarLocal(CHAVE_DOS_PEDIDOS, ids.length ? JSON.stringify(ids) : null);
  }

  /** Pergunta ao servidor como estão os pedidos deste aparelho. */
  async atualizar(): Promise<void> {
    const ids = this.ids();
    if (!ids.length) return void (this.lista = []);
    const r = await postar<RespostaSituacao>('/api/peoes/situacao', { ids });
    if (!r.ok) return;
    this.lista = r.pedidos;
    // Pedido que o servidor esqueceu (recusado há muito tempo) sai do aparelho também.
    this.guardar(r.pedidos.map((p) => p.id));
  }

  async enviar(nome: string, arquivo: File): Promise<Ack> {
    let foto: string;
    try {
      foto = await reduzirFoto(arquivo);
    } catch {
      return { ok: false, erro: 'Não deu para abrir essa imagem. Tente outra foto.' };
    }
    const r = await postar<{ pedido: SituacaoPedidoPeao }>('/api/peoes/pedidos', { nome, foto });
    if (!r.ok) return r;
    this.guardar([...this.ids(), r.pedido.id]);
    this.lista = [...this.lista, r.pedido];
    return { ok: true };
  }

  /** Tira da tela inicial um pedido já decidido. */
  dispensar(id: PeaoExtra): void {
    this.guardar(this.ids().filter((i) => i !== id));
    this.lista = this.lista.filter((p) => p.id !== id);
  }
}

export const meusPedidos = new MeusPedidos();
