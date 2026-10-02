// Bots: decidem a jogada de quem não é uma pessoa. Servem ao simulador (balanceamento) e ao modo solo do servidor.
import type { Acao, EstadoJogo, JogadorId } from '../tipos';
import {
  custoDeshipoteca, custoIncorporacao, erroConstruir, erroDeshipotecar, erroHipotecar, erroIncorporar,
  erroVenderConstrucao,
} from '../motor/regras';
import { casasDoGrupo, ID_HABEAS_CORPUS, POSICOES_COMPRAVEIS, TABULEIRO } from '../motor/tabuleiro';

const RESERVA = 150;

export type Entrada = Acao & { jogador: JogadorId };

/** Posições compráveis que o jogador possui. */
export function minhas(s: EstadoJogo, id: JogadorId): number[] {
  return POSICOES_COMPRAVEIS.filter((pos) => s.posses[pos].dono === id);
}

/** Construir, tirar hipoteca e Incorporadora, guardando uma reserva. */
function gestaoDoBot(s: EstadoJogo, j: number): Entrada | null {
  const p = s.jogadores[j];
  const jogador = p.id;
  for (const pos of minhas(s, jogador)) {
    if (!erroDeshipotecar(s, j, pos) && p.dinheiro - custoDeshipoteca(pos) > 400) return { tipo: 'deshipotecar', jogador, pos };
  }
  for (const pos of POSICOES_COMPRAVEIS) {
    if (!erroIncorporar(s, j, pos) && p.dinheiro - custoIncorporacao(pos) >= RESERVA) return { tipo: 'incorporar', jogador, pos };
  }
  for (const pos of minhas(s, jogador)) {
    if (!erroConstruir(s, j, pos) && p.dinheiro - TABULEIRO[pos].construcao! >= RESERVA) return { tipo: 'construir', jogador, pos };
  }
  return null;
}

/** De vez em quando, tenta comprar o lote que falta para fechar um grupo. */
function propostaDoBot(s: EstadoJogo, j: number, rng: (max: number) => number): Entrada | null {
  const p = s.jogadores[j];
  if (rng(100) >= 3 || s.propostas.some((t) => t.de === p.id)) return null;
  for (const pos of POSICOES_COMPRAVEIS) {
    const casa = TABULEIRO[pos];
    const dono = s.posses[pos].dono;
    if (casa.tipo !== 'propriedade' || !dono || dono === p.id) continue;
    const grupo = casasDoGrupo(casa.grupo!);
    if (!grupo.filter((q) => q !== pos).every((q) => s.posses[q].dono === p.id)) continue;
    if (grupo.some((q) => s.posses[q].construcoes > 0)) continue;
    const valor = Math.round(casa.preco! * 1.5);
    if (p.dinheiro - valor < RESERVA) continue;
    return {
      tipo: 'propor_troca', jogador: p.id, para: dono,
      oferece: { dinheiro: valor, posses: [], habeasCorpus: 0 }, pede: { dinheiro: 0, posses: [pos], habeasCorpus: 0 },
    };
  }
  return null;
}

/** Vende construções e hipoteca até poder pagar; senão, falência. */
function dividaDoBot(s: EstadoJogo): Entrada {
  const d = s.divida!;
  const j = s.jogadores.findIndex((q) => q.id === d.devedor);
  const p = s.jogadores[j];
  const total = d.credores.reduce((a, c) => a + c.valor, 0);
  if (p.dinheiro >= total) return { tipo: 'pagar_divida', jogador: p.id };
  const venda = minhas(s, p.id).find((pos) => !erroVenderConstrucao(s, j, pos));
  if (venda !== undefined) return { tipo: 'vender_construcao', jogador: p.id, pos: venda };
  const hip = minhas(s, p.id).find((pos) => !erroHipotecar(s, j, pos));
  if (hip !== undefined) return { tipo: 'hipotecar', jogador: p.id, pos: hip };
  return { tipo: 'declarar_falencia', jogador: p.id };
}

/**
 * A próxima jogada de um bot, ou null se quem precisa agir é uma pessoa (ou ninguém).
 * Propostas de troca esperam a resposta de quem as recebeu; se for uma pessoa, a partida segue sem travar.
 */
export function jogadaDoBot(s: EstadoJogo, rng: (max: number) => number, ehBot: (id: JogadorId) => boolean): Entrada | null {
  if (s.fase === 'fim') return null;
  const pedidoEncerrar = s.encerrarPedidos?.length
    ? s.jogadores.find((p) => !p.falido && ehBot(p.id) && !s.encerrarPedidos.includes(p.id))
    : undefined;
  if (pedidoEncerrar) return { tipo: 'encerrar_partida', jogador: pedidoEncerrar.id };
  const t = s.propostas.find((q) => ehBot(q.para));
  if (t && s.fase !== 'votacao') {
    return rng(100) < 20 ? { tipo: 'aceitar_troca', jogador: t.para, id: t.id } : { tipo: 'recusar_troca', jogador: t.para, id: t.id };
  }
  if (s.fase === 'votacao') {
    const V = s.votacao!;
    const q = s.jogadores.find((x) => !x.falido && ehBot(x.id) && x.id !== V.alvo && !(x.id in V.votos));
    return q ? { tipo: 'votar', jogador: q.id, aprovar: rng(100) < 60 } : null;
  }
  const vez = s.divida ? s.jogadores.find((q) => q.id === s.divida!.devedor)! : s.jogadores[s.vez];
  if (!ehBot(vez.id)) return null;
  const j = s.jogadores.indexOf(vez);
  const p = vez;
  switch (s.fase) {
    case 'rolar': {
      if (p.naCadeia && s.cartasGuardadas[p.id].includes(ID_HABEAS_CORPUS)) return { tipo: 'usar_habeas_corpus', jogador: p.id };
      if (p.naCadeia && p.dinheiro >= 50 + RESERVA) return { tipo: 'pagar_fianca', jogador: p.id };
      return gestaoDoBot(s, j) ?? propostaDoBot(s, j, rng) ?? { tipo: 'rolar', jogador: p.id };
    }
    case 'decisao_compra':
      return p.dinheiro - s.compraPendente!.preco >= RESERVA ? { tipo: 'comprar', jogador: p.id } : { tipo: 'recusar_compra', jogador: p.id };
    case 'divida':
      return dividaDoBot(s);
    case 'pos_rolagem':
      return gestaoDoBot(s, j) ?? propostaDoBot(s, j, rng) ?? { tipo: 'encerrar_vez', jogador: p.id };
  }
}
