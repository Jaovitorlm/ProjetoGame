// Conexão com o servidor (Socket.IO) e estado reativo do cliente.
// O servidor decide tudo: aqui só enviamos intenções e guardamos o que ele manda.
import { io, type Socket } from 'socket.io-client';
import {
  ESTACOES, FOLGA_DA_JOGADA, ehPeaoExtra, ehPeaoFixo,
  type Acao, type Ack, type Carta, type ClienteParaServidor, type Estacao, type EstadoPrivado, type EstadoPublico,
  type CredencialSala, type Evento, type JogadorId, type PacoteEstado, type Peao, type PeaoExtraPublico, type Regras, type ResumoSala, type SalaPublica,
  type ServidorParaCliente,
} from '@bi/shared';
import { montarDemo } from './demo';
import { ApresentacaoDeLote, agendaDoLote } from './apresentacao';
import { avisoDoEvento, duracaoDaAnimacao, type Destaque } from './destaques';
import { eventoEnvolve, nomeJogador } from './jogadores';
import type { Apresentacao } from '../mesa/fila';
import { abafarMusica, tocarEfeito, vibrar } from './som';
import { sonsDoLote } from './audio/eventosSom';
import { agoraNoServidor, definirDesvioDoRelogio, desvioDasAmostras, segundosAte, type AmostraDoRelogio } from './relogio';
import { comDinheiroAdiantado, variacoesDeDinheiro } from './dinheiro';

/** Quem anima o jogo recebe cada estado novo junto com os eventos que o produziram. */
/** `comeca`: hora do servidor (ms) em que a animação do lote começa, junto com o som, em todos os aparelhos. */
type OuvinteDeLote = (publico: EstadoPublico, eventos: Evento[], apresentacao?: Apresentacao, comeca?: number) => void;

type SocketJogo = Socket<ServidorParaCliente, ClienteParaServidor>;

/** Jogador (celular) ou tela principal. */
export type TipoCliente = 'jogador' | 'tela';

export interface ItemFeed {
  id: number;
  texto: string;
  hora: number;
  minha: boolean;
}

export type DestaqueNaFila = Destaque & { id: number };

export interface Toast {
  id: number;
  texto: string;
  tipo: 'info' | 'erro' | 'ok';
}

/** No modo controle, quanto o celular espera no máximo pela animação da tela principal antes de mostrar o estado novo. */
const TETO_DA_ESPERA_NO_CONTROLE_MS = 6000;
/** Pedidos de hora ao conectar: a resposta mais rápida dá o acerto do relógio. */
const AMOSTRAS_DO_RELOGIO = 5;

const CHAVES = {
  token: 'bi.token',
  sala: 'bi.sala',
  jogador: 'bi.jogador',
  nome: 'bi.nome',
  peao: 'bi.peao',
  telaSala: 'bi.telaSala',
  suspenso: 'bi.suspenso',
};

export function lerLocal(chave: string): string | null {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}

export function gravarLocal(chave: string, valor: string | null): void {
  try {
    if (valor === null) localStorage.removeItem(chave);
    else localStorage.setItem(chave, valor);
  } catch {
    /* modo privado ou armazenamento bloqueado */
  }
}

let proximoId = 1;

class Jogo {
  tipo: TipoCliente = 'jogador';
  demo = $state(false);
  conectado = $state(false);
  /** Já conectou ao menos uma vez (para não mostrar "Reconectando..." na abertura). */
  jaConectou = $state(false);
  retomando = $state(false);
  /** O jogador saiu da partida de propósito (continua com a identidade salva e pode retomar). */
  suspenso = $state(lerLocal(CHAVES.suspenso) === 'sim');
  /** O servidor derrubou esta conexão porque o mesmo jogador entrou por outro aparelho ou aba. */
  derrubado = $state(false);
  /**
   * O servidor recusou a volta para a sala. O token fica guardado: o jogador decide se tenta de novo
   * ou sai, porque o erro pode ser passageiro (servidor reiniciando, sala ainda carregando).
   */
  falhaRetomar = $state.raw<{ sala: string; erro: string } | null>(null);
  /** Há uma ação enviada esperando resposta do servidor (os botões ficam desabilitados). */
  private enviandoAcao = $state(false);
  /** Há um lote de eventos ainda sendo apresentado (a animação não terminou): o estado na tela está um passo atrás. */
  private apresentando = $state(false);

