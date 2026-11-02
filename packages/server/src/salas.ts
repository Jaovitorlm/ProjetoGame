// Lógica das salas (lobby, reconexão, partida), sem rede. Testável isoladamente.
import { randomBytes, randomInt } from 'node:crypto';
import {
  CORES_JOGADORES,
  LISTA_PEOES,
  REGRAS_PADRAO,
  aplicarAcao as aplicarAcaoMotor,
  criarPartida as criarPartidaMotor,
  ehPeaoFixo,
  eventosVisiveis,
  jogadaDoBot,
  visaoPrivada as visaoPrivadaMotor,
  visaoPublica as visaoPublicaMotor,
} from '@bi/shared';
import type {
  Acao,
  AcaoSistema,
  Ack,
  Contexto,
  EstadoJogo,
  Evento,
  FichaDaPartida,
  FimDaSala,
  JogadorId,
  JogadorSala,
  JogadaDoBot,
  PacoteEstado,
  Peao,
  Regras,
  ResumoSala,
  SalaPublica,
} from '@bi/shared';

export const MAX_JOGADORES = 6;
export const MIN_JOGADORES = 2;
/** Nomes dos bots: cidades vizinhas, para nenhum bot se parecer com uma pessoa real. */
/** Nomes no estilo dos bots de Counter-Strike (todos começam com "Bot", para ficar claro que não é gente). */
const NOMES_BOTS = ['Bot Rick', 'Bot Jack', 'Bot Mike', 'Bot Tony', 'Bot Dave', 'Bot Steve', 'Bot Chuck', 'Bot Bobby', 'Bot Frank', 'Bot Larry', 'Bot Randy', 'Bot Buddy'];
/** Letras sem as confusas (I, O, L, U/V parecidas na fonte do celular). */
const LETRAS_CODIGO = 'ABCDEFGHJKMNPQRSTWXYZ';

export const SALA_NAO_ENCONTRADA = 'Sala não encontrada. Confira o código de 4 letras.';
/** O que o jogador vê quando algo inesperado acontece no servidor (o detalhe vai só para o log). */
export const ERRO_INTERNO = 'Deu um problema aqui no servidor, uai. Tente de novo.';


export interface JogadorInterno {
  id: JogadorId;
  nome: string;
  peao: Peao;
  cor: string;
  token: string;
  anfitriao: boolean;
  /** Controlado pelo servidor (modo solo): não tem aparelho, nunca fica desconectado e não segura o relógio. */
  bot?: boolean;
  /** Não é salvo: ao carregar do disco todos começam desconectados. */
  conectado: boolean;
  /** Momento (ms) da última desconexão; null se conectado. */
  desconectadoEm: number | null;
  /** Momento (ms) da última reconexão (para dar um fôlego no cronômetro). */
  reconectadoEm: number | null;
}

export interface Sala {
  codigo: string;
  status: SalaPublica['status'];
  jogadores: JogadorInterno[];
  regras: Regras;
  estado: EstadoJogo | null;
  criadaEm: number;
  /** Quando o anfitrião iniciou a partida (para as métricas; o `inicio` do estado anda junto com as pausas). */
  iniciadaEm: number | null;
  ultimaAtividade: number;
  terminadaEm: number | null;
  /** Por que a partida terminou, no texto do motor (para as métricas). */
  motivoFim: string | null;
  /** Quantas telas principais estão conectadas (não é salvo). */
  telas: number;
  /**
   * Desde quando a partida está pausada (nenhum jogador conectado), ou null se está correndo.
   * Enquanto pausada, o relógio da partida (fim por tempo e prazo do turno) não anda.
   */
  pausadaEm: number | null;
}

/** Formato salvo em disco. */
export interface SalaSalva {
  formato: 1;
  codigo: string;
  status: SalaPublica['status'];
  jogadores: Omit<JogadorInterno, 'conectado' | 'desconectadoEm' | 'reconectadoEm'>[];
  regras: Regras;
  estado: EstadoJogo | null;
  criadaEm: number;
  ultimaAtividade: number;
  terminadaEm: number | null;
  /** Ausentes em saves antigos. */
  pausadaEm?: number | null;
  iniciadaEm?: number | null;
  motivoFim?: string | null;
}

