// Nomes de jogadores para a interface.
import { type EstadoPublico, type JogadorId } from '@bi/shared';

export function nomeJogador(pub: EstadoPublico | null, id: JogadorId | 'banco' | null | undefined): string {
  if (id === 'banco') return 'Banco do Triângulo';
  if (!id) return 'Banco do Triângulo';
  const j = pub?.jogadores.find((x) => x.id === id);
  return j ? j.nome : 'Alguém';
}