  /** Botões de jogada ficam travados enquanto uma ação está a caminho ou o estado novo ainda espera a animação. */
  get enviando(): boolean {
    return this.enviandoAcao || this.apresentando;
  }

  /** Peões criados por foto que o admin aprovou (o servidor manda ao conectar e quando a lista muda). */
  peoesExtras = $state.raw<PeaoExtraPublico[]>([]);
  sala = $state.raw<SalaPublica | null>(null);
  publico = $state.raw<EstadoPublico | null>(null);
  privado = $state.raw<EstadoPrivado | null>(null);
  meuId = $state<JogadorId | null>(null);

  feed = $state<ItemFeed[]>([]);
  toasts = $state<Toast[]>([]);
  /** Cartões grandes de acontecimentos (aluguel, Incorporadora, Cadeia...), um de cada vez; o primeiro é o que está na tela. */
  destaques = $state.raw<DestaqueNaFila[]>([]);
  /** Um cartão pediu para abrir um painel da partida (a tela da partida atende e zera). */
  pedirPainel = $state<'negociar' | null>(null);
  cartaAberta = $state.raw<{ carta: Carta; jogador: JogadorId } | null>(null);
  roleta = $state.raw<{ resultado: Estacao; anterior: Estacao; jogador: JogadorId; id: number } | null>(null);
  /** Incrementa a cada "Sua vez!" (a interface usa para piscar). */
  suaVez = $state(0);
  faixaSuaVez = $state(false);
  /** Incrementa a cada rolagem de dados (para animar os dados). */
  rolagem = $state(0);
  /** A mesa 3D está na tela e anima a roleta e os dados: os avisos 2D equivalentes ficam de fora. */
  mesa3dAtiva = $state(false);

  private socket: SocketJogo | null = null;
  private telaSala: string | null = null;
  /**
   * Em /tela?assistir=1: a senha do admin, para assistir a partida sem virar tela principal
   * (os celulares continuam com a mesa). A sala assistida não fica guardada no aparelho.
   */
  assistirComo = $state<string | null>(null);
  /** O servidor já reconhece esta conexão (resume, criar/entrar ou tela_entrar aceitos). */
  private anexado = false;
  /** O próximo estado é o primeiro depois de um resume: avisar "Sua vez!" se for a vez (ex.: após recarregar). */
  private avisarVezAoRetomar = false;
  private timerFaixa: ReturnType<typeof setTimeout> | null = null;
  private timerRetomar: ReturnType<typeof setTimeout> | null = null;
  private timersToast = new Map<number, ReturnType<typeof setTimeout>>();
  /** Eventos de um lote esperando a hora de aparecer (modo controle, em que não há animação para seguir). */
  private timersDeAviso = new Set<ReturnType<typeof setTimeout>>();
  /** Lotes cujo estado novo ainda espera a animação terminar. */
  private apresentacoesPendentes = new Set<ApresentacaoDeLote>();
  /** Última versão de estado recebida (aplicada ou não), para descartar estados velhos. */
  private ultimaVersao: { id: string; versao: number } | null = null;
  /** Modo controle: quando termina a apresentação estimada do último lote. */
  private controleLivreEm = 0;
  /** O fim da partida só aparece depois que a animação do último lance terminar. */
  private salaAdiada: SalaPublica | null = null;
  private ouvintesDeLote = new Set<OuvinteDeLote>();

  get token(): string | null {
    return lerLocal(CHAVES.token);
  }

  get salaSalva(): string | null {
    return lerLocal(CHAVES.sala);
  }

  get nomeSalvo(): string {
    return lerLocal(CHAVES.nome) ?? '';
  }

  get peaoSalvo(): Peao | null {
    const salvo = lerLocal(CHAVES.peao);
    if (!salvo) return null;
    return ehPeaoFixo(salvo) || ehPeaoExtra(salvo) ? salvo : null;
  }

  get eu() {
    return this.publico?.jogadores.find((j) => j.id === this.meuId) ?? null;
  }

  get minhaVez(): boolean {
    const p = this.publico;
    return !!p && p.jogadores[p.vez]?.id === this.meuId;
  }

  get souAnfitriao(): boolean {
    return !!this.sala?.jogadores.find((j) => j.id === this.meuId)?.anfitriao;
  }

