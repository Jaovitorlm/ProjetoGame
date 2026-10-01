// Guarda do botão voltar: durante a partida, voltar fecha o que estiver aberto (painel, zoom) e, sem nada aberto,
// pede confirmação em vez de sair do site. Mantém sempre uma entrada extra no histórico do navegador.

export interface PilhaDoHistorico {
  pushState(dado: unknown, titulo: string): void;
  /** Estado da entrada atual do histórico (a guarda não empilha outra se já está nela). */
  readonly state?: unknown;
}

interface Camada {
  fechar: () => void;
}

export class GuardaDeVoltar {
  private readonly camadas: Camada[] = [];
  private ativa = false;
  private pedirSaida: () => void = () => {};

  constructor(private readonly historico: PilhaDoHistorico) {}

  get estaAtiva(): boolean {
    return this.ativa;
  }

  definirPedidoDeSaida(pedir: () => void): void {
    this.pedirSaida = pedir;
  }

  /** Abre a confirmação de saída (menu da partida), a mesma que o botão voltar abre. */
  solicitarSaida(): void {
    this.pedirSaida();
  }

  ativar(): void {
    if (this.ativa) return;
    this.ativa = true;
    if ((this.historico.state as { bi?: string } | null)?.bi !== 'guarda') this.historico.pushState({ bi: 'guarda' }, '');
  }

  desativar(): void {
    this.ativa = false;
    this.camadas.length = 0;
  }

  /** Registra algo que o botão voltar deve fechar antes de pedir confirmação. Devolve a função que remove o registro. */
  adicionarCamada(fechar: () => void): () => void {
    const camada = { fechar };
    this.camadas.push(camada);
    return () => {
      const i = this.camadas.indexOf(camada);
      if (i >= 0) this.camadas.splice(i, 1);
    };
  }

  /** Chamar no `popstate`: o voltar gastou a entrada extra, então ela é reposta antes de agir. */
  aoVoltar(): void {
    if (!this.ativa) return;
    this.historico.pushState({ bi: 'guarda' }, '');
    const topo = this.camadas.pop();
    if (topo) topo.fechar();
    else this.pedirSaida();
  }
}
