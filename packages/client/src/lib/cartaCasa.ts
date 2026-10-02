// Rótulos de exibição de uma casa na carta (frente e verso).
import { GRUPOS, formatarReais, type Casa, type TipoCasa } from '@bi/shared';

export const COR_SEM_GRUPO = '#9aa3b5';

/** Linha de apoio sob o nome: o valor ou a ação da casa. Igual ao rótulo impresso no tabuleiro 3D. */
export function subtituloDaCasa(c: Casa): string {
  switch (c.tipo) {
    case 'inicio':
    case 'receba': return `receba ${formatarReais(c.valor ?? 0)}`;
    case 'imposto': return `pague ${formatarReais(c.valor ?? 0)}`;
    case 'cadeia': return 'só visitando';
    case 'parada_livre': return 'parada livre';
    case 'va_para_cadeia': return 'sem passar pelo Marco Zero';
    case 'previsao_tempo': return 'gire a roleta';
    case 'sorte_reves': return 'puxe uma carta';
    default: return c.preco ? formatarReais(c.preco) : '';
  }
}

const ROTULO_DO_TIPO: Record<TipoCasa, string> = {
  inicio: 'Ponto de Partida',
  propriedade: 'Propriedade',
  transporte: 'Companhia de transporte',
  servico: 'Companhia de serviço',
  sorte_reves: 'Sorte ou Revés',
  previsao_tempo: 'Previsão do Tempo',
  imposto: 'Imposto',
  receba: 'Dinheiro na mão',
  cadeia: 'Cadeia',
  parada_livre: 'Parada Livre',
  va_para_cadeia: 'Vá para a Cadeia',
};

/** Selo da faixa: o grupo de cor das propriedades, ou o tipo da casa (companhias, cartas, cantos). */
export function rotuloDaFaixa(c: Casa): string {
  return c.grupo ? GRUPOS[c.grupo].nome : ROTULO_DO_TIPO[c.tipo];
}