  /** Celular com tela principal ligada: sem tabuleiro, eventos só como resumo curto. */
  get modoControle(): boolean {
    return this.tipo === 'jogador' && !!this.sala?.telaPrincipalAtiva;
  }

  /** Assina os estados com seus eventos (a mesa 3D usa para animar). Devolve a função que cancela. */
  assinarLotes(ouvinte: OuvinteDeLote): () => void {
    this.ouvintesDeLote.add(ouvinte);
    return () => this.ouvintesDeLote.delete(ouvinte);
  }

  iniciar(tipo: TipoCliente): void {
    this.tipo = tipo;
    if (this.socket) return;
    const s: SocketJogo = io({ reconnectionDelay: 500, reconnectionDelayMax: 3000 });
    this.socket = s;

    s.on('connect', () => {
      this.conectado = true;
      this.jaConectou = true;
      void this.reanexar();
      void this.acertarRelogio();
    });
    s.on('disconnect', (motivo) => {
      this.conectado = false;
      this.anexado = false;
      // Reconectar sozinho aqui faria as duas abas ficarem se derrubando.
      if (motivo === 'io server disconnect') this.derrubado = true;
    });
    s.on('sala', (sala) => this.receberSala(sala));
    s.on('estado', (pacote) => this.receberEstado(pacote));
    s.on('aviso', (texto) => this.aviso(texto, 'info'));
    s.on('sala_fechada', (codigo) => this.aoFecharSala(codigo));
    s.on('peoes', (lista) => (this.peoesExtras = lista));

    if (tipo === 'jogador' && this.token && this.salaSalva && !this.suspenso) this.retomando = true;

    const aoVoltar = () => {
      if (document.visibilityState !== 'visible' || this.derrubado) return;
      if (!s.connected) s.connect();
      else if (!this.anexado && !this.suspenso) void this.reanexar();
    };
    document.addEventListener('visibilitychange', aoVoltar);
    window.addEventListener('pageshow', aoVoltar);
    window.addEventListener('online', aoVoltar);
  }

  /** Retoma o jogo neste aparelho depois de ter sido derrubado por outra aba. */
  jogarAqui(): void {
    this.derrubado = false;
    this.socket?.connect();
  }

  /** Reapresenta a identidade ao servidor (Safari derruba a conexão quando a tela bloqueia). */
  private async reanexar(): Promise<void> {
    if (this.tipo === 'tela') {
      if (this.telaSala) await this.entrarComoTela(this.telaSala);
      return;
    }
    const token = this.token;
    const sala = this.salaSalva;
    if (this.suspenso) return;
    if (!token || !sala) {
      this.retomando = false;
      return;
    }
    if (this.timerRetomar) clearTimeout(this.timerRetomar);
    this.retomando = !this.sala;
    // O estado pode chegar antes da resposta do resume: o id salvo já identifica de quem é a vez.
    this.meuId ??= lerLocal(CHAVES.jogador);
    this.avisarVezAoRetomar = true;
    const r = await this.pedir<{ jogador: JogadorId }>('resume', { sala, token });
    this.retomando = false;
    if (r.ok) {
      this.anexado = true;
      this.falhaRetomar = null;
      this.meuId = r.jogador;
      gravarLocal(CHAVES.jogador, r.jogador);
      return;
    }
    this.avisarVezAoRetomar = false;
    if (r.erro === SEM_RESPOSTA) {
      // Erro passageiro: tenta de novo sozinho (a reconexão do socket também chama reanexar).
      this.timerRetomar = setTimeout(() => {
        if (this.socket?.connected && !this.anexado) void this.reanexar();
      }, 3000);
    } else {
      this.falhaRetomar = { sala, erro: r.erro };
    }
  }

  /** Botão "Tentar de novo" da tela de falha ao voltar para a sala. */
  tentarRetomar(): void {
    this.falhaRetomar = null;
    this.retomando = true;
    if (this.socket?.connected) void this.reanexar();
    else this.socket?.connect();
  }

  private agendarSons(eventos: Evento[], hora: number): void {
    if (!eventos.length) return;
    const ouvinte = { meuId: this.meuId, tela: this.tipo === 'tela', modoControle: this.modoControle };
    const daqui = segundosAte(hora);
    for (const som of sonsDoLote(eventos, ouvinte)) tocarEfeito(som.efeito, daqui + som.aos);
  }

