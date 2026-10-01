// O que cada cliente pode ver e fazer: visões pública e privada e a lista de ações disponíveis.
import type { Acao, EstadoJogo, EstadoPrivado, EstadoPublico, Evento, JogadorId } from '../tipos';
import {
  erroConstruir, erroDeshipotecar, erroHipotecar, erroIncorporar, erroVenderConstrucao, lanceMinimo,
} from './regras';
import { FIANCA, ID_HABEAS_CORPUS, POSICOES_COMPRAVEIS, type EstadoLeitura } from './tabuleiro';

export function visaoPublica(estado: EstadoJogo): EstadoPublico {
  const { baralho: _b, cartasGuardadas, propostas: _p, ...resto } = structuredClone(estado);
  const qtdCartasGuardadas: Record<JogadorId, number> = {};
  for (const j of estado.jogadores) qtdCartasGuardadas[j.id] = cartasGuardadas[j.id]?.length ?? 0;
  return { ...resto, qtdCartasGuardadas };
}

export function visaoPrivada(estado: EstadoJogo, jogador: JogadorId): EstadoPrivado {
  return {
    jogador,
    cartasGuardadas: [...(estado.cartasGuardadas[jogador] ?? [])],
    propostas: structuredClone(estado.propostas.filter((t) => t.de === jogador || t.para === jogador)),
  };
}

/**
 * Eventos que um destinatário pode receber (`null` = tela principal). A proposta de troca é privada:
 * só quem propôs e quem recebeu veem o evento; os outros ficam sabendo pelo histórico, sem o conteúdo.
 */
export function eventosVisiveis(eventos: Evento[], jogador: JogadorId | null): Evento[] {
  return eventos.filter((e) => e.tipo !== 'troca_proposta' || e.proposta.de === jogador || e.proposta.para === jogador);
}

function qtdHabeasCorpus(estado: EstadoLeitura, id: JogadorId): number {
  if ('cartasGuardadas' in estado) return (estado.cartasGuardadas[id] ?? []).filter((c) => c === ID_HABEAS_CORPUS).length;
  return estado.qtdCartasGuardadas[id] ?? 0;
}

type ErroGestao = (estado: EstadoLeitura, j: number, pos: number) => string | null;

const GESTAO: [Acao['tipo'], ErroGestao][] = [
  ['construir', erroConstruir],
  ['vender_construcao', erroVenderConstrucao],
  ['hipotecar', erroHipotecar],
  ['deshipotecar', erroDeshipotecar],
  ['incorporar', erroIncorporar],
];

/** Tipos de ação que `jogador` pode fazer agora (para o cliente mostrar os botões). */
export function acoesDisponiveis(estado: EstadoJogo | EstadoPublico, jogador: JogadorId): Acao['tipo'][] {
  const j = estado.jogadores.findIndex((p) => p.id === jogador);
  if (j < 0 || estado.fase === 'fim') return [];
  const p = estado.jogadores[j];
  if (p.falido) return [];
  const daVez = j === estado.vez;
  const acoes: Acao['tipo'][] = [];
  const gestao = (tipos: Acao['tipo'][]) => {
    for (const [tipo, erro] of GESTAO) {
      if (tipos.includes(tipo) && POSICOES_COMPRAVEIS.some((pos) => erro(estado, j, pos) === null)) acoes.push(tipo);
    }
  };

  switch (estado.fase) {
    case 'rolar':
      if (!daVez) break;
      acoes.push('rolar');
      if (p.naCadeia && p.dinheiro >= FIANCA) acoes.push('pagar_fianca');
      if (p.naCadeia && qtdHabeasCorpus(estado, p.id) > 0) acoes.push('usar_habeas_corpus');
      gestao(GESTAO.map(([t]) => t));
      break;
    case 'decisao_compra':
      if (!daVez || !estado.compraPendente) break;
      if (p.dinheiro >= estado.compraPendente.preco) acoes.push('comprar');
      acoes.push('recusar_compra');
      break;
    case 'leilao': {
      const L = estado.leilao;
      if (!L || !L.ativos.includes(p.id) || L.lider === p.id) break;
      if (p.dinheiro >= lanceMinimo(L)) acoes.push('lance');
      acoes.push('desistir_leilao');
      break;
    }
    case 'votacao': {
      const V = estado.votacao;
      if (V && V.alvo !== p.id && !(p.id in V.votos)) acoes.push('votar');
      break;
    }
    case 'divida': {
      const d = estado.divida;
      if (!d || d.devedor !== p.id) break;
      if (p.dinheiro >= d.credores.reduce((a, c) => a + c.valor, 0)) acoes.push('pagar_divida');
      acoes.push('declarar_falencia');
      gestao(['vender_construcao', 'hipotecar']);
      break;
    }
    case 'pos_rolagem':
      if (!daVez) break;
      acoes.push('encerrar_vez');
      gestao(GESTAO.map(([t]) => t));
      break;
  }

  const podeNegociar = estado.fase !== 'leilao' && estado.fase !== 'votacao';
  if (podeNegociar && estado.jogadores.some((q, i) => i !== j && !q.falido)) acoes.push('propor_troca');
  if ('propostas' in estado) {
    if (podeNegociar && estado.propostas.some((t) => t.para === p.id)) acoes.push('aceitar_troca');
    if (estado.propostas.some((t) => t.para === p.id)) acoes.push('recusar_troca');
    if (estado.propostas.some((t) => t.de === p.id)) acoes.push('cancelar_troca');
  }
  return acoes;
}

/**
 * Ações de gestão (construir, vender construção, hipotecar, tirar hipoteca, Incorporadora) que `jogador`
 * pode fazer agora na casa `pos`. Vale a fase e a vez de `acoesDisponiveis` e as validações da casa.
 */
export function acoesNaCasa(estado: EstadoJogo | EstadoPublico, jogador: JogadorId, pos: number): Acao['tipo'][] {
  const j = estado.jogadores.findIndex((p) => p.id === jogador);
  if (j < 0) return [];
  const disponiveis = acoesDisponiveis(estado, jogador);
  return GESTAO.filter(([tipo, erro]) => disponiveis.includes(tipo) && erro(estado, j, pos) === null).map(([tipo]) => tipo);
}
