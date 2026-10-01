// Conexão com o servidor (Socket.IO) e estado reativo do cliente.
// O servidor decide tudo: aqui só enviamos intenções e guardamos o que ele manda.
import { io, type Socket } from 'socket.io-client';
import type {
  Acao, Carta, ClienteParaServidor, Estacao, EstadoPrivado, EstadoPublico, Evento,
  JogadorId, PacoteEstado, Peao, Regras, SalaPublica, ServidorParaCliente,
} from '@bi/shared';
import { montarDemo } from './demo';
import { somCurto, somSuaVez, vibrar } from './som';

type SocketJogo = Socket<ServidorParaCliente, ClienteParaServidor>;
type Resposta<T = {}> = ({ ok: true } & T) | { ok: false; erro: string };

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
  tipo: 'jogador' | 'tela' = 'jogador';
  demo = $state(false);
  conectado = $state(false);
  /** Já conectou ao menos uma vez (para não mostrar "Reconectando..." na abertura). */
  jaConectou = $state(false);
  retomando = $state(false);
  /** O servidor derrubou esta conexão porque o mesmo jogador entrou por outro aparelho ou aba. */
  derrubado = $state(false);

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

  private socket: SocketJogo | null = null;
  private telaSala: string | null = null;
  private timerFaixa: ReturnType<typeof setTimeout> | null = null;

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

  // ------------------------------------------------------------ conexão

  iniciar(tipo: 'jogador' | 'tela'): void {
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
      // Reconectar sozinho aqui faria as duas abas ficarem se derrubando.
      if (motivo === 'io server disconnect') this.derrubado = true;
    });
    s.on('sala', (sala) => this.receberSala(sala));
    s.on('estado', (pacote) => this.receberEstado(pacote));
    s.on('aviso', (texto) => this.aviso(texto, 'info'));

    if (tipo === 'jogador' && this.token && this.salaSalva) this.retomando = true;

    const aoVoltar = () => {
      if (document.visibilityState !== 'visible' || this.derrubado) return;
      if (!s.connected) s.connect();
      else void this.reanexar();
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
    if (!token || !sala) {
      this.retomando = false;
      return;
    }
    this.retomando = !this.sala;
    const r = await this.pedir<{ jogador: JogadorId }>('resume', { sala, token });
    this.retomando = false;
    if (r.ok) {
      this.meuId = r.jogador;
      gravarLocal(CHAVES.jogador, r.jogador);
    } else if (r.erro !== SEM_RESPOSTA) {
      this.esquecerSala();
      this.aviso(`Não deu para voltar à sala ${sala}: ${r.erro}`, 'erro');
    }
  }

  private async pedir<T = {}>(evento: keyof ClienteParaServidor, ...args: unknown[]): Promise<Resposta<T>> {
    const s = this.socket;
    if (!s || !s.connected) return { ok: false, erro: SEM_RESPOSTA };
    try {
      // Tipagem do emitWithAck com eventos variados fica complexa: o contrato está em protocolo.ts.
      const r = await (s.timeout(8000) as unknown as { emitWithAck: (e: string, ...a: unknown[]) => Promise<Resposta<T>> })
        .emitWithAck(evento, ...args);
      return r ?? { ok: false, erro: 'Resposta vazia do servidor.' };
    } catch {
      return { ok: false, erro: SEM_RESPOSTA };
    }
  }

  private receberSala(sala: SalaPublica): void {
    this.sala = sala;
    if (sala.status === 'lobby') this.publico = null;
  }

  private receberEstado(pacote: PacoteEstado): void {
    const anterior = this.publico;
    const novo = pacote.publico;
    if (anterior && anterior.id === novo.id && novo.versao < anterior.versao) return;
    this.publico = novo;
    if (pacote.privado) this.privado = pacote.privado;
    // Reconexão chega sem eventos: o resumo começa pelo fim do histórico.
    if (this.feed.length === 0 && !pacote.eventos?.length) this.semearFeed(novo);
    let alertou = false;
    for (const ev of pacote.eventos ?? []) {
      if (this.processarEvento(ev)) alertou = true;
    }
    if (!alertou && anterior && this.meuId && novo.fase !== 'fim') {
      const antes = anterior.jogadores[anterior.vez]?.id;
      const agora = novo.jogadores[novo.vez]?.id;
      if (antes !== agora && agora === this.meuId) this.alertarSuaVez();
    }
  }

  /** Devolve true se disparou o aviso de "Sua vez!". */
  private processarEvento(ev: Evento): boolean {
    switch (ev.tipo) {
      // O motor já escreve cada linha do histórico como evento 'mensagem': o resumo vem dele.
      case 'mensagem':
        this.adicionarFeed(ev.texto, this.mencionaMeuNome(ev.texto));
        break;
      case 'dados':
        this.rolagem++;
        somCurto('dados');
        break;
      case 'carta':
        this.cartaAberta = { carta: ev.carta, jogador: ev.jogador };
        somCurto('carta');
        break;
      case 'roleta':
        this.roleta = { resultado: ev.resultado, anterior: ev.anterior, jogador: ev.jogador, id: proximoId++ };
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

  private semearFeed(pub: EstadoPublico): void {
    for (const linha of pub.historico.slice(-8)) this.adicionarFeed(linha, this.mencionaMeuNome(linha));
  }

  private mencionaMeuNome(texto: string): boolean {
    const nome = this.eu?.nome;
    return !!nome && texto.includes(nome);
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
    this.toasts = [...this.toasts, { id, texto, tipo }].slice(-3);
    if (tipo === 'erro') {
      somCurto('erro');
      vibrar(60);
    }
    setTimeout(() => {
      this.toasts = this.toasts.filter((t) => t.id !== id);
    }, tipo === 'erro' ? 4500 : 3200);
  }

  // ------------------------------------------------------------ sala

  private lembrarSala(sala: string, token: string, jogador: JogadorId, nome: string, peao: Peao): void {
    gravarLocal(CHAVES.token, token);
    gravarLocal(CHAVES.sala, sala);
    gravarLocal(CHAVES.jogador, jogador);
    gravarLocal(CHAVES.nome, nome);
    gravarLocal(CHAVES.peao, peao);
    this.meuId = jogador;
  }

  esquecerSala(): void {
    gravarLocal(CHAVES.token, null);
    gravarLocal(CHAVES.sala, null);
    gravarLocal(CHAVES.jogador, null);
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

  /** Envia uma intenção de jogo. Devolve true se o servidor aceitou. */
  async acao(acao: Acao): Promise<boolean> {
    if (this.demo) {
      this.avisoDemo();
      return false;
    }
    const r = await this.pedir('acao', acao);
    if (!r.ok) {
      this.aviso(r.erro === SEM_RESPOSTA ? 'Sem conexão com o servidor. Tentando de novo...' : r.erro, 'erro');
      return false;
    }
    return true;
  }

  // ------------------------------------------------------------ tela principal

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
    return true;
  }

  sairDaTela(): void {
    this.telaSala = null;
    gravarLocal(CHAVES.telaSala, null);
    this.sala = null;
    this.publico = null;
    this.feed = [];
  }

  get telaSalaSalva(): string | null {
    return lerLocal(CHAVES.telaSala);
  }

  async listarSalas(): Promise<{ codigo: string; status: SalaPublica['status']; jogadores: number }[]> {
    const r = await this.pedir<{ salas: { codigo: string; status: SalaPublica['status']; jogadores: number }[] }>('listar_salas');
    return r.ok ? r.salas : [];
  }

  // ------------------------------------------------------------ demonstração

  carregarDemo(cenario: string, tipo: 'jogador' | 'tela'): void {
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
    for (const ev of d.eventos) this.processarEvento(ev);
  }

  private avisoDemo(): void {
    this.aviso('Modo demonstração: nada foi enviado ao servidor.', 'info');
  }
}

const SEM_RESPOSTA = 'Sem resposta do servidor.';


export const jogo = new Jogo();