  /** Mede algumas vezes a hora do servidor: os sons de cada jogada tocam por ela, juntos em todos os aparelhos. */
  private async acertarRelogio(): Promise<void> {
    const amostras: AmostraDoRelogio[] = [];
    for (let i = 0; i < AMOSTRAS_DO_RELOGIO; i++) {
      const enviado = Date.now();
      const r = await this.pedir<{ agora: number }>('hora');
      if (!r.ok) return;
      amostras.push({ enviado, servidor: r.agora, recebido: Date.now() });
    }
    const desvio = desvioDasAmostras(amostras);
    if (desvio !== null) definirDesvioDoRelogio(desvio);
  }

  private async pedir<T = {}>(evento: keyof ClienteParaServidor, ...args: unknown[]): Promise<Ack<T>> {
    const s = this.socket;
    if (!s || !s.connected) return { ok: false, erro: SEM_RESPOSTA };
    try {
      // Tipagem do emitWithAck com eventos variados fica complexa: o contrato está em protocolo.ts.
      const r = await (s.timeout(8000) as unknown as { emitWithAck: (e: string, ...a: unknown[]) => Promise<Ack<T>> })
        .emitWithAck(evento, ...args);
      return r ?? { ok: false, erro: 'Resposta vazia do servidor.' };
    } catch {
      return { ok: false, erro: SEM_RESPOSTA };
    }
  }

  private receberSala(sala: SalaPublica): void {
    if (this.suspenso) return;
    if (sala.status === 'fim' && this.apresentacoesPendentes.size > 0) {
      this.salaAdiada = sala;
      return;
    }
    this.salaAdiada = null;
    this.sala = sala;
    if (sala.status === 'lobby') this.publico = null;
  }

  private receberEstado(pacote: PacoteEstado): void {
    if (this.suspenso) return;
    const novo = pacote.publico;
    const eventos = pacote.eventos ?? [];
    const visto = this.ultimaVersao;
    if (visto && visto.id === novo.id && novo.versao < visto.versao) return;
    this.ultimaVersao = { id: novo.id, versao: novo.versao };
    const retomou = this.avisarVezAoRetomar;
    this.avisarVezAoRetomar = false;
    // Reconexão chega sem eventos: o resumo começa pelo fim do histórico.
    if (this.feed.length === 0 && !eventos.length) this.semearFeed(novo);

    // O som não espera a animação deste aparelho: toca na hora do servidor, junto com os outros celulares da sala,
    // mesmo se alguém pular ou acelerar.
    const comeca = (pacote.hora ?? agoraNoServidor()) + FOLGA_DA_JOGADA * 1000;
    this.agendarSons(eventos, comeca);

    // Cada acontecimento aparece (histórico, aviso) quando a animação chega nele; o estado novo (dinheiro,
    // botões) só entra no fim. Sem animação nenhuma para seguir, tudo entra de uma vez.
    const lote = { envolveMe: false, alertou: false };
    const apresentacao = new ApresentacaoDeLote(
      eventos.length,
      (i) => this.apresentarEvento(eventos[i], novo, lote),
      () => {
        this.apresentacoesPendentes.delete(apresentacao);
        this.apresentando = this.apresentacoesPendentes.size > 0;
        this.aplicarEstado(novo, pacote.privado, retomou, lote);
        if (!this.apresentacoesPendentes.size && this.salaAdiada) this.receberSala(this.salaAdiada);
      },
    );
    const modo = this.modoDeApresentacao(eventos.length);
    if (modo === 'imediato') {
      apresentacao.fim();
      for (const ouvinte of this.ouvintesDeLote) ouvinte(novo, eventos);
      return;
    }
    this.apresentacoesPendentes.add(apresentacao);
    this.apresentando = true;
    if (modo === 'mesa') {
      for (const ouvinte of this.ouvintesDeLote) ouvinte(novo, eventos, apresentacao, comeca);
    } else {
      this.agendarPorEstimativa(eventos, apresentacao);
    }
  }