/** As funções do motor que o servidor usa (injetáveis nos testes). */
export interface Motor {
  criarPartida: typeof criarPartidaMotor;
  aplicarAcao: typeof aplicarAcaoMotor;
  visaoPublica: typeof visaoPublicaMotor;
  visaoPrivada: typeof visaoPrivadaMotor;
}

export const MOTOR_REAL: Motor = {
  criarPartida: criarPartidaMotor,
  aplicarAcao: aplicarAcaoMotor,
  visaoPublica: visaoPublicaMotor,
  visaoPrivada: visaoPrivadaMotor,
};

export interface OpcoesGerenciador {
  motor?: Motor;
  agora?: () => number;
  rng?: (max: number) => number;
  /** Chamado sempre que a sala muda de forma que precisa ir para o disco. */
  salvar?: (sala: SalaSalva) => void;
  /** Chamado quando a sala some (para apagar o arquivo). */
  apagar?: (codigo: string) => void;
  /** Endereço de entrada da sala (para o QR code). */
  urlSala?: (codigo: string) => string;
  /** Peões criados por foto que o admin aprovou (os fixos valem sempre). */
  peaoExtraValido?: (peao: string) => boolean;
  /** Recebe a ficha de uso da sala a cada mudança e quando ela some (métricas). */
  registrar?: (ficha: FichaDaPartida) => void;
}

const erro = (texto: string): { ok: false; erro: string } => ({ ok: false, erro: texto });

function ehAnfitriao(sala: Sala, token: unknown): boolean {
  return typeof token === 'string' && token !== '' && sala.jogadores.some((j) => j.anfitriao && j.token === token);
}


export class GerenciadorSalas {
  readonly salas = new Map<string, Sala>();
  private readonly motor: Motor;
  private readonly agora: () => number;
  private readonly rng: (max: number) => number;
  private readonly salvarFn: (sala: SalaSalva) => void;
  private readonly apagarFn: (codigo: string) => void;
  private readonly urlSala: (codigo: string) => string;
  private readonly peaoExtraValido: (peao: string) => boolean;
  private readonly registrar: (ficha: FichaDaPartida) => void;
  /** Fila de operações por sala (as ações nunca correm em paralelo dentro da mesma sala). */
  private filas = new Map<string, Promise<unknown>>();

  constructor(opcoes: OpcoesGerenciador = {}) {
    this.motor = opcoes.motor ?? MOTOR_REAL;
    this.agora = opcoes.agora ?? Date.now;
    this.rng = opcoes.rng ?? ((max) => randomInt(max));
    this.salvarFn = opcoes.salvar ?? (() => {});
    this.apagarFn = opcoes.apagar ?? (() => {});
    this.urlSala = opcoes.urlSala ?? ((codigo) => `/?sala=${codigo}`);
    this.peaoExtraValido = opcoes.peaoExtraValido ?? (() => false);
    this.registrar = opcoes.registrar ?? (() => {});
  }

  private peaoValido(peao: unknown): peao is Peao {
    return typeof peao === 'string' && (ehPeaoFixo(peao) || this.peaoExtraValido(peao));
  }

  /** Contexto do motor: sorteio com crypto.randomInt e relógio real. */
  contexto(): Contexto {
    return { rng: this.rng, agora: this.agora() };
  }

  /** Executa `fn` depois de todas as operações anteriores da mesma sala. */
  executar<T>(codigo: string, fn: () => T | Promise<T>): Promise<T> {
    const anterior = this.filas.get(codigo) ?? Promise.resolve();
    const proxima = anterior.catch(() => {}).then(fn);
    this.filas.set(codigo, proxima);
    proxima
      .catch(() => {})
      .then(() => {
        if (this.filas.get(codigo) === proxima) this.filas.delete(codigo);
      });
    return proxima;
  }


  obter(codigo: unknown): Sala | undefined {
    return this.salas.get(normalizarCodigo(codigo));
  }

  publica(sala: Sala): SalaPublica {
    return {
      codigo: sala.codigo,
      status: sala.status,
      jogadores: sala.jogadores.map(
        (j): JogadorSala => ({
          id: j.id, nome: j.nome, peao: j.peao, cor: j.cor, conectado: j.conectado, anfitriao: j.anfitriao,
          ...(j.bot ? { bot: true } : {}),
        }),
      ),
      regras: sala.regras,
      telaPrincipalAtiva: sala.telas > 0,
      url: this.urlSala(sala.codigo),
    };
  }

