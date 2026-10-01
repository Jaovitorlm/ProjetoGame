// Geometria do tabuleiro em grade 11x11 e nomes curtos das casas.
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

const CURTOS: Record<number, string> = {
  0: 'Marco Zero',
  1: 'Cruzeiro',
  2: 'Sorte ou Revés',
  3: 'Tapuirama',
  4: 'IPTU',
  5: 'Terminal',
  6: 'Luizote',
  7: 'Previsão',
  8: 'Canaã',
  9: 'Planalto',
  10: 'Cadeia',
  11: 'Roosevelt',
  12: 'CEMIG',
  13: 'Pacaembu',
  14: 'Marta Helena',
  15: 'Aeroporto',
  16: 'Custódio',
  17: 'Sorte ou Revés',
  18: 'Segismundo',
  19: 'Tibery',
  20: 'Sabiá',
  21: 'João Pinheiro',
  22: 'Previsão',
  23: 'João Naves',
  24: 'Afonso Pena',
  25: 'Algar',
  26: 'Umuarama',
  27: 'Santa Mônica',
  28: 'DMAE',
  29: 'UFU',
  30: 'Vá p/ Cadeia',
  31: 'Patrimônio',
  32: 'Fundinho',
  33: 'Sorte ou Revés',
  34: 'Rondon',
  35: 'Rodoviária',
  36: 'Praia Clube',
  37: 'Karaíba',
  38: 'Camaru',
  39: 'Morada',
};

export function nomeCurto(pos: number): string {
  return CURTOS[pos] ?? casa(pos)?.nome ?? String(pos);
}

export function casa(pos: number): Casa {
  return TABULEIRO[pos];
}

export function corDaCasa(c: Casa): string | null {
  if (c.grupo) return GRUPOS[c.grupo].cor;
  return null;
}

/** Ícone para casas sem grupo. */
export function iconeCasa(c: Casa): string {
  switch (c.tipo) {
    case 'inicio': return '🏁';
    case 'sorte_reves': return '❓';
    case 'previsao_tempo': return '🌦️';
    case 'imposto': return '🧾';
    case 'receba': return '🐂';
    case 'cadeia': return '🚔';
    case 'parada_livre': return '🌳';
    case 'va_para_cadeia': return '👮';
    case 'transporte':
      return c.pos === 5 ? '🚌' : c.pos === 15 ? '✈️' : '🚍';
    case 'servico':
      return c.pos === 12 ? '💡' : c.pos === 25 ? '📶' : c.pos === 28 ? '💧' : '🏐';
    default: return '';
  }
}

export function ehCompravel(c: Casa): boolean {
  return c.tipo === 'propriedade' || c.tipo === 'transporte' || c.tipo === 'servico';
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