  /**
   * 'mesa': a mesa 3D deste aparelho dita o ritmo. 'controle': a mesa está em outro aparelho, então se estima o tempo.
   * 'imediato': nada para esperar. Lotes que chegam com algo ainda em apresentação esperam a vez, para o estado nunca andar para trás.
   */
  private modoDeApresentacao(totalDeEventos: number): 'mesa' | 'controle' | 'imediato' {
    if (this.demo) return 'imediato';
    const esperando = this.apresentacoesPendentes.size > 0;
    if (this.mesa3dAtiva && this.ouvintesDeLote.size > 0) return totalDeEventos > 0 || esperando ? 'mesa' : 'imediato';
    if (this.modoControle) return totalDeEventos > 0 || esperando ? 'controle' : 'imediato';
    return 'imediato';
  }

  private agendarPorEstimativa(eventos: Evento[], apresentacao: ApresentacaoDeLote): void {
    const { atrasos, total } = agendaDoLote(eventos, duracaoDaAnimacao, TETO_DA_ESPERA_NO_CONTROLE_MS, (ev) => ev.tipo === 'roleta');
    const agora = Date.now();
    const inicio = Math.max(0, this.controleLivreEm - agora);
    this.controleLivreEm = agora + inicio + total;
    eventos.forEach((_, i) => this.agendar(inicio + atrasos[i], () => apresentacao.marco(i)));
    this.agendar(inicio + total, () => apresentacao.fim());
  }

  private agendar(ms: number, fazer: () => void): void {
    const timer = setTimeout(() => {
      this.timersDeAviso.delete(timer);
      fazer();
    }, ms);
    this.timersDeAviso.add(timer);
  }

  /** A mesa 3D saiu da tela: o que ainda esperava a animação entra de uma vez. */
  liberarApresentacoes(): void {
    for (const apresentacao of [...this.apresentacoesPendentes]) apresentacao.fim();
  }

  private aplicarEstado(novo: EstadoPublico, privado: EstadoPrivado | undefined, retomou: boolean, lote: { alertou: boolean }): void {
    const anterior = this.publico;
    this.publico = novo;
    if (privado) this.privado = privado;
    // Partida acabada: nenhuma roleta de antes pode girar de novo por cima da tela de fim.
    if (novo.fase === 'fim') this.roleta = null;
    const agora = novo.jogadores[novo.vez]?.id;
    if (lote.alertou || !this.meuId || agora !== this.meuId || novo.fase === 'fim') return;
    const trocouAVez = !!anterior && anterior.jogadores[anterior.vez]?.id !== agora;
    if (retomou || trocouAVez) this.alertarSuaVez();
  }

  /**
   * Mostra um evento do lote. O motor escreve cada linha do histórico como evento 'mensagem', logo depois dos eventos
   * estruturados daquele passo: a linha é "minha" quando o último evento estruturado antes dela me envolve.
   */
  private apresentarEvento(ev: Evento, pub: EstadoPublico | null, lote: { envolveMe: boolean; alertou: boolean }): void {
    if (ev.tipo === 'mensagem') {
      this.adicionarFeed(ev.texto, lote.envolveMe);
      return;
    }
    lote.envolveMe = !!this.meuId && eventoEnvolve(ev, this.meuId);
    if (this.processarEvento(ev)) lote.alertou = true;
    // O saldo acompanha a animação (Marco Zero, aluguel, compra); o estado verdadeiro entra no fim do lote e vale.
    if (this.publico) this.publico = comDinheiroAdiantado(this.publico, variacoesDeDinheiro(ev));
    const aviso = avisoDoEvento(ev, { meuId: this.tipo === 'tela' ? null : this.meuId, nome: (id) => nomeJogador(pub, id) });
    if (aviso?.nivel === 'grande') this.empilharDestaque(aviso.destaque);
    else if (aviso) this.aviso(aviso.texto, aviso.tipo);
  }

  private empilharDestaque(d: Destaque): void {
    this.destaques = [...this.destaques, { ...d, id: proximoId++ }].slice(-4);
    abafarMusica(2);
    if (d.tom === 'ruim') {
      vibrar([90, 40, 90]);
    }
  }

  /** Tira o cartão que está na tela (passou o tempo ou o jogador tocou nele). */
  dispensarDestaque(): void {
    this.destaques = this.destaques.slice(1);
  }

  private limparAvisos(): void {
    for (const t of this.timersDeAviso) clearTimeout(t);
    this.timersDeAviso.clear();
    this.apresentacoesPendentes.clear();
    this.apresentando = false;
    this.salaAdiada = null;
    this.ultimaVersao = null;
    this.controleLivreEm = 0;
    this.destaques = [];
    this.cartaAberta = null;
    this.roleta = null;
  }

