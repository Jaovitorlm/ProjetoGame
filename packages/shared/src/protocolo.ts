// Protocolo Socket.IO entre servidor e clientes (celulares e tela principal).
import type { Acao, EstadoPrivado, EstadoPublico, Evento, JogadorId, Peao, Regras } from './tipos';

export type Ack<T = {}> = ({ ok: true } & T) | { ok: false; erro: string };

export interface JogadorSala {
  id: JogadorId;
  nome: string;
  peao: Peao;
  cor: string;
  conectado: boolean;
  /** Quem criou a sala: pode mudar as regras e iniciar a partida. */
  anfitriao: boolean;
  /** Jogador controlado pelo servidor (modo solo). Falta quando é uma pessoa. */
  bot?: boolean;
}

export interface SalaPublica {
  /** Código de 4 letras (ex.: "ABCD"). */
  codigo: string;
  status: 'lobby' | 'jogo' | 'fim';
  jogadores: JogadorSala[];
  regras: Regras;
  /** true se há pelo menos uma tela principal conectada. */
  telaPrincipalAtiva: boolean;
  /** Endereço para entrar pela rede local, ex.: http://192.168.0.10:3000/?sala=ABCD */
  url: string;
}

/** Item da lista de salas abertas (tela principal escolhendo a sala). */
export interface ResumoSala {
  codigo: string;
  status: SalaPublica['status'];
  jogadores: number;
  /** Nomes de quem está na sala (pessoas e bots), na ordem de entrada. */
  nomes: string[];
  /** Quantas pessoas estão conectadas agora (bots não contam) e se há tela principal. */
  conectados: number;
  telaPrincipal: boolean;
  /** Há quantos segundos aconteceu a última coisa na sala. */
  paradaHa: number;
}

export interface PacoteEstado {
  publico: EstadoPublico;
  /** Ausente para a tela principal. */
  privado?: EstadoPrivado;
  /** Eventos da última ação (para animar/resumir). Vazio em reconexão. */
  eventos: Evento[];
  /** Hora do servidor (ms) da jogada: a linha do tempo dos eventos (`cronogramaDoLote`) começa `FOLGA_DA_JOGADA` depois dela. */
  hora?: number;
}

/** Eventos que o cliente envia. O último argumento é sempre o callback de ack. */
export interface ClienteParaServidor {
  criar_sala: (dados: { nome: string; peao: Peao }, ack: (r: Ack<{ sala: string; token: string; jogador: JogadorId }>) => void) => void;
  entrar_sala: (dados: { sala: string; nome: string; peao: Peao }, ack: (r: Ack<{ token: string; jogador: JogadorId }>) => void) => void;
  /** Reconexão: obrigatório por causa do Safari. */
  resume: (dados: { sala: string; token: string }, ack: (r: Ack<{ jogador: JogadorId }>) => void) => void;
  sair_sala: (ack: (r: Ack) => void) => void;
  trocar_peao: (dados: { peao: Peao; jogador?: JogadorId }, ack: (r: Ack) => void) => void;
  configurar_regras: (dados: { regras: Partial<Regras> }, ack: (r: Ack) => void) => void;
  iniciar_partida: (ack: (r: Ack) => void) => void;
  /** Só o anfitrião, no lobby: põe um jogador controlado pelo servidor na sala. */
  adicionar_bot: (ack: (r: Ack) => void) => void;
  remover_bot: (dados: { jogador: JogadorId }, ack: (r: Ack) => void) => void;
  acao: (acao: Acao, ack: (r: Ack) => void) => void;
  /** Tela principal: só recebe estado público. */
  tela_entrar: (dados: { sala: string }, ack: (r: Ack) => void) => void;
  listar_salas: (ack: (r: Ack<{ salas: ResumoSala[] }>) => void) => void;
  /** Apaga a sala (e a partida salva) e avisa quem estiver nela. Qualquer aparelho pode pedir: o jogo é de casa. */
  fechar_sala: (dados: { sala: string }, ack: (r: Ack) => void) => void;
  /** Hora do servidor (ms), para o aparelho acertar o relógio e tocar os sons no mesmo instante que os outros. */
  hora: (ack: (r: Ack<{ agora: number }>) => void) => void;
}

/** Eventos que o servidor envia. */
export interface ServidorParaCliente {
  sala: (sala: SalaPublica) => void;
  estado: (pacote: PacoteEstado) => void;
  /** Aviso solto (ex.: "Fulano reconectou"). */
  aviso: (texto: string) => void;
  /** A sala foi fechada por alguém: quem estava nela volta para a tela inicial. */
  sala_fechada: (codigo: string) => void;
}

export const PORTA_PADRAO = 3000;
