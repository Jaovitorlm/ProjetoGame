// Motor de regras: funções puras, sem rede e sem tela.
// A implementação fica em ./motor/; este arquivo é a API pública usada por servidor e cliente.
export { TABULEIRO, CARTAS } from './motor/tabuleiro';
export { criarPartida, aplicarAcao } from './motor/nucleo';
export { acoesDisponiveis, eventosVisiveis, visaoPublica, visaoPrivada } from './motor/visoes';
export { calcularAluguel, patrimonio, seloEstacao } from './motor/regras';