  /** Devolve true se disparou o aviso de "Sua vez!". */
  private processarEvento(ev: Evento): boolean {
    switch (ev.tipo) {
      case 'dados':
        this.rolagem++;
        break;
      case 'carta':
        this.cartaAberta = { carta: ev.carta, jogador: ev.jogador };
        abafarMusica(2.5);
        break;
      case 'roleta':
        // Com tela principal, a roleta gira lá; o celular só mostra o resultado.
        if (this.modoControle) {
          const est = ESTACOES[ev.resultado];
          const continua = ev.resultado === ev.anterior ? ' (continua)' : '';
          this.aviso(`🎡 Roleta: ${est.emoji} ${est.nome}${continua}`, 'info');
        } else if (!this.mesa3dAtiva) {
          // Com a mesa 3D, a roleta gira no cartaz dela. Guardar a reserva 2D aqui fazia uma roleta antiga
          // girar depois, quando a mesa saía da tela (ao sair da partida ou no fim).
          this.roleta = { resultado: ev.resultado, anterior: ev.anterior, jogador: ev.jogador, id: proximoId++ };
        }
        break;
      case 'vez':
        if (ev.jogador === this.meuId) {
          this.alertarSuaVez();
          return true;
        }
        break;
    }
    return false;
  }

  /** O histórico é só texto: sem eventos estruturados, nenhuma linha é marcada como minha. */
  private semearFeed(pub: EstadoPublico): void {
    for (const linha of pub.historico.slice(-8)) this.adicionarFeed(linha);
  }

  adicionarFeed(texto: string, minha = false): void {
    this.feed = [{ id: proximoId++, texto, hora: Date.now(), minha }, ...this.feed].slice(0, 40);
  }

  alertarSuaVez(): void {
    this.suaVez++;
    this.faixaSuaVez = true;
    tocarEfeito('sua_vez');
    vibrar([180, 80, 180]);
    if (this.timerFaixa) clearTimeout(this.timerFaixa);
    this.timerFaixa = setTimeout(() => (this.faixaSuaVez = false), 2600);
  }

  esconderFaixaSuaVez(): void {
    if (this.timerFaixa) clearTimeout(this.timerFaixa);
    this.timerFaixa = null;
    this.faixaSuaVez = false;
  }

  aviso(texto: string, tipo: Toast['tipo'] = 'info'): void {
    const id = proximoId++;
    const todos = [...this.toasts, { id, texto, tipo }];
    for (const saiu of todos.slice(0, -3)) this.tirarToast(saiu.id);
    this.toasts = todos.slice(-3);
    if (tipo === 'erro') {
      tocarEfeito('erro');
      vibrar(60);
    }
    this.timersToast.set(id, setTimeout(() => this.tirarToast(id), tipo === 'erro' ? 4500 : 3200));
  }

  private tirarToast(id: number): void {
    const timer = this.timersToast.get(id);
    if (timer) clearTimeout(timer);
    this.timersToast.delete(id);
    this.toasts = this.toasts.filter((t) => t.id !== id);
  }

  private lembrarSala(sala: string, token: string, jogador: JogadorId, nome: string, peao: Peao): void {
    gravarLocal(CHAVES.token, token);
    gravarLocal(CHAVES.sala, sala);
    gravarLocal(CHAVES.jogador, jogador);
    gravarLocal(CHAVES.nome, nome);
    gravarLocal(CHAVES.peao, peao);
    this.meuId = jogador;
    this.suspenso = false;
    gravarLocal(CHAVES.suspenso, null);
  }

  /** Sai da partida sem perder a identidade: volta à tela inicial, onde dá para retomar com um toque. */
  suspender(): void {
    this.suspenso = true;
    gravarLocal(CHAVES.suspenso, 'sim');
    this.anexado = false;
    this.sala = null;
    this.publico = null;
    this.privado = null;
    this.feed = [];
    this.limparAvisos();
    // Conexão nova, sem sala: o servidor passa a ver este aparelho como desconectado do jogador.
    this.socket?.disconnect();
    this.socket?.connect();
  }

