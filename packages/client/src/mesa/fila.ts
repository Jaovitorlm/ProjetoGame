// Fila de animações: transforma os eventos do servidor em passos e toca um de cada vez.
// O estado final de cada lote é sempre aplicado ao terminar, mesmo se a animação for pulada.
import { TEMPOS_DA_MESA, caminhoDoMovimento, type Estacao, type EstadoPublico, type Evento, type JogadorId } from '@bi/shared';

export type Passo =
  | { tipo: 'dados'; jogador: JogadorId; dados: [number, number] }
  /** `continua`: o peão segue andando num passo logo depois, então não para para achatar ao pousar. */
  | { tipo: 'mover'; jogador: JogadorId; caminho: number[]; direto: boolean; continua?: boolean }
  /** `semEsperar`: as moedas voam enquanto a fila já segue para o próximo passo (o peão não para por causa delas). */
  | { tipo: 'moedas'; de: JogadorId | null; para: JogadorId | null; valor: number; semEsperar?: boolean }
  | { tipo: 'comprar'; jogador: JogadorId; pos: number }
  | { tipo: 'construir'; pos: number; construcoes: number }
  | { tipo: 'hipoteca'; pos: number; ativa: boolean }
  /** Só segura o olhar da câmera num jogador por um instante (carta, Cadeia, falência). */
  | { tipo: 'destaque'; jogador: JogadorId; motivo: 'carta' | 'cadeia' | 'falencia'; segundos: number }
  /** A carta sai do monte do centro e vem para a tela; só depois a interface mostra a carta ou a roleta. */
  | { tipo: 'sacar'; jogador: JogadorId; monte: 'sorte_reves' | 'previsao'; carta: 'sorte' | 'reves' | null }
  /** A roleta gira até o resultado; se a estação mudou, a mesa troca céu, luz e clima. */
  | { tipo: 'roleta'; jogador: JogadorId; resultado: Estacao; anterior: Estacao }
  /** Não anima nada: avisa a interface que a fila chegou neste evento (histórico, avisos e sons entram aqui). */
  | { tipo: 'marco'; ao: () => void };

/**
 * Transforma eventos do motor em passos de animação, na mesma ordem. Eventos sem imagem são ignorados.
 * Com `marcar`, cada evento ganha um marco antes dos seus passos: a interface mostra o que aconteceu
 * (histórico, aviso, som) só quando a animação dos eventos anteriores terminou.
 */
export function planejar(eventos: Evento[], marcar?: (indice: number) => void): Passo[] {
  const passos: Passo[] = [];
  /** Eventos que um passo anterior já tratou (o Marco Zero no meio do caminho). */
  const tratados = new Set<number>();
  for (const [indice, ev] of eventos.entries()) {
    if (tratados.has(indice)) continue;
    // A carta sai do monte antes de a interface mostrá-la, por isso o passo vem antes do marco do evento.
    if (ev.tipo === 'carta') passos.push({ tipo: 'sacar', jogador: ev.jogador, monte: 'sorte_reves', carta: ev.carta.tipo });
    if (ev.tipo === 'roleta') passos.push({ tipo: 'sacar', jogador: ev.jogador, monte: 'previsao', carta: null });
    if (marcar) passos.push({ tipo: 'marco', ao: () => marcar(indice) });
    switch (ev.tipo) {
      case 'dados':
        passos.push({ tipo: 'dados', jogador: ev.jogador, dados: ev.dados });
        break;
      case 'moveu': {
        const caminho = caminhoDoMovimento(ev.de, ev.para, ev.passos, ev.direto ?? false);
        const direto = ev.direto ?? false;
        const marcoZero = caminho.indexOf(0);
        const honorarios = eventos[indice + 1];
        // Passou pelo Marco Zero no meio do caminho: o dinheiro entra na hora em que o peão pisa lá, sem o peão parar.
        if (marcoZero >= 0 && marcoZero < caminho.length - 1 && honorarios?.tipo === 'passou_inicio' && honorarios.jogador === ev.jogador) {
          passos.push({ tipo: 'mover', jogador: ev.jogador, caminho: caminho.slice(0, marcoZero + 1), direto, continua: true });
          tratados.add(indice + 1);
          if (marcar) passos.push({ tipo: 'marco', ao: () => marcar(indice + 1) });
          passos.push({ tipo: 'moedas', de: null, para: honorarios.jogador, valor: honorarios.valor, semEsperar: true });
          // A linha do histórico que o motor escreve logo depois dos honorários aparece junto com eles.
          if (eventos[indice + 2]?.tipo === 'mensagem') {
            tratados.add(indice + 2);
            if (marcar) passos.push({ tipo: 'marco', ao: () => marcar(indice + 2) });
          }
          passos.push({ tipo: 'mover', jogador: ev.jogador, caminho: caminho.slice(marcoZero + 1), direto });
          break;
        }
        if (caminho.length) passos.push({ tipo: 'mover', jogador: ev.jogador, caminho, direto });
        break;
      }
      case 'passou_inicio':
      case 'recebeu':
        passos.push({ tipo: 'moedas', de: null, para: ev.jogador, valor: ev.valor });
        break;
      case 'pagou':
        passos.push({ tipo: 'moedas', de: ev.de, para: ev.para, valor: ev.valor });
        break;
      case 'comprou':
        passos.push({ tipo: 'comprar', jogador: ev.jogador, pos: ev.pos });
        passos.push({ tipo: 'moedas', de: ev.jogador, para: null, valor: ev.preco });
        break;
      case 'incorporou':
        passos.push({ tipo: 'comprar', jogador: ev.jogador, pos: ev.pos });
        break;
      case 'construiu':
      case 'vendeu_construcao':
        passos.push({ tipo: 'construir', pos: ev.pos, construcoes: ev.construcoes });
        break;
      case 'hipotecou':
        passos.push({ tipo: 'hipoteca', pos: ev.pos, ativa: true });
        break;
      case 'deshipotecou':
        passos.push({ tipo: 'hipoteca', pos: ev.pos, ativa: false });
        break;
      case 'carta':
        passos.push({ tipo: 'destaque', jogador: ev.jogador, motivo: 'carta', segundos: TEMPOS_DA_MESA.destaque.carta });
        break;
      case 'cadeia_entrou':
        passos.push({ tipo: 'destaque', jogador: ev.jogador, motivo: 'cadeia', segundos: TEMPOS_DA_MESA.destaque.cadeia });
        break;
      case 'falencia':
        passos.push({ tipo: 'destaque', jogador: ev.jogador, motivo: 'falencia', segundos: TEMPOS_DA_MESA.destaque.falencia });
        break;
      case 'roleta':
        // O evento 'estacao' que vem logo depois já está contido neste passo.
        passos.push({ tipo: 'roleta', jogador: ev.jogador, resultado: ev.resultado, anterior: ev.anterior });
        break;
    }
  }
  return passos;
}

