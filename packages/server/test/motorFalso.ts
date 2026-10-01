// Motor simplificado para testar o servidor sem depender do motor de regras real.
import { REGRAS_PADRAO, criarPartida as criarPartidaReal } from '@bi/shared';
import type { EstadoJogo, JogadorInicial, Regras } from '@bi/shared';
import type { Motor } from '../src/salas';

export function estadoFalso(jogadores: JogadorInicial[], regras: Regras = REGRAS_PADRAO, agora = 0): EstadoJogo {
  return {
    id: 'teste',
    versao: 0,
    regras,
    jogadores: jogadores.map((j) => ({
      ...j,
      dinheiro: regras.dinheiroInicial,
      pos: 0,
      naCadeia: false,
      tentativasCadeia: 0,
      perderVezes: 0,
      duplasSeguidas: 0,
      incorporadoraUsada: false,
      falido: false,
    })),
    vez: 0,
    fase: 'rolar',
    estacao: 'seco',
    posses: {},
    ultimosDados: null,
    compraPendente: null,
    divida: null,
    votacao: null,
    propostas: [],
    baralho: ['SEGREDO-1', 'SEGREDO-2'],
    cartasGuardadas: Object.fromEntries(jogadores.map((j) => [j.id, [`carta-de-${j.id}`]])),
    inicio: agora,
    prazoTurno: regras.segundosTurno > 0 ? agora + regras.segundosTurno * 1000 : null,
    vencedor: null,
    encerrarPedidos: [],
    historico: [],
  };
}

/** Cada ação incrementa a versão e gera um evento 'mensagem' com o tipo da ação e o jogador. */
export const motorFalso: Motor = {
  criarPartida: (_id, jogadores, regras, ctx) => estadoFalso(jogadores, regras, ctx.agora),
  aplicarAcao: (estado, acao, ctx) => {
    if (acao.tipo === 'comprar') return { ok: false, erro: 'Não há nada para comprar.' };
    const quem = 'jogador' in acao ? acao.jogador : 'sistema';
    const fim = acao.tipo === 'declarar_falencia' || acao.tipo === 'verificar_fim';
    const novo: EstadoJogo = {
      ...estado,
      versao: estado.versao + 1,
      vez: (estado.vez + 1) % estado.jogadores.length,
      fase: fim ? 'fim' : estado.fase,
      prazoTurno: estado.regras.segundosTurno > 0 ? ctx.agora + estado.regras.segundosTurno * 1000 : null,
      historico: [...estado.historico, `${quem}:${acao.tipo}`],
    };
    return { ok: true, estado: novo, eventos: [{ tipo: 'mensagem', texto: `${quem}:${acao.tipo}` }] };
  },
  visaoPublica: (estado) => {
    const { baralho: _b, cartasGuardadas, propostas: _p, ...resto } = estado;
    return {
      ...resto,
      qtdCartasGuardadas: Object.fromEntries(Object.entries(cartasGuardadas).map(([k, v]) => [k, v.length])),
    };
  },
  visaoPrivada: (estado, jogador) => ({
    jogador,
    cartasGuardadas: estado.cartasGuardadas[jogador] ?? [],
    propostas: estado.propostas.filter((p) => p.de === jogador || p.para === jogador),
  }),
};

/** true enquanto o motor real ainda for o stub que lança "não implementado". */
export function motorRealPronto(): boolean {
  try {
    criarPartidaReal(
      'sonda',
      [
        { id: 'a', nome: 'A', peao: 'sabia', cor: '#000' },
        { id: 'b', nome: 'B', peao: 'viola', cor: '#fff' },
      ],
      REGRAS_PADRAO,
      { rng: () => 0, agora: 0 },
    );
    return true;
  } catch (e) {
    return !String((e as Error).message).includes('não implementado');
  }
}
