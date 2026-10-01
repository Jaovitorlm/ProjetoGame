// Jogadores na interface: nome para exibir e se um evento do motor envolve alguém.
import type { EstadoPublico, Evento, JogadorId } from '@bi/shared';

/** Nome de um jogador, ou do banco quando quem age é o Banco do Triângulo. */
export function nomeJogador(pub: EstadoPublico | null, id: JogadorId | 'banco'): string {
  if (id === 'banco') return 'Banco do Triângulo';
  return pub?.jogadores.find((x) => x.id === id)?.nome ?? 'Alguém';
}

/** true se o evento tem `id` como quem age, quem paga, quem recebe ou quem vence. */
export function eventoEnvolve(ev: Evento, id: JogadorId): boolean {
  switch (ev.tipo) {
    case 'pagou':
      return ev.de === id || ev.para === id;
    case 'incorporou':
      return ev.jogador === id || ev.de === id;
    case 'leilao_fim':
    case 'fim':
      return ev.vencedor === id;
    case 'falencia':
      return ev.jogador === id || ev.credor === id;
    case 'troca_proposta':
      return ev.proposta.de === id || ev.proposta.para === id;
    default:
      return 'jogador' in ev && ev.jogador === id;
  }
}