  /** `token` é o do aparelho que pergunta; `admin` diz se ele mandou a senha do admin certa (decide se pode fechar). */
  listar(token?: unknown, admin = false): ResumoSala[] {
    const agora = this.agora();
    return [...this.salas.values()]
      .sort((a, b) => b.ultimaAtividade - a.ultimaAtividade)
      .map((s) => ({
        codigo: s.codigo,
        status: s.status,
        jogadores: s.jogadores.length,
        nomes: s.jogadores.map((j) => j.nome),
        anfitriao: s.jogadores.find((j) => j.anfitriao)?.nome ?? null,
        conectados: s.jogadores.filter((j) => !j.bot && j.conectado).length,
        telaPrincipal: s.telas > 0,
        paradaHa: Math.max(0, Math.round((agora - s.ultimaAtividade) / 1000)),
        podeFechar: admin || ehAnfitriao(s, token),
      }));
  }

  /** Fecha a sala de vez: some da lista e o arquivo salvo é apagado. Só o anfitrião (pelo token) ou o admin. */
  fecharSala(codigo: unknown, token: unknown, admin = false): Ack<{ sala: Sala }> {
    const sala = this.obter(codigo);
    if (!sala) return erro(SALA_NAO_ENCONTRADA);
    const peloAnfitriao = ehAnfitriao(sala, token);
    if (!admin && !peloAnfitriao) return erro('Só quem criou a partida (ou o admin) pode fechar ela.');
    this.apagarSala(sala.codigo, peloAnfitriao ? 'fechada_pelo_anfitriao' : 'fechada_pelo_admin');
    return { ok: true, sala };
  }

  /** Pacote de estado para um jogador (com o privado dele) ou para a tela principal (sem `jogador`). */
  pacote(sala: Sala, jogador: JogadorId | null, eventos: Evento[] = [], hora?: number): PacoteEstado | null {
    if (!sala.estado) return null;
    const publico = this.motor.visaoPublica(sala.estado);
    const visiveis = eventosVisiveis(eventos, jogador);
    const comHora = hora === undefined ? {} : { hora };
    if (jogador === null) return { publico, eventos: visiveis, ...comHora };
    return { publico, privado: this.motor.visaoPrivada(sala.estado, jogador), eventos: visiveis, ...comHora };
  }


  criarSala(nome: unknown, peao: unknown): Ack<{ sala: Sala; jogador: JogadorInterno }> {
    const nomeOk = validarNome(nome);
    if (!nomeOk.ok) return nomeOk;
    if (!this.peaoValido(peao)) return erro('Peão inválido.');
    const codigo = this.novoCodigo();
    const agora = this.agora();
    const sala: Sala = {
      codigo,
      status: 'lobby',
      jogadores: [],
      regras: { ...REGRAS_PADRAO },
      estado: null,
      criadaEm: agora,
      iniciadaEm: null,
      ultimaAtividade: agora,
      terminadaEm: null,
      motivoFim: null,
      telas: 0,
      pausadaEm: null,
    };
    const jogador = this.novoJogador(sala, nomeOk.nome, peao, true);
    sala.jogadores.push(jogador);
    this.salas.set(codigo, sala);
    this.persistir(sala);
    return { ok: true, sala, jogador };
  }

  entrarSala(codigo: unknown, nome: unknown, peao: unknown): Ack<{ sala: Sala; jogador: JogadorInterno }> {
    const sala = this.obter(codigo);
    if (!sala) return erro(SALA_NAO_ENCONTRADA);
    if (sala.status !== 'lobby') {
      return erro('A partida desta sala já começou. Se você já está nela, abra pelo mesmo aparelho para voltar.');
    }
    if (sala.jogadores.length >= MAX_JOGADORES) return erro(`A sala está cheia (máximo de ${MAX_JOGADORES} jogadores).`);
    const nomeOk = validarNome(nome);
    if (!nomeOk.ok) return nomeOk;
    if (!this.peaoValido(peao)) return erro('Peão inválido.');
    const dono = sala.jogadores.find((j) => j.peao === peao);
    if (dono) return erro(`Esse peão já foi escolhido por ${dono.nome}. Escolha outro.`);
    const jogador = this.novoJogador(sala, nomeOk.nome, peao, !sala.jogadores.some((j) => j.anfitriao));
    sala.jogadores.push(jogador);
    this.tocar(sala);
    this.persistir(sala);
    return { ok: true, sala, jogador };
  }