  /** Link "jogar como eu" de outro aparelho: guarda a identidade do jogador para o resume entrar na partida. */
  adotarIdentidade(sala: string, token: string): void {
    gravarLocal(CHAVES.token, token);
    gravarLocal(CHAVES.sala, sala);
    gravarLocal(CHAVES.jogador, null);
    gravarLocal(CHAVES.suspenso, null);
    this.suspenso = false;
  }

  /** Volta para a partida salva neste aparelho (botão "Retomar partida" da tela inicial). */
  retomarSalva(): void {
    this.suspenso = false;
    gravarLocal(CHAVES.suspenso, null);
    this.retomando = true;
    if (this.socket?.connected) void this.reanexar();
    else this.socket?.connect();
  }

  esquecerSala(): void {
    this.suspenso = false;
    gravarLocal(CHAVES.suspenso, null);
    gravarLocal(CHAVES.token, null);
    gravarLocal(CHAVES.sala, null);
    gravarLocal(CHAVES.jogador, null);
    this.anexado = false;
    this.falhaRetomar = null;
    this.sala = null;
    this.publico = null;
    this.privado = null;
    this.meuId = null;
    this.feed = [];
    this.limparAvisos();
  }

  async criarSala(nome: string, peao: Peao): Promise<boolean> {
    const r = await this.pedir<{ sala: string; token: string; jogador: JogadorId }>('criar_sala', { nome, peao });
    if (!r.ok) {
      this.aviso(r.erro, 'erro');
      return false;
    }
    this.lembrarSala(r.sala, r.token, r.jogador, nome, peao);
    this.anexado = true;
    return true;
  }

  async entrarSala(sala: string, nome: string, peao: Peao): Promise<boolean> {
    const codigo = sala.trim().toUpperCase();
    const r = await this.pedir<{ token: string; jogador: JogadorId }>('entrar_sala', { sala: codigo, nome, peao });
    if (!r.ok) {
      this.aviso(r.erro, 'erro');
      return false;
    }
    this.lembrarSala(codigo, r.token, r.jogador, nome, peao);
    this.anexado = true;
    return true;
  }

  async sairSala(): Promise<void> {
    if (!this.demo) await this.pedir('sair_sala');
    this.esquecerSala();
  }

  /** Troca o meu peão ou, sendo anfitrião, o de um bot (`bot`). */
  async trocarPeao(peao: Peao, bot?: JogadorId): Promise<void> {
    if (this.demo) return this.avisoDemo();
    const r = await this.pedir('trocar_peao', bot ? { peao, jogador: bot } : { peao });
    if (!r.ok) this.aviso(r.erro, 'erro');
    else if (!bot) gravarLocal(CHAVES.peao, peao);
  }

  async configurarRegras(regras: Partial<Regras>): Promise<void> {
    if (this.demo) {
      if (this.sala) this.sala = { ...this.sala, regras: { ...this.sala.regras, ...regras } };
      return;
    }
    const r = await this.pedir('configurar_regras', { regras });
    if (!r.ok) this.aviso(r.erro, 'erro');
  }

  async adicionarBot(): Promise<boolean> {
    if (this.demo) {
      this.avisoDemo();
      return false;
    }
    const r = await this.pedir('adicionar_bot');
    if (!r.ok) this.aviso(r.erro, 'erro');
    return r.ok;
  }

  async removerBot(jogador: JogadorId): Promise<void> {
    if (this.demo) return this.avisoDemo();
    const r = await this.pedir('remover_bot', { jogador });
    if (!r.ok) this.aviso(r.erro, 'erro');
  }

  async iniciarPartida(): Promise<void> {
    if (this.demo) return this.avisoDemo();
    const r = await this.pedir('iniciar_partida');
    if (!r.ok) this.aviso(r.erro, 'erro');
  }

  /** Envia uma intenção de jogo e marca `enviando` até a resposta. Devolve true se o servidor aceitou. */
  async acao(acao: Acao): Promise<boolean> {
    // Quem já jogou viu que é a vez dele; a faixa sairia por cima dos dados.
    this.esconderFaixaSuaVez();
    if (this.demo) {
      this.avisoDemo();
      return false;
    }
    this.enviandoAcao = true;
    const r = await this.pedir('acao', acao);
    this.enviandoAcao = false;
    if (!r.ok) {
      this.aviso(r.erro === SEM_RESPOSTA ? 'Sem conexão com o servidor. Tentando de novo...' : r.erro, 'erro');
      return false;
    }
    return true;
  }

