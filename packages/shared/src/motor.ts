// Motor de regras: funções puras, sem rede e sem tela.
// STUB: será implementado na etapa 2. As assinaturas abaixo são o contrato.
import type {
  Acao, AcaoJogador, AcaoSistema, Casa, Carta, Contexto, EstadoJogo, EstadoPrivado,
  EstadoPublico, JogadorId, JogadorInicial, Regras, Resultado,
} from './tipos';
import boardJson from './data/board.json';
import cardsJson from './data/cards.json';

export const TABULEIRO = boardJson as Casa[];
export const CARTAS = cardsJson as Carta[];

/** Cria uma partida nova (sorteia estação inicial, embaralha cartas, aplica regras de início). */
export function criarPartida(id: string, jogadores: JogadorInicial[], regras: Regras, ctx: Contexto): EstadoJogo {
  throw new Error('não implementado');
}

/** Aplica uma ação. Nunca muta `estado`. Ação inválida devolve { ok: false, erro } com mensagem em português. */
export function aplicarAcao(estado: EstadoJogo, acao: AcaoJogador | AcaoSistema, ctx: Contexto): Resultado {
  throw new Error('não implementado');
}
export const applyAction = aplicarAcao;

/** Tipos de ação que `jogador` pode fazer agora (para o cliente mostrar os botões). */
export function acoesDisponiveis(estado: EstadoJogo | EstadoPublico, jogador: JogadorId): Acao['tipo'][] {
  throw new Error('não implementado');
}

export function visaoPublica(estado: EstadoJogo): EstadoPublico {
  throw new Error('não implementado');
}

export function visaoPrivada(estado: EstadoJogo, jogador: JogadorId): EstadoPrivado {
  throw new Error('não implementado');
}

/** Aluguel que quem cair em `pos` pagaria agora (considera estação, grupo completo, hipoteca). */
export function calcularAluguel(estado: EstadoJogo | EstadoPublico, pos: number, somaDados: number): number {
  throw new Error('não implementado');
}

/** Dinheiro + valor das posses (hipotecadas valem preço menos hipoteca) + custo das construções. */
export function patrimonio(estado: EstadoJogo | EstadoPublico, jogador: JogadorId): number {
  throw new Error('não implementado');
}

/** Selo da estação para a casa (ex.: "x2", "½", "R$ 0", "R$ 400"), ou null. */
export function seloEstacao(estado: EstadoJogo | EstadoPublico, pos: number): string | null {
  throw new Error('não implementado');
}