  /** Troca o peão de quem pede ou, só o anfitrião, o de um bot (`botId`). */
  trocarPeao(codigo: string, jogadorId: JogadorId, peao: unknown, botId?: unknown): Ack {
    const q = this.salaDoJogador(codigo, jogadorId);
    if (!q.ok) return q;
    const { sala } = q;
    let jogador = q.jogador;
    if (botId !== undefined && botId !== jogadorId) {
      if (!jogador.anfitriao) return erro('Só quem criou a sala pode trocar o peão de um bot.');
      const bot = sala.jogadores.find((j) => j.id === botId && j.bot);
      if (!bot) return erro('Esse bot não está na sala.');
      jogador = bot;
    }
    if (sala.status !== 'lobby') return erro('Só dá para trocar de peão antes de a partida começar.');
    if (!this.peaoValido(peao)) return erro('Peão inválido.');
    const dono = sala.jogadores.find((j) => j.peao === peao && j.id !== jogador.id);
    if (dono) return erro(`Esse peão já foi escolhido por ${dono.nome}. Escolha outro.`);
    jogador.peao = peao;
    this.tocar(sala);
    this.persistir(sala);
    return { ok: true };
  }

  configurarRegras(codigo: string, jogadorId: JogadorId, regras: unknown): Ack {
    const q = this.salaDoJogador(codigo, jogadorId);
    if (!q.ok) return q;
    const { sala, jogador } = q;
    if (!jogador.anfitriao) return erro('Só quem criou a sala pode mudar as regras.');
    if (sala.status !== 'lobby') return erro('As regras só podem mudar antes de a partida começar.');
    if (!regras || typeof regras !== 'object' || Array.isArray(regras)) return erro('Regras inválidas.');
    const novas: Regras = { ...REGRAS_PADRAO, ...sala.regras };
    for (const [chave, valor] of Object.entries(regras)) {
      if (!(chave in REGRAS_PADRAO)) continue; // chave desconhecida: ignora
      const k = chave as keyof Regras;
      const padrao = REGRAS_PADRAO[k];
      if (typeof padrao === 'boolean') {
        if (typeof valor !== 'boolean') return erro(`Valor inválido para a regra "${chave}".`);
        (novas as unknown as Record<string, unknown>)[k] = valor;
      } else {
        if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0 || valor > 1_000_000) {
          return erro(`Valor inválido para a regra "${chave}".`);
        }
        (novas as unknown as Record<string, unknown>)[k] = Math.round(valor);
      }
    }
    sala.regras = novas;
    this.tocar(sala);
    this.persistir(sala);
    return { ok: true };
  }

  iniciarPartida(codigo: string, jogadorId: JogadorId): Ack<{ sala: Sala }> {
    const q = this.salaDoJogador(codigo, jogadorId);
    if (!q.ok) return q;
    const { sala, jogador } = q;
    if (!jogador.anfitriao) return erro('Só quem criou a sala pode iniciar a partida.');
    if (sala.status !== 'lobby') return erro('A partida já começou.');
    if (sala.jogadores.length < MIN_JOGADORES) return erro(`São precisos pelo menos ${MIN_JOGADORES} jogadores.`);
    let estado: EstadoJogo;
    try {
      estado = this.motor.criarPartida(
        `${sala.codigo}-${this.agora()}`,
        sala.jogadores.map((j) => ({ id: j.id, nome: j.nome, peao: j.peao, cor: j.cor })),
        sala.regras,
        this.contexto(),
      );
    } catch (e) {
      console.error(`[sala ${sala.codigo}] erro do motor ao iniciar a partida:`, e);
      return erro(ERRO_INTERNO);
    }
    sala.estado = estado;
    sala.status = estado.fase === 'fim' ? 'fim' : 'jogo';
    sala.iniciadaEm = this.agora();
    this.tocar(sala);
    this.persistir(sala);
    return { ok: true, sala };
  }

  /** No lobby remove o jogador; durante a partida apenas o marca como desconectado. */
  sairSala(codigo: string, jogadorId: JogadorId): Ack<{ removido: boolean; salaApagada: boolean }> {
    const q = this.salaDoJogador(codigo, jogadorId);
    if (!q.ok) return q;
    const { sala } = q;
    if (sala.status !== 'lobby') {
      this.marcarConexao(sala, jogadorId, false);
      return { ok: true, removido: false, salaApagada: false };
    }
    const [saiu] = sala.jogadores.splice(sala.jogadores.indexOf(q.jogador), 1);
    if (!sala.jogadores.some((j) => !j.bot) && sala.telas === 0) {
      this.apagarSala(sala.codigo, 'esvaziada');
      return { ok: true, removido: true, salaApagada: true };
    }
    if (saiu.anfitriao) {
      const herdeiro = sala.jogadores.find((j) => !j.bot);
      if (herdeiro) herdeiro.anfitriao = true;
    }
    this.recolorir(sala);
    this.tocar(sala);
    this.persistir(sala);
    return { ok: true, removido: true, salaApagada: false };
  }

  /** Modo solo: o anfitrião põe um jogador controlado pelo servidor no lobby (peão e nome livres, escolhidos aqui). */
  adicionarBot(codigo: string, jogadorId: JogadorId): Ack {
    const q = this.salaDoJogador(codigo, jogadorId);
    if (!q.ok) return q;
    const { sala, jogador } = q;
    if (!jogador.anfitriao) return erro('Só quem criou a sala pode adicionar bots.');
    if (sala.status !== 'lobby') return erro('Só dá para adicionar bots antes de a partida começar.');
    if (sala.jogadores.length >= MAX_JOGADORES) return erro(`A sala está cheia (máximo de ${MAX_JOGADORES} jogadores).`);
    const peao = LISTA_PEOES.find((p) => !sala.jogadores.some((j) => j.peao === p));
    const livres = NOMES_BOTS.filter((n) => !sala.jogadores.some((j) => j.nome === n));
    const nome = livres.length > 0 ? livres[randomInt(livres.length)]! : `Bot ${sala.jogadores.length + 1}`;
    if (!peao) return erro('Não há peões livres para o bot.');
    sala.jogadores.push(this.novoJogador(sala, nome, peao, false, true));
    this.tocar(sala);
    this.persistir(sala);
    return { ok: true };
  }

  removerBot(codigo: string, jogadorId: JogadorId, botId: unknown): Ack {
    const q = this.salaDoJogador(codigo, jogadorId);
    if (!q.ok) return q;
    const { sala, jogador } = q;
    if (!jogador.anfitriao) return erro('Só quem criou a sala pode tirar bots.');
    if (sala.status !== 'lobby') return erro('Só dá para tirar bots antes de a partida começar.');
    const idx = sala.jogadores.findIndex((j) => j.id === botId && j.bot);
    if (idx < 0) return erro('Esse bot não está na sala.');
    sala.jogadores.splice(idx, 1);
    this.recolorir(sala);
    this.tocar(sala);
    this.persistir(sala);
    return { ok: true };
  }

  /**
   * A jogada pendente de um bot, ou null (partida pausada, ninguém a agir ou quem age é uma pessoa).
   * `bot` é quem joga: a ação sempre carrega o id dele.
   */
  proximaJogadaBot(sala: Sala): { bot: JogadorInterno; acao: JogadaDoBot } | null {
    if (sala.status !== 'jogo' || !sala.estado || sala.pausadaEm !== null || !temPessoaConectada(sala)) return null;
    const ehBot = (id: JogadorId) => sala.jogadores.some((j) => j.id === id && j.bot);
    const acao = jogadaDoBot(sala.estado, this.rng, ehBot);
    const bot = acao && sala.jogadores.find((j) => j.id === acao.jogador);
    return acao && bot ? { bot, acao } : null;
  }

  /** Cores seguem a ordem de entrada. */
  private recolorir(sala: Sala): void {
    sala.jogadores.forEach((j, idx) => (j.cor = CORES_JOGADORES[idx % CORES_JOGADORES.length]));
  }


  /** Encontra o jogador pelo token (reconexão). */
  porToken(codigo: unknown, token: unknown): Ack<{ sala: Sala; jogador: JogadorInterno }> {
    const sala = this.obter(codigo);
    if (!sala) return erro('Sala não encontrada. Ela pode ter sido apagada.');
    if (typeof token !== 'string' || !token) return erro('Token inválido.');
    const jogador = sala.jogadores.find((j) => j.token === token);
    if (!jogador) return erro('Você não está nesta sala (token desconhecido).');
    return { ok: true, sala, jogador };
  }

  /** Marca conectado/desconectado e pausa ou retoma o relógio da partida. Devolve true se mudou. */
  marcarConexao(sala: Sala, jogadorId: JogadorId, conectado: boolean): boolean {
    const j = sala.jogadores.find((x) => x.id === jogadorId);
    if (!j) return false;
    const agora = this.agora();
    sala.ultimaAtividade = agora;
    if (j.conectado === conectado) return false;
    j.conectado = conectado;
    if (conectado) {
      j.desconectadoEm = null;
      j.reconectadoEm = agora;
      if (sala.pausadaEm !== null) this.retomarRelogio(sala, agora);
    } else {
      j.desconectadoEm = agora;
      if (sala.status === 'jogo' && sala.pausadaEm === null && !temPessoaConectada(sala)) {
        sala.pausadaEm = agora;
        this.persistir(sala);
      }
    }
    return true;
  }

  /**
   * Ajuste de relógio (não é regra): o motor guarda horários absolutos (início da partida e prazo do turno),
   * então, ao voltar de uma pausa, os dois andam para frente pelo tempo parado. Assim uma partida retomada
   * no dia seguinte não termina no primeiro tique nem vira jogada automática na hora.
   */
  private retomarRelogio(sala: Sala, agora: number): void {
    const pausa = Math.max(0, agora - (sala.pausadaEm ?? agora));
    sala.pausadaEm = null;
    const e = sala.estado;
    if (e && pausa > 0) {
      sala.estado = { ...e, inicio: e.inicio + pausa, prazoTurno: e.prazoTurno === null ? null : e.prazoTurno + pausa };
    }
    this.persistir(sala);
  }

  /** Soma ou subtrai uma tela principal. Devolve true se `telaPrincipalAtiva` mudou. */
  mudarTelas(sala: Sala, delta: 1 | -1): boolean {
    const antes = sala.telas > 0;
    sala.telas = Math.max(0, sala.telas + delta);
    return antes !== sala.telas > 0;
  }


  /** Aplica a ação de um jogador. Nunca deixa o cliente se passar por outro jogador ou mandar ação de sistema. */
  aplicarAcaoJogador(codigo: string, jogadorId: JogadorId, acao: unknown): Ack<{ sala: Sala; eventos: Evento[] }> {
    const sala = this.obter(codigo);
    if (!sala) return erro(SALA_NAO_ENCONTRADA);
    if (!sala.jogadores.some((j) => j.id === jogadorId)) return erro('Você não está nesta sala.');
    if (!sala.estado || sala.status === 'lobby') return erro('A partida ainda não começou.');
    if (!acao || typeof acao !== 'object' || typeof (acao as { tipo?: unknown }).tipo !== 'string') {
      return erro('Ação inválida.');
    }
    const tipo = (acao as { tipo: string }).tipo;
    if (tipo === 'tempo_esgotado' || tipo === 'verificar_fim') return erro('Ação inválida.');
    // O campo jogador vem sempre do socket, nunca do que o cliente mandou. O motor valida o resto.
    return this.aplicar(sala, { ...(acao as Acao), jogador: jogadorId });
  }

  /** Ação do próprio servidor (cronômetro, fim por tempo). */
  aplicarAcaoSistema(codigo: string, acao: AcaoSistema): Ack<{ sala: Sala; eventos: Evento[] }> {
    const sala = this.obter(codigo);
    if (!sala || !sala.estado) return erro('Sala sem partida.');
    return this.aplicar(sala, acao);
  }

  private aplicar(sala: Sala, acao: Parameters<Motor['aplicarAcao']>[1]): Ack<{ sala: Sala; eventos: Evento[] }> {
    let r;
    try {
      r = this.motor.aplicarAcao(sala.estado!, acao, this.contexto());
    } catch (e) {
      console.error(`[sala ${sala.codigo}] erro do motor na ação ${acao.tipo}:`, e);
      return erro(ERRO_INTERNO);
    }
    if (!r.ok) return erro(r.erro);
    sala.estado = r.estado;
    if (r.estado.fase === 'fim' && sala.status !== 'fim') {
      sala.status = 'fim';
      sala.terminadaEm = this.agora();
      const fim = r.eventos.find((ev) => ev.tipo === 'fim');
      sala.motivoFim = fim?.tipo === 'fim' ? fim.motivo : null;
    }
    this.tocar(sala);
    this.persistir(sala);
    return { ok: true, sala, eventos: r.eventos };
  }

  /** Quem precisa agir agora (para o cronômetro): o devedor numa dívida ou o jogador da vez. */
  responsavelAgora(sala: Sala): JogadorInterno | null {
    const e = sala.estado;
    if (!e) return null;
    const id = e.divida?.devedor ?? e.jogadores[e.vez]?.id;
    return sala.jogadores.find((j) => j.id === id) ?? null;
  }


  paraSalvar(sala: Sala): SalaSalva {
    return {
      formato: 1,
      codigo: sala.codigo,
      status: sala.status,
      jogadores: sala.jogadores.map(({ id, nome, peao, cor, token, anfitriao, bot }) => ({
        id, nome, peao, cor, token, anfitriao, ...(bot ? { bot } : {}),
      })),
      regras: sala.regras,
      estado: sala.estado,
      criadaEm: sala.criadaEm,
      ultimaAtividade: sala.ultimaAtividade,
      terminadaEm: sala.terminadaEm,
      pausadaEm: sala.pausadaEm,
      iniciadaEm: sala.iniciadaEm,
      motivoFim: sala.motivoFim,
    };
  }

  /**
   * Recoloca na memória as salas lidas do disco. Todos começam desconectados desde agora, e a partida
   * em jogo fica pausada desde a última atividade salva (o tempo com o servidor desligado não conta).
   */
  carregar(salvas: SalaSalva[]): number {
    const agora = this.agora();
    let n = 0;
    for (const s of salvas) {
      const codigo = normalizarCodigo(s.codigo);
      if (!codigoValido(codigo) || this.salas.has(codigo)) continue;
      const status = s.status ?? (s.estado ? 'jogo' : 'lobby');
      const ultimaAtividade = s.ultimaAtividade ?? agora;
      this.salas.set(codigo, {
        codigo,
        status,
        jogadores: s.jogadores.map((j) => ({ ...j, conectado: j.bot === true, desconectadoEm: j.bot ? null : agora, reconectadoEm: null })),
        regras: { ...REGRAS_PADRAO, ...(s.regras ?? {}) },
        estado: s.estado ?? null,
        criadaEm: s.criadaEm ?? agora,
        iniciadaEm: s.iniciadaEm ?? null,
        ultimaAtividade,
        terminadaEm: s.terminadaEm ?? null,
        motivoFim: s.motivoFim ?? null,
        telas: 0,
        pausadaEm: status === 'jogo' ? (s.pausadaEm ?? Math.min(ultimaAtividade, agora)) : null,
      });
      // Partidas que já existiam antes das métricas também entram (se a ficha já está guardada igual, nada é gravado).
      this.registrar(this.ficha(this.salas.get(codigo)!));
      n++;
    }
    return n;
  }

  /**
   * Apaga salas abandonadas: lobby sem ninguém há mais de 6 h, partidas terminadas há mais de 1 dia
   * e partidas paradas há mais de 30 dias. Devolve os códigos apagados.
   */
  limpar(): string[] {
    const agora = this.agora();
    const H = 60 * 60 * 1000;
    const apagadas: string[] = [];
    for (const sala of this.salas.values()) {
      if (sala.telas > 0 || temPessoaConectada(sala)) continue;
      const parada = agora - sala.ultimaAtividade;
      const velha =
        (sala.status === 'lobby' && parada > 6 * H) ||
        (sala.status === 'fim' && agora - (sala.terminadaEm ?? sala.ultimaAtividade) > 24 * H) ||
        (sala.status === 'jogo' && parada > 30 * 24 * H);
      if (velha) apagadas.push(sala.codigo);
    }
    apagadas.forEach((c) => this.apagarSala(c, 'limpeza'));
    return apagadas;
  }

  apagarSala(codigo: string, motivo: FimDaSala): void {
    const sala = this.salas.get(codigo);
    if (sala) this.registrar(this.ficha(sala, motivo));
    this.salas.delete(codigo);
    this.apagarFn(codigo);
  }

  persistir(sala: Sala): void {
    if (!this.salas.has(sala.codigo)) return;
    this.salvarFn(this.paraSalvar(sala));
    this.registrar(this.ficha(sala));
  }

  /** Ficha de uso da sala (métricas): sem token e sem o estado da partida. */
  ficha(sala: Sala, sumiu: FimDaSala | null = null): FichaDaPartida {
    const e = sala.estado;
    // O `inicio` do estado anda para frente a cada pausa: daqui até agora (ou até a pausa ou o fim) é só o tempo jogado.
    const ate = sala.terminadaEm ?? sala.pausadaEm ?? this.agora();
    const vencedor = e?.vencedor ? (sala.jogadores.find((j) => j.id === e.vencedor)?.nome ?? null) : null;
    return {
      codigo: sala.codigo,
      criadaEm: sala.criadaEm,
      iniciadaEm: sala.iniciadaEm,
      terminadaEm: sala.terminadaEm,
      ultimaAtividade: sala.ultimaAtividade,
      jogadores: sala.jogadores.map((j) => ({ nome: j.nome, peao: j.peao, bot: j.bot === true })),
      minutosJogados: e ? Math.max(0, Math.round((ate - e.inicio) / 60_000)) : 0,
      acoes: e?.versao ?? 0,
      motivoFim: sala.motivoFim,
      vencedor,
      sumiu,
    };
  }


  /** Relógio do servidor (injetável nos testes). */
  agoraMs(): number {
    return this.agora();
  }

  /** Sala e jogador, ou o erro que o jogador vê. */
  private salaDoJogador(codigo: string, jogadorId: JogadorId): Ack<{ sala: Sala; jogador: JogadorInterno }> {
    const sala = this.obter(codigo);
    if (!sala) return erro(SALA_NAO_ENCONTRADA);
    const jogador = sala.jogadores.find((j) => j.id === jogadorId);
    if (!jogador) return erro('Você não está nesta sala.');
    return { ok: true, sala, jogador };
  }

  private tocar(sala: Sala): void {
    sala.ultimaAtividade = this.agora();
  }

  private novoCodigo(): string {
    for (let tentativa = 0; tentativa < 1000; tentativa++) {
      let c = '';
      for (let i = 0; i < 4; i++) c += LETRAS_CODIGO[randomInt(LETRAS_CODIGO.length)];
      if (!this.salas.has(c)) return c;
    }
    throw new Error('Não há códigos de sala livres.');
  }

  private novoJogador(sala: Sala, nome: string, peao: Peao, anfitriao: boolean, bot = false): JogadorInterno {
    let id: string;
    do id = 'j' + randomBytes(4).toString('hex');
    while (sala.jogadores.some((j) => j.id === id));
    return {
      id,
      nome,
      peao,
      cor: CORES_JOGADORES[sala.jogadores.length % CORES_JOGADORES.length],
      token: randomBytes(24).toString('base64url'),
      anfitriao,
      ...(bot ? { bot } : {}),
      conectado: true,
      desconectadoEm: null,
      reconectadoEm: null,
    };
  }
}

/** Pessoa com o aparelho conectado: bots não contam, senão a partida nunca pausaria. */
export function temPessoaConectada(sala: Sala): boolean {
  return sala.jogadores.some((j) => !j.bot && j.conectado);
}

export function normalizarCodigo(codigo: unknown): string {
  return typeof codigo === 'string' ? codigo.trim().toUpperCase() : '';
}

/** Código de sala bem formado (4 letras maiúsculas). Também protege o nome do arquivo de salvamento. */
export function codigoValido(codigo: string): boolean {
  return /^[A-Z]{4}$/.test(codigo);
}

function validarNome(nome: unknown): Ack<{ nome: string }> {
  if (typeof nome !== 'string') return erro('Digite um nome.');
  const limpo = nome.replace(/\s+/g, ' ').trim();
  if (!limpo) return erro('Digite um nome.');
  if (limpo.length > 20) return erro('O nome pode ter no máximo 20 letras.');
  return { ok: true, nome: limpo };
}
