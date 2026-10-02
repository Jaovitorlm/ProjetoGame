// Motor de regras: funções puras, sem rede e sem tela.
// A implementação fica em ./motor/; este arquivo é a API pública usada por servidor e cliente.
export { TABULEIRO, CARTAS, NIVEIS_POR_VISITA, colegasDaCasa, ehCompravel } from './motor/tabuleiro';
export { criarPartida, aplicarAcao } from './motor/nucleo';
export { acoesDisponiveis, acoesNaCasa, eventosVisiveis, visaoPublica, visaoPrivada } from './motor/visoes';
export {
  calcularAluguel, custoDeshipoteca, custoIncorporacao, patrimonio, seloEstacao, somaDados, tomSeloEstacao,
  type TomSelo,
} from './motor/regras';