  async entrarComoTela(codigo: string): Promise<boolean> {
    const sala = codigo.trim().toUpperCase();
    const assistir = this.assistirComo ? { assistir: true, admin: this.assistirComo } : {};
    this.telaSala = sala;
    if (!this.assistirComo) gravarLocal(CHAVES.telaSala, sala);
    const r = await this.pedir('tela_entrar', { sala, ...assistir });
    if (!r.ok) {
      if (r.erro !== SEM_RESPOSTA) {
        this.telaSala = null;
        if (!this.assistirComo) gravarLocal(CHAVES.telaSala, null);
        this.aviso(r.erro, 'erro');
      }
      return false;
    }
    this.anexado = true;
    return true;
  }

  sairDaTela(): void {
    this.anexado = false;
    this.telaSala = null;
    if (!this.assistirComo) gravarLocal(CHAVES.telaSala, null);
    this.sala = null;
    this.publico = null;
    this.feed = [];
    this.limparAvisos();
  }

  get telaSalaSalva(): string | null {
    return lerLocal(CHAVES.telaSala);
  }

  /** Alguém fechou a sala em que este aparelho estava (ou que ele guardava): volta para a tela inicial. */
  private aoFecharSala(codigo: string): void {
    if (this.tipo === 'tela') {
      if (this.telaSala === codigo) this.sairDaTela();
    } else if (this.sala?.codigo === codigo || this.salaSalva === codigo) {
      this.esquecerSala();
    } else {
      return;
    }
    this.aviso(`A partida ${codigo} foi fechada.`, 'info');
  }

  /** Credencial para fechar salas: o token deste aparelho (anfitrião) e, no aparelho do admin, a senha dele. */
  private credencialSala(admin: string | null): CredencialSala {
    return { ...(this.token ? { token: this.token } : {}), ...(admin ? { admin } : {}) };
  }

  /** Fecha a sala `codigo` no servidor (apaga a partida salva). Devolve true se fechou. */
  async fecharSala(codigo: string, admin: string | null = null): Promise<boolean> {
    const r = await this.pedir('fechar_sala', { sala: codigo, ...this.credencialSala(admin) });
    if (!r.ok) {
      this.aviso(r.erro, 'erro');
      return false;
    }
    // Se este aparelho guardava a partida fechada, não há mais o que retomar.
    if (this.salaSalva === codigo && !this.sala) this.esquecerSala();
    return true;
  }

  async listarSalas(admin: string | null = null): Promise<ResumoSala[]> {
    const r = await this.pedir<{ salas: ResumoSala[] }>('listar_salas', this.credencialSala(admin));
    return r.ok ? r.salas : [];
  }

  carregarDemo(cenario: string, tipo: TipoCliente): void {
    this.tipo = tipo;
    this.demo = true;
    this.conectado = true;
    this.jaConectou = true;
    const d = montarDemo(cenario);
    this.sala = d.sala;
    this.publico = d.publico;
    this.privado = tipo === 'tela' ? null : d.privado;
    this.meuId = tipo === 'tela' ? null : d.meuId;
    if (d.publico) this.semearFeed(d.publico);
    const loteDoDemo = { envolveMe: false, alertou: false };
    // No cenário da carta só a mesa 3D reage: a carta grande não abre sozinha, para dar para ver a carta saindo do monte.
    if (cenario !== 'carta' && cenario !== 'moedas') new ApresentacaoDeLote(d.eventos.length, (i) => this.apresentarEvento(d.eventos[i], d.publico, loteDoDemo), () => {}).fim();
    // Só estes cenários animam na mesa 3D (para revisar a roleta e a face dos dados); os demais seguem parados.
    const publico = d.publico;
    if (publico && (cenario === 'roleta' || cenario === 'carta' || cenario === 'moedas' || cenario.startsWith('roleta-') || cenario.startsWith('dados-'))) {
      setTimeout(() => this.ouvintesDeLote.forEach((ouvinte) => ouvinte(publico, d.eventos)), 1500);
    }
  }

  private avisoDemo(): void {
    this.aviso('Modo demonstração: nada foi enviado ao servidor.', 'info');
  }
}

const SEM_RESPOSTA = 'Sem resposta do servidor.';

export const jogo = new Jogo();
