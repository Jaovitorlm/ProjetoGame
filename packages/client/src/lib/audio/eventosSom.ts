// Qual som cada acontecimento do jogo faz, e para quem. Função pura: o cliente só toca o que ela devolve.
import type { Evento, JogadorId } from '@bi/shared';
import { eventoEnvolve } from '../jogadores';
import type { Efeito } from './efeitos';

export interface Ouvinte {
  meuId: JogadorId | null;
  /** Este aparelho é a tela principal (ouve tudo, não é jogador). */
  tela: boolean;
  /** Há uma tela principal na sala: o celular é só controle e ouve só o que é dele (a tela faz o resto do barulho). */
  modoControle: boolean;
  /** A mesa 3D desta tela já toca o som dos dados (ela anima a rolagem). */
  mesaNestaTela: boolean;
}

export function efeitosDoEvento(ev: Evento, ouvinte: Ouvinte): Efeito[] {
  const meu = ouvinte.meuId !== null && eventoEnvolve(ev, ouvinte.meuId);

  // Estes importam para quem é o alvo mesmo com a tela principal tocando o resto.
  if (ev.tipo === 'fim') {
    if (ouvinte.meuId === null) return ev.vencedor ? ['vitoria'] : ['derrota'];
    return ev.vencedor === ouvinte.meuId ? ['vitoria'] : ['derrota'];
  }
  if (ev.tipo === 'troca_proposta') return ouvinte.meuId !== null && ev.proposta.para === ouvinte.meuId ? ['proposta'] : [];

  if (!(ouvinte.tela || !ouvinte.modoControle || meu)) return [];

  switch (ev.tipo) {
    case 'dados':
      return ouvinte.mesaNestaTela ? [] : ['dados'];
    case 'carta':
      return ['carta'];
    case 'passou_inicio':
      return ['salario'];
    case 'recebeu':
      return ['moeda'];
    case 'pagou':
      return ev.para === ouvinte.meuId ? ['moeda'] : ['pagar'];
    case 'comprou':
      return ['comprar'];
    case 'construiu':
      return ['construir'];
    case 'vendeu_construcao':
    case 'hipotecou':
      return ['vender'];
    case 'deshipotecou':
      return ['pagar'];
    case 'incorporou':
      return ['incorporar'];
    case 'cadeia_entrou':
      return ['cadeia'];
    case 'cadeia_saiu':
      return ['liberdade'];
    case 'falencia':
      return ['falencia'];
    case 'troca_aceita':
      return ['troca'];
    default:
      return [];
  }
}
