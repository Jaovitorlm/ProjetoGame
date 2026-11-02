// Protocolo Socket.IO entre servidor e clientes (celulares e tela principal).
import type { Acao, EstadoPrivado, EstadoPublico, Evento, InfoPeao, JogadorId, Peao, PeaoExtra, Regras } from './tipos';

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
  /** Nome de quem criou a sala (ou herdou, se o criador saiu do lobby). */
  anfitriao: string | null;
  /** Quantas pessoas estão conectadas agora (bots não contam) e se há tela principal. */
  conectados: number;
  telaPrincipal: boolean;
  /** Há quantos segundos aconteceu a última coisa na sala. */
  paradaHa: number;
  /** Este aparelho pode fechar a sala: é o anfitrião dela ou mandou a senha do admin. */
  podeFechar: boolean;
}

/** Quem pede a lista ou o fechamento de salas: o token do aparelho e, no aparelho do admin, a senha dele. */
export interface CredencialSala {
  token?: string;
  admin?: string;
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

/** Peão extra aprovado, como todo aparelho vê. */
export interface PeaoExtraPublico extends InfoPeao {
  id: PeaoExtra;
}

/** Endereço da figura de papelão de um peão extra aprovado. */
export function enderecoDaFiguraExtra(id: PeaoExtra): string {
  return `/api/peoes/${id}.webp`;
}

/**
 * Caminho do pedido de peão: na fila, gerando (o PC do admin está desenhando), para aprovar,
 * e no fim aprovado ou recusado.
 */
export type EstadoPedidoPeao = 'na_fila' | 'gerando' | 'para_aprovar' | 'aprovado' | 'recusado';

/** Aprovado ou recusado: o admin já decidiu e não há mais nada a fazer com o pedido. */
export function pedidoDecidido(estado: EstadoPedidoPeao): boolean {
  return estado === 'aprovado' || estado === 'recusado';
}

/** O que quem mandou a foto acompanha pelo aparelho. */
export interface SituacaoPedidoPeao {
  id: PeaoExtra;
  nome: string;
  estado: EstadoPedidoPeao;
}

/** Pedido completo, só para o admin. Foto e figura vão como data URL; a foto some depois da decisão. */
export interface PedidoPeaoAdmin extends SituacaoPedidoPeao, InfoPeao {
  criadoEm: number;
  atualizadoEm: number;
  foto?: string;
  figura?: string;
  /** Pedido do admin ao desenhista para a próxima tentativa (ex.: "mais sorridente"). */
  ajuste?: string;
  /** Por que a última geração falhou. */
  erro?: string;
}

/** Resposta de POST /api/peoes/situacao. */
export interface RespostaSituacao {
  pedidos: SituacaoPedidoPeao[];
}

/** Resposta de GET /api/admin/resumo (o atalho do admin na tela inicial). */
export interface ResumoAdmin {
  paraAprovar: number;
}

/** O que o gerador do PC recebe de POST /api/admin/fila (null: fila vazia). */
export interface RespostaFila {
  pedido: { id: PeaoExtra; nome: string; foto: string; ajuste?: string } | null;
}

export interface PainelAdmin {
  pedidos: PedidoPeaoAdmin[];
  /** Há quantos segundos o gerador do PC pediu trabalho pela última vez (null: nunca, desde que o servidor subiu). */
  geradorVistoHa: number | null;
}

/** Como a sala acabou de vez (sumiu do servidor). Ausente enquanto ela existe. */
export type FimDaSala = 'fechada_pelo_anfitriao' | 'fechada_pelo_admin' | 'esvaziada' | 'limpeza';

/**
 * Ficha de uso de uma sala, guardada à parte do salvamento: continua existindo depois que a sala é fechada ou apagada.
 * Só tem o que serve para ver como o jogo está sendo usado (nada de token nem do estado da partida).
 */
export interface FichaDaPartida {
  codigo: string;
  criadaEm: number;
  /** Quando o anfitrião iniciou a partida (null: ficou só no lobby). */
  iniciadaEm: number | null;
  terminadaEm: number | null;
  ultimaAtividade: number;
  jogadores: { nome: string; peao: string; bot: boolean }[];
  /** Tempo com a partida correndo, sem contar as pausas (ninguém conectado). */
  minutosJogados: number;
  /** Quantas ações o motor aplicou (rolar, comprar, construir, jogadas automáticas...). */
  acoes: number;
  /** Texto do motor ao terminar (ex.: falência, tempo, encerrada). */
  motivoFim: string | null;
  vencedor: string | null;
  sumiu: FimDaSala | null;
}

/** Um aparelho que digitou a senha do jogo (só acontece uma vez por aparelho, o cookie dura um ano). */
export interface EntradaNoSite {
  em: number;
  aparelho: 'iPhone' | 'iPad' | 'Android' | 'Windows' | 'Mac' | 'outro';
}

/** Resposta de GET /api/admin/metricas. */
export interface MetricasAdmin {
  partidas: FichaDaPartida[];
  entradas: EntradaNoSite[];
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
  tela_entrar: (dados: { sala: string; assistir?: boolean; admin?: string }, ack: (r: Ack) => void) => void;
  listar_salas: (dados: CredencialSala, ack: (r: Ack<{ salas: ResumoSala[] }>) => void) => void;
  /** Apaga a sala (e a partida salva) e avisa quem estiver nela. Só o anfitrião (pelo token) ou o admin. */
  fechar_sala: (dados: CredencialSala & { sala: string }, ack: (r: Ack) => void) => void;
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
  /** Peões extras aprovados: chega ao conectar e sempre que o admin aprova ou remove um. */
  peoes: (lista: PeaoExtraPublico[]) => void;
}

export const PORTA_PADRAO = 3000;
