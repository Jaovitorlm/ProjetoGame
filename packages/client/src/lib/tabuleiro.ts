// Geometria do tabuleiro em grade 11x11 e consultas de exibição das casas.
import { TABULEIRO, GRUPOS, type Casa, type EstadoPublico, type JogadorId } from '@bi/shared';

export type Lado = 'baixo' | 'esquerda' | 'cima' | 'direita' | 'canto';

/** Linha e coluna (1 a 11, para CSS grid) de cada casa. Marco Zero no canto inferior direito, sentido horário. */
export function posicaoNaGrade(pos: number): { linha: number; coluna: number; lado: Lado } {
  if (pos === 0) return { linha: 11, coluna: 11, lado: 'canto' };
  if (pos < 10) return { linha: 11, coluna: 11 - pos, lado: 'baixo' };
  if (pos === 10) return { linha: 11, coluna: 1, lado: 'canto' };
  if (pos < 20) return { linha: 11 - (pos - 10), coluna: 1, lado: 'esquerda' };
  if (pos === 20) return { linha: 1, coluna: 1, lado: 'canto' };
  if (pos < 30) return { linha: 1, coluna: 1 + (pos - 20), lado: 'cima' };
  if (pos === 30) return { linha: 1, coluna: 11, lado: 'canto' };
  return { linha: 1 + (pos - 30), coluna: 11, lado: 'direita' };
}

export function nomeCurto(pos: number): string {
  const c = casa(pos);
  return c?.curto ?? c?.nome ?? String(pos);
}

export function casa(pos: number): Casa {
  return TABULEIRO[pos];
}

export function corDaCasa(c: Casa): string | null {
  if (c.grupo) return GRUPOS[c.grupo].cor;
  return null;
}

/** Ícone das casas sem grupo de cor (vem dos dados do tabuleiro). */
export function iconeCasa(c: Casa): string {
  return c.icone ?? '';
}

/** Casa que está em jogo agora (compra pendente ou leilão), para destacar no tabuleiro. */
export function casaEmDestaque(pub: EstadoPublico | null): number | null {
  return pub?.compraPendente?.pos ?? null;
}

/** Construções em emoji. `compacto` (casas pequenas do tabuleiro no celular) usa "🏠3" em vez de três casinhas. */
export function textoConstrucoes(n: number, compacto = false): string {
  if (n >= 5) return '🏢';
  if (compacto && n > 1) return `🏠${n}`;
  return '🏠'.repeat(Math.max(0, n));
}

/** Posições das casas de um jogador, na ordem do tabuleiro. */
export function possesDe(pub: EstadoPublico, jogador: JogadorId): number[] {
  return Object.entries(pub.posses)
    .filter(([, p]) => p.dono === jogador)
    .map(([k]) => Number(k))
    .sort((a, b) => a - b);
}

/** Nomes dos níveis de construção na ordem de `Casa.alugueis`. */
export const NIVEIS_CONSTRUCAO = ['Sem casa', '1 casa', '2 casas', '3 casas', '4 casas', 'Condomínio'];
