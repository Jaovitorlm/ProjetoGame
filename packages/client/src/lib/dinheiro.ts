// Quanto cada evento mexe no dinheiro de quem, para o saldo na tela acompanhar a animação em vez de esperar o fim do lote.
import type { EstadoPublico, Evento, JogadorId } from '@bi/shared';

export type Variacao = [JogadorId, number];

export function variacoesDeDinheiro(ev: Evento): Variacao[] {
  switch (ev.tipo) {
    case 'passou_inicio':
    case 'recebeu':
      return [[ev.jogador, ev.valor]];
    case 'pagou':
      return ev.para ? [[ev.de, -ev.valor], [ev.para, ev.valor]] : [[ev.de, -ev.valor]];
    case 'comprou':
      return [[ev.jogador, -ev.preco]];
    case 'incorporou':
      return [[ev.jogador, -ev.valor], [ev.de, ev.valor]];
    default:
      return [];
  }
}

/** O estado mostrado com as variações já somadas. O estado verdadeiro do servidor entra depois e substitui este. */
export function comDinheiroAdiantado(publico: EstadoPublico, variacoes: Variacao[]): EstadoPublico {
  if (variacoes.length === 0) return publico;
  return {
    ...publico,
    jogadores: publico.jogadores.map((j) => {
      const soma = variacoes.filter(([id]) => id === j.id).reduce((total, [, v]) => total + v, 0);
      return soma === 0 ? j : { ...j, dinheiro: j.dinheiro + soma };
    }),
  };
}
