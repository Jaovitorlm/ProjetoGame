// Conexão com o servidor (Socket.IO) e estado reativo do cliente.
// O servidor decide tudo: aqui só enviamos intenções e guardamos o que ele manda.
import { io, type Socket } from 'socket.io-client';
import {
  ESTACOES,
  type Acao, type Ack, type Carta, type ClienteParaServidor, type Estacao, type EstadoPrivado, type EstadoPublico,
  type Evento, type JogadorId, type PacoteEstado, type Peao, type Regras, type ResumoSala, type SalaPublica,
  type ServidorParaCliente,
} from '@bi/shared';
import { montarDemo } from './demo';
import { eventoEnvolve } from './jogadores';
import { somCurto, somSuaVez, vibrar } from './som';

/** Quem anima o jogo recebe cada estado novo junto com os eventos que o produziram. */
type OuvinteDeLote = (publico: EstadoPublico, eventos: Evento[]) => void;

type SocketJogo = Socket<ServidorParaCliente, ClienteParaServidor>;

/** Jogador (celular) ou tela principal. */
export type TipoCliente = 'jogador' | 'tela';

export interface ItemFeed {
  id: number;
  texto: string;
  hora: number;
  minha: boolean;
}

export interface Toast {
  id: number;
  texto: string;
  tipo: 'info' | 'erro' | 'ok';
}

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
  enviando = $state(false);

  sala = $state.raw<SalaPublica | null>(null);
  publico = $state.raw<EstadoPublico | null>(null);
  privado = $state.raw<EstadoPrivado | null>(null);
  meuId = $state<JogadorId | null>(null);

  feed = $state<ItemFeed[]>([]);
  toasts = $state<Toast[]>([]);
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
  /** O servidor já reconhece esta conexão (resume, criar/entrar ou tela_entrar aceitos). */
  private anexado = false;
  /** O próximo estado é o primeiro depois de um resume: avisar "Sua vez!" se for a vez (ex.: após recarregar). */
  private avisarVezAoRetomar = false;
  private timerFaixa: ReturnType<typeof setTimeout> | null = null;
  private timerRetomar: ReturnType<typeof setTimeout> | null = null;
  private timersToast = new Map<number, ReturnType<typeof setTimeout>>();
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
    return lerLocal(CHAVES.peao) as Peao | null;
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
    this.sala = sala;
    if (sala.status === 'lobby') this.publico = null;
  }

  private receberEstado(pacote: PacoteEstado): void {
    if (this.suspenso) return;
    const anterior = this.publico;
    const novo = pacote.publico;
    if (anterior && anterior.id === novo.id && novo.versao < anterior.versao) return;
    this.publico = novo;
    if (pacote.privado) this.privado = pacote.privado;
    const retomou = this.avisarVezAoRetomar;
    this.avisarVezAoRetomar = false;
    // Reconexão chega sem eventos: o resumo começa pelo fim do histórico.
    if (this.feed.length === 0 && !pacote.eventos?.length) this.semearFeed(novo);
    const alertou = this.processarEventos(pacote.eventos ?? []);
    for (const ouvinte of this.ouvintesDeLote) ouvinte(novo, pacote.eventos ?? []);
    const agora = novo.jogadores[novo.vez]?.id;
    if (alertou || !this.meuId || agora !== this.meuId || novo.fase === 'fim') return;
    const trocouAVez = !!anterior && anterior.jogadores[anterior.vez]?.id !== agora;
    if (retomou || trocouAVez) this.alertarSuaVez();
  }

  /**
   * O motor escreve cada linha do histórico como evento 'mensagem', logo depois dos eventos estruturados
   * daquele passo. A linha é "minha" quando o último evento estruturado antes dela me envolve.
   * Devolve true se disparou o aviso de "Sua vez!".
   */
  private processarEventos(eventos: Evento[]): boolean {
    let alertou = false;
    let envolveMe = false;
    for (const ev of eventos) {
      if (ev.tipo === 'mensagem') {
        this.adicionarFeed(ev.texto, envolveMe);
        continue;
      }
      envolveMe = !!this.meuId && eventoEnvolve(ev, this.meuId);
      if (this.processarEvento(ev)) alertou = true;
    }
    return alertou;
  }

  /** Devolve true se disparou o aviso de "Sua vez!". */
  private processarEvento(ev: Evento): boolean {
    switch (ev.tipo) {
      case 'dados':
        this.rolagem++;
        somCurto('dados');
        break;
      case 'carta':
        this.cartaAberta = { carta: ev.carta, jogador: ev.jogador };
        somCurto('carta');
        break;
      case 'roleta':
        // Com tela principal, a roleta gira lá; o celular só mostra o resultado.
        if (this.modoControle) {
          const est = ESTACOES[ev.resultado];
          const continua = ev.resultado === ev.anterior ? ' (continua)' : '';
          this.aviso(`🎡 Roleta: ${est.emoji} ${est.nome}${continua}`, 'info');
        } else {
          this.roleta = { resultado: ev.resultado, anterior: ev.anterior, jogador: ev.jogador, id: proximoId++ };
        }
        break;
      case 'recebeu':
      case 'passou_inicio':
        if (ev.jogador === this.meuId) somCurto('moeda');
        break;
      case 'pagou':
        if (ev.para === this.meuId) somCurto('moeda');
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
    somSuaVez();
    vibrar([180, 80, 180]);
    if (this.timerFaixa) clearTimeout(this.timerFaixa);
    this.timerFaixa = setTimeout(() => (this.faixaSuaVez = false), 2600);
  }

  aviso(texto: string, tipo: Toast['tipo'] = 'info'): void {
    const id = proximoId++;
    const todos = [...this.toasts, { id, texto, tipo }];
    for (const saiu of todos.slice(0, -3)) this.tirarToast(saiu.id);
    this.toasts = todos.slice(-3);
    if (tipo === 'erro') {
      somCurto('erro');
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
    this.cartaAberta = null;
    this.roleta = null;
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

  async trocarPeao(peao: Peao): Promise<void> {
    if (this.demo) return this.avisoDemo();
    const r = await this.pedir('trocar_peao', { peao });
    if (!r.ok) this.aviso(r.erro, 'erro');
    else gravarLocal(CHAVES.peao, peao);
  }

  async configurarRegras(regras: Partial<Regras>): Promise<void> {
    if (this.demo) {
      if (this.sala) this.sala = { ...this.sala, regras: { ...this.sala.regras, ...regras } };
      return;
    }
    const r = await this.pedir('configurar_regras', { regras });
    if (!r.ok) this.aviso(r.erro, 'erro');
  }

  async iniciarPartida(): Promise<void> {
    if (this.demo) return this.avisoDemo();
    const r = await this.pedir('iniciar_partida');
    if (!r.ok) this.aviso(r.erro, 'erro');
  }

  /** Envia uma intenção de jogo e marca `enviando` até a resposta. Devolve true se o servidor aceitou. */
  async acao(acao: Acao): Promise<boolean> {
    if (this.demo) {
      this.avisoDemo();
      return false;
    }
    this.enviando = true;
    const r = await this.pedir('acao', acao);
    this.enviando = false;
    if (!r.ok) {
      this.aviso(r.erro === SEM_RESPOSTA ? 'Sem conexão com o servidor. Tentando de novo...' : r.erro, 'erro');
      return false;
    }
    return true;
  }

  async entrarComoTela(codigo: string): Promise<boolean> {
    const sala = codigo.trim().toUpperCase();
    this.telaSala = sala;
    gravarLocal(CHAVES.telaSala, sala);
    const r = await this.pedir('tela_entrar', { sala });
    if (!r.ok) {
      if (r.erro !== SEM_RESPOSTA) {
        this.telaSala = null;
        gravarLocal(CHAVES.telaSala, null);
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
    gravarLocal(CHAVES.telaSala, null);
    this.sala = null;
    this.publico = null;
    this.feed = [];
  }

  get telaSalaSalva(): string | null {
    return lerLocal(CHAVES.telaSala);
  }

  async listarSalas(): Promise<ResumoSala[]> {
    const r = await this.pedir<{ salas: ResumoSala[] }>('listar_salas');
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
    this.processarEventos(d.eventos);
  }

  private avisoDemo(): void {
    this.aviso('Modo demonstração: nada foi enviado ao servidor.', 'info');
  }
}

const SEM_RESPOSTA = 'Sem resposta do servidor.';

export const jogo = new Jogo();
