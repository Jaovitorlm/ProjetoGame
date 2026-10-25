// Qual som cada acontecimento do jogo faz, para quem e em que segundo da jogada. Funções puras: o cliente só toca o
// que elas devolvem. Os segundos vêm da linha do tempo oficial (`cronogramaDoLote`), igual em todos os aparelhos.
import {
  SEGUNDOS_ATE_A_ESTACAO, SEGUNDOS_ATE_GIRAR, TEMPOS_DA_MESA, cronogramaDoLote, type Evento, type JogadorId,
} from '@bi/shared';
import { giroDaRoleta, tiquesDaRoleta } from '../../mesa/roleta';
import { eventoEnvolve } from '../jogadores';
import type { Efeito } from './efeitos';

export interface Ouvinte {
  meuId: JogadorId | null;
  /** Este aparelho é a tela principal (ouve tudo, não é jogador). */
  tela: boolean;
  /** Há uma tela principal na sala: o celular é só controle e ouve só o que é dele (a tela faz o resto do barulho). */
  modoControle: boolean;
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
      return ['dados'];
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

export interface SomAgendado {
  efeito: Efeito;
  /** Segundos desde a jogada (a hora do servidor que vem no pacote). */
  aos: number;
}

/**
 * Todos os sons de uma jogada, com o segundo de cada um. Os da mesa (pulos, carta saindo do monte, roleta, troca de
 * estação) só tocam onde a mesa aparece: sem tela principal, ou na própria tela principal.
 */
export function sonsDoLote(eventos: Evento[], ouvinte: Ouvinte): SomAgendado[] {
  const sons: SomAgendado[] = [];
  const mesaAqui = ouvinte.tela || !ouvinte.modoControle;
  const momentos = cronogramaDoLote(eventos);
  eventos.forEach((ev, i) => {
    const m = momentos[i]!;
    // A carta e a roleta saem do monte antes de o acontecimento aparecer (é quando a fila da mesa chega no marco).
    const sacou = ev.tipo === 'carta' || ev.tipo === 'roleta';
    for (const efeito of efeitosDoEvento(ev, ouvinte)) sons.push({ efeito, aos: m.inicio + (sacou ? TEMPOS_DA_MESA.vooDaCarta : 0) });
    if (!mesaAqui) return;
    if (sacou) sons.push({ efeito: 'carta_voa', aos: m.inicio });
    if (ev.tipo === 'moveu') for (const pouso of m.pousos ?? []) sons.push({ efeito: 'pulo', aos: pouso });
    if (ev.tipo === 'roleta') {
      const giro = m.inicio + SEGUNDOS_ATE_GIRAR;
      for (const tique of tiquesDaRoleta(giroDaRoleta(ev.anterior, ev.resultado))) sons.push({ efeito: 'roleta_tique', aos: giro + tique });
      sons.push({ efeito: 'roleta_fim', aos: giro + TEMPOS_DA_MESA.roleta.girando });
      if (ev.resultado !== ev.anterior) sons.push({ efeito: 'estacao', aos: m.inicio + SEGUNDOS_ATE_A_ESTACAO });
    }
  });
  return sons.sort((a, b) => a.aos - b.aos);
}
