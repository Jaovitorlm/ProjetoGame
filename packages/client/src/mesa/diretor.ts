// Diretor de câmera: decide para onde a câmera olha conforme o que está acontecendo na mesa. Sem WebGL e sem
// acoplamento com a cena: recebe passos da fila e posições de peões e devolve um alvo (x, z, zoom) a cada quadro.
import type { JogadorId } from '@bi/shared';
import type { LayoutMesa } from './camera';
import type { Passo } from './fila';
import { poseDaCasa } from './geometria';

export type Foco = { tipo: 'ponto'; x: number; z: number } | { tipo: 'jogador'; id: JogadorId };

export interface Enquadramento {
  foco: Foco;
  /** 0 = visão padrão, 1 = bem perto. */
  zoom: number;
  /** Um enquadramento só toma o lugar de outro de prioridade maior se o outro já terminou. */
  prioridade: number;
  /** Segundos que a câmera fica no lugar depois que o passo termina (evita ir e voltar entre passos seguidos). */
  segurar: number;
}

export interface AlvoDaCamera {
  x: number;
  z: number;
  zoom: number;
}

/** Na tela principal o zoom é moderado, para ainda mostrar o contexto do tabuleiro. */
const FATOR_DE_ZOOM: Record<LayoutMesa, number> = { pov: 1, tela: 0.55 };
const SEGUNDOS_PARADO_PARA_RETOMAR = 3.5;
const FATOR_REDUZIDO = 0.5;

const CENTRO_DOS_DADOS = { x: 0, z: 1 };

/** Mapeia um passo da fila no enquadramento que o mostra melhor, ou null se o passo não pede câmera. */
export function enquadramentoDoPasso(passo: Passo): Enquadramento | null {
  switch (passo.tipo) {
    case 'dados':
      return { foco: { tipo: 'ponto', ...CENTRO_DOS_DADOS }, zoom: 0.5, prioridade: 2, segurar: 0.6 };
    case 'mover':
      return { foco: { tipo: 'jogador', id: passo.jogador }, zoom: 0.6, prioridade: 2, segurar: 0.5 };
    case 'comprar':
    case 'construir':
    case 'hipoteca': {
      const { x, z } = poseDaCasa(passo.pos);
      return { foco: { tipo: 'ponto', x, z }, zoom: 0.8, prioridade: 1, segurar: 0.5 };
    }
    case 'sacar':
      return { foco: { tipo: 'jogador', id: passo.jogador }, zoom: 0.5, prioridade: 2, segurar: 0.3 };
    case 'roleta':
      return { foco: { tipo: 'ponto', x: 0, z: 0.2 }, zoom: 0.35, prioridade: 3, segurar: 0.6 };
    case 'destaque':
      return { foco: { tipo: 'jogador', id: passo.jogador }, zoom: 0.6, prioridade: 1, segurar: 0.4 };
    case 'moedas':
    case 'marco':
      return null;
  }
}

interface Ativo {
  token: number;
  enquadramento: Enquadramento;
  /** Quando o passo terminou, quanto tempo ainda falta segurar; null enquanto o passo roda. */
  restante: number | null;
}

export interface OpcoesDoDiretor {
  /** "Câmera automática" do menu. */
  ativo: boolean;
  /** Efeitos reduzidos: movimentos mais curtos. */
  reduzido: boolean;
}

export class DiretorDeCamera {
  private atual: Ativo | null = null;
  private proximoToken = 1;
  private parado = SEGUNDOS_PARADO_PARA_RETOMAR;
  private ativo: boolean;
  private reduzido: boolean;

  constructor(private readonly layout: LayoutMesa, opcoes: OpcoesDoDiretor) {
    this.ativo = opcoes.ativo;
    this.reduzido = opcoes.reduzido;
  }

  definirAtivo(ativo: boolean): void {
    this.ativo = ativo;
  }

  definirReduzido(reduzido: boolean): void {
    this.reduzido = reduzido;
  }

  /** Começa um enquadramento. Devolve o token para `encerrar` (0 se não entrou: nulo ou de prioridade menor). */
  iniciar(enquadramento: Enquadramento | null): number {
    if (!enquadramento) return 0;
    const em = this.atual;
    if (em && em.restante === null && em.enquadramento.prioridade > enquadramento.prioridade) return 0;
    const token = this.proximoToken++;
    this.atual = { token, enquadramento, restante: null };
    return token;
  }

  /** O passo terminou: a câmera segura o enquadramento por mais um instante e depois volta ao padrão. */
  encerrar(token: number): void {
    if (token !== 0 && this.atual?.token === token) this.atual.restante = this.atual.enquadramento.segurar;
  }

  /** "Pular animação": a câmera volta ao padrão agora. */
  soltarTudo(): void {
    this.atual = null;
  }

  /** O jogador mexeu na câmera (arrastar, pinça, toque): a câmera automática espera ele ficar parado. */
  interagir(): void {
    this.parado = 0;
  }

  /** Alvo desta fração de tempo, ou null para a câmera ficar na visão padrão (ou com o jogador). */
  atualizar(dt: number, posicaoDoJogador: (id: JogadorId) => { x: number; z: number } | null): AlvoDaCamera | null {
    this.parado += dt;
    const em = this.atual;
    if (em && em.restante !== null) {
      em.restante -= dt;
      if (em.restante <= 0) this.atual = null;
    }
    const agora = this.atual;
    if (!agora || !this.ativo || this.parado < SEGUNDOS_PARADO_PARA_RETOMAR) return null;
    const { foco, zoom } = agora.enquadramento;
    const ponto = foco.tipo === 'ponto' ? foco : posicaoDoJogador(foco.id);
    if (!ponto) return null;
    return { x: ponto.x, z: ponto.z, zoom: zoom * FATOR_DE_ZOOM[this.layout] * (this.reduzido ? FATOR_REDUZIDO : 1) };
  }
}