/** A interface acompanhando a fila de um lote: `marco(i)` quando a animação chega no evento i, `fim()` quando o lote termina. */
export interface Apresentacao {
  marco(indice: number): void;
  fim(): void;
}

export interface Lote {
  passos: Passo[];
  /** Estado verdadeiro depois dos passos: é o que a mesa mostra quando a fila esvazia. */
  publico: EstadoPublico;
  /** Hora do servidor (ms) em que a animação deve começar (a mesma do som). */
  comeca?: number;
  /** Chamado uma vez, depois do estado final do lote (mesmo se a animação foi pulada ou deu erro). */
  aoTerminar?: () => void;
}

export interface OpcoesDoPasso {
  /** Pulado: aplicar o efeito do passo sem animar. */
  instantaneo: boolean;
  /** 1 = normal. Maior que 1 = mais rápido (fila longa ou botão de acelerar). */
  velocidade: number;
}

export interface DependenciasDaFila {
  executar: (passo: Passo, opcoes: OpcoesDoPasso) => Promise<void>;
  aplicarFinal: (publico: EstadoPublico) => void;
  /** Chamado ao pular, para a cena completar os tweens que já estão em andamento. */
  aoPular: () => void;
  aoErro: (erro: unknown) => void;
  /** Espera até a hora do servidor `hora` (pular a animação também encerra a espera). */
  esperarAte?: (hora: number) => Promise<void>;
}

const LOTES_PARA_ACELERAR = 2;

export class FilaAnimacoes {
  private lotes: Lote[] = [];
  private rodando = false;
  private pulando = false;
  /** Multiplicador escolhido pelo jogador (botão de acelerar). */
  aceleracao = 1;

  constructor(private readonly deps: DependenciasDaFila) {}

  get ocupada(): boolean {
    return this.rodando;
  }

  /** Lotes esperando a vez, sem contar o que está tocando. */
  get atrasados(): number {
    return Math.max(0, this.lotes.length - 1);
  }

  /** O jogador pediu para pular: passos longos (vários pulos) devem parar no próximo ponto seguro. */
  get pulada(): boolean {
    return this.pulando;
  }

  enfileirar(lote: Lote): void {
    if (!this.rodando && lote.passos.length === 0) {
      try {
        this.deps.aplicarFinal(lote.publico);
        lote.aoTerminar?.();
      } catch (erro) {
        this.deps.aoErro(erro);
      }
      return;
    }
    this.lotes.push(lote);
    if (!this.rodando) void this.rodar();
  }

  /** Aplica já o resultado de tudo que está na fila. */
  pular(): void {
    if (!this.rodando) return;
    this.pulando = true;
    this.deps.aoPular();
  }

  private velocidade(): number {
    const atrasados = this.atrasados;
    return this.aceleracao * (atrasados >= LOTES_PARA_ACELERAR ? 2 + atrasados : 1 + atrasados * 0.5);
  }

  /** Um erro (de animação ou ao mostrar o estado) é relatado, mas não pode travar a fila. */
  private async tentar(trabalho: () => Promise<void> | void): Promise<void> {
    try {
      await trabalho();
    } catch (erro) {
      this.deps.aoErro(erro);
    }
  }

  private async rodar(): Promise<void> {
    this.rodando = true;
    try {
      while (this.lotes.length) {
        const lote = this.lotes[0];
        const { esperarAte } = this.deps;
        if (lote.comeca !== undefined && esperarAte && !this.pulando) await this.tentar(() => esperarAte(lote.comeca!));
        for (const passo of lote.passos) {
          await this.tentar(() => this.deps.executar(passo, { instantaneo: this.pulando, velocidade: this.velocidade() }));
        }
        this.lotes.shift();
        await this.tentar(() => this.deps.aplicarFinal(lote.publico));
        await this.tentar(() => lote.aoTerminar?.());
      }
    } finally {
      this.rodando = false;
      this.pulando = false;
    }
  }
}
