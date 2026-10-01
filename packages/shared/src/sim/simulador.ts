// Simulador: bots simples jogam muitas partidas para medir duração e balanceamento,
// e servem de teste de robustez do motor (exceções e estados inválidos são reportados).
// Uso: pnpm sim [partidas]   (padrão 1000)
import type { Acao, AcaoSistema, Contexto, EstadoJogo, Evento, JogadorId, Regras } from '../tipos';
import { ESTACOES, LISTA_ESTACOES } from '../meta';
import { aplicarAcao, criarPartida } from '../motor/nucleo';
import {
  custoDeshipoteca, custoIncorporacao, erroConstruir, erroDeshipotecar, erroHipotecar, erroIncorporar,
  erroVenderConstrucao, grupoCompleto,
} from '../motor/regras';
import { casasDoGrupo, CARTAS, ID_HABEAS_CORPUS, POSICOES_COMPRAVEIS, TABULEIRO } from '../motor/tabuleiro';
import { REGRAS_PADRAO } from '../tipos';
import { rngComSemente } from './rng';

const RESERVA = 150;
const SEGUNDOS_POR_TURNO = 20;
const LIMITE_ACOES = 20_000;

type Entrada = (Acao & { jogador: JogadorId }) | AcaoSistema;

// ---------------------------------------------------------------- Bots

function minhas(s: EstadoJogo, id: JogadorId): number[] {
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
    if (!erroIncorporar(s, j, pos) && p.dinheiro - custoIncorporacao(s, pos) >= RESERVA) return { tipo: 'incorporar', jogador, pos };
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

function acaoDoBot(s: EstadoJogo, rng: (max: number) => number): Entrada {
  const t = s.propostas[0];
  if (t && s.fase !== 'leilao' && s.fase !== 'votacao') {
    return rng(100) < 20 ? { tipo: 'aceitar_troca', jogador: t.para, id: t.id } : { tipo: 'recusar_troca', jogador: t.para, id: t.id };
  }
  const j = s.vez;
  const p = s.jogadores[j];
  switch (s.fase) {
    case 'rolar': {
      if (p.naCadeia && s.cartasGuardadas[p.id].includes(ID_HABEAS_CORPUS)) return { tipo: 'usar_habeas_corpus', jogador: p.id };
      if (p.naCadeia && p.dinheiro >= 50 + RESERVA) return { tipo: 'pagar_fianca', jogador: p.id };
      return gestaoDoBot(s, j) ?? propostaDoBot(s, j, rng) ?? { tipo: 'rolar', jogador: p.id };
    }
    case 'decisao_compra':
      return p.dinheiro - s.compraPendente!.preco >= RESERVA ? { tipo: 'comprar', jogador: p.id } : { tipo: 'recusar_compra', jogador: p.id };
    case 'leilao': {
      const L = s.leilao!;
      const id = L.ativos.find((a) => a !== L.lider)!;
      const q = s.jogadores.find((x) => x.id === id)!;
      const preco = TABULEIRO[L.pos].preco!;
      const proximo = L.lanceAtual + Math.max(5, Math.round(preco * 0.05));
      const limite = Math.min(preco, q.dinheiro - RESERVA / 2);
      return proximo <= limite ? { tipo: 'lance', jogador: id, valor: proximo } : { tipo: 'desistir_leilao', jogador: id };
    }
    case 'votacao': {
      const V = s.votacao!;
      const q = s.jogadores.find((x) => !x.falido && x.id !== V.alvo && !(x.id in V.votos))!;
      return { tipo: 'votar', jogador: q.id, aprovar: rng(100) < 60 };
    }
    case 'divida':
      return dividaDoBot(s);
    case 'pos_rolagem':
      return gestaoDoBot(s, j) ?? propostaDoBot(s, j, rng) ?? { tipo: 'encerrar_vez', jogador: p.id };
    case 'fim':
      throw new Error('partida já acabou');
  }
}

// ---------------------------------------------------------------- Validação do estado

const FASES = new Set(['rolar', 'decisao_compra', 'leilao', 'votacao', 'divida', 'pos_rolagem', 'fim']);

function problemas(s: EstadoJogo): string[] {
  const erros: string[] = [];
  for (const j of s.jogadores) {
    if (!Number.isInteger(j.dinheiro) || j.dinheiro < 0) erros.push(`dinheiro inválido de ${j.nome}: ${j.dinheiro}`);
    if (j.pos < 0 || j.pos > 39) erros.push(`posição inválida de ${j.nome}`);
    if (j.falido && minhas(s, j.id).length) erros.push(`${j.nome} faliu mas ainda tem posses`);
  }
  if (!FASES.has(s.fase)) erros.push(`fase impossível: ${s.fase}`);
  if ((s.fase === 'decisao_compra') !== !!s.compraPendente) erros.push('compraPendente fora da fase');
  if ((s.fase === 'leilao') !== !!s.leilao) erros.push('leilão fora da fase');
  if ((s.fase === 'votacao') !== !!s.votacao) erros.push('votação fora da fase');
  if ((s.fase === 'divida') !== !!s.divida) erros.push('dívida fora da fase');
  if (s.fase !== 'fim' && s.jogadores[s.vez].falido) erros.push('vez de jogador falido');
  if (s.fase !== 'fim' && s.jogadores.filter((j) => !j.falido).length < 2) erros.push('partida devia ter acabado');
  for (const pos of POSICOES_COMPRAVEIS) {
    const posse = s.posses[pos];
    const casa = TABULEIRO[pos];
    if (posse.construcoes < 0 || posse.construcoes > 5) erros.push(`construções inválidas em ${casa.nome}`);
    if (posse.construcoes > 0) {
      if (casa.tipo !== 'propriedade' || !posse.dono || !grupoCompleto(s, casa.grupo!, posse.dono)) erros.push(`construção sem grupo completo em ${casa.nome}`);
      else if (casasDoGrupo(casa.grupo!).some((q) => s.posses[q].hipotecada)) erros.push(`construção com hipoteca no grupo de ${casa.nome}`);
    }
    if (!posse.dono && (posse.construcoes || posse.hipotecada)) erros.push(`casa sem dono com construção ou hipoteca: ${casa.nome}`);
  }
  const cartas = [...s.baralho, ...Object.values(s.cartasGuardadas).flat()];
  if (new Set(cartas).size !== cartas.length) erros.push('carta duplicada entre baralho e mãos');
  if (cartas.some((c) => !CARTAS.some((k) => k.id === c))) erros.push('carta desconhecida');
  return erros;
}

// ---------------------------------------------------------------- Uma partida

interface ResultadoPartida {
  acoes: number;
  turnos: number;
  travou: boolean;
  motivoFim: 'falencia' | 'tempo' | 'travou';
  dinheiroFinal: number[];
  vencedorIdx: number;
  aluguelPorCasa: Record<number, number>;
  turnosPorEstacao: Record<string, number>;
  recusas: Record<string, number>;
  /** Motivo da dívida que levou à falência (ex.: "Aluguel de Tibery", "IPTU"). */
  causaFalencia: string | null;
  problemas: string[];
}

const NOME_PARA_POS = new Map(TABULEIRO.map((c) => [c.nome, c.pos]));

function jogarPartida(semente: number, nJogadores: number, regras: Regras): ResultadoPartida {
  const rng = rngComSemente(semente);
  const ctx: Contexto = { rng, agora: 0 };
  const jogadores = Array.from({ length: nJogadores }, (_, i) => ({
    id: `bot${i}`, nome: `Bot ${i + 1}`, peao: 'periquito' as const, cor: '#000000',
  }));
  let s = criarPartida(`sim${semente}`, jogadores, regras, ctx);
  const r: ResultadoPartida = {
    acoes: 0, turnos: 1, travou: false, motivoFim: 'travou', dinheiroFinal: [], vencedorIdx: -1,
    aluguelPorCasa: {}, turnosPorEstacao: { [s.estacao]: 1 }, recusas: {}, causaFalencia: null, problemas: [],
  };
  const registrar = (eventos: Evento[]) => {
    for (const e of eventos) {
      if (e.tipo === 'vez') {
        r.turnos++;
        r.turnosPorEstacao[s.estacao] = (r.turnosPorEstacao[s.estacao] ?? 0) + 1;
        ctx.agora += SEGUNDOS_POR_TURNO * 1000;
      }
      if (e.tipo === 'pagou' && e.para && e.motivo.startsWith('Aluguel de ')) {
        const pos = NOME_PARA_POS.get(e.motivo.slice('Aluguel de '.length))!;
        r.aluguelPorCasa[pos] = (r.aluguelPorCasa[pos] ?? 0) + e.valor;
      }
    }
  };

  while (s.fase !== 'fim' && r.acoes < LIMITE_ACOES) {
    const acao = acaoDoBot(s, rng);
    const motivoDivida = s.divida?.motivo ?? null;
    let res = aplicarAcao(s, acao, ctx);
    if (!res.ok) {
      const chave = `${acao.tipo}: ${res.erro}`;
      r.recusas[chave] = (r.recusas[chave] ?? 0) + 1;
      res = aplicarAcao(s, { tipo: 'tempo_esgotado' }, ctx);
      if (!res.ok) throw new Error(`tempo_esgotado recusado: ${res.erro}`);
    }
    r.acoes++;
    s = res.estado;
    registrar(res.eventos);
    if (res.eventos.some((e) => e.tipo === 'falencia')) r.causaFalencia ??= motivoDivida;
    if (res.eventos.some((e) => e.tipo === 'vez')) {
      const fim = aplicarAcao(s, { tipo: 'verificar_fim' }, ctx);
      if (fim.ok) s = fim.estado;
    }
    const erros = problemas(s);
    if (erros.length) {
      r.problemas.push(`semente ${semente}, ação ${r.acoes} (${acao.tipo}): ${erros.join('; ')}`);
      break;
    }
  }
  r.travou = s.fase !== 'fim';
  if (!r.travou) r.motivoFim = s.jogadores.some((j) => j.falido) ? 'falencia' : 'tempo';
  r.dinheiroFinal = s.jogadores.filter((j) => !j.falido).map((j) => j.dinheiro);
  r.vencedorIdx = s.jogadores.findIndex((j) => j.id === s.vencedor);
  return r;
}

// ---------------------------------------------------------------- Relatório

function media(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}

function pct(n: number, total: number): string {
  return `${((100 * n) / total).toFixed(1)}%`;
}

function rodarCenario(titulo: string, partidas: number, nJogadores: number, regras: Regras): number {
  const resultados: ResultadoPartida[] = [];
  const excecoes: string[] = [];
  const inicio = Date.now();
  for (let i = 0; i < partidas; i++) {
    try {
      resultados.push(jogarPartida(i + 1, nJogadores, regras));
    } catch (e) {
      excecoes.push(`semente ${i + 1}: ${e instanceof Error ? e.stack : String(e)}`);
    }
  }
  const n = resultados.length;
  const fim = (m: ResultadoPartida['motivoFim']) => resultados.filter((r) => r.motivoFim === m).length;
  const aluguel: Record<number, number> = {};
  const estacoes: Record<string, number> = {};
  const recusas: Record<string, number> = {};
  const vitorias = new Array(nJogadores).fill(0);
  const causas: Record<string, number> = {};
  for (const r of resultados) {
    for (const [k, v] of Object.entries(r.aluguelPorCasa)) aluguel[Number(k)] = (aluguel[Number(k)] ?? 0) + v;
    for (const [k, v] of Object.entries(r.turnosPorEstacao)) estacoes[k] = (estacoes[k] ?? 0) + v;
    for (const [k, v] of Object.entries(r.recusas)) recusas[k] = (recusas[k] ?? 0) + v;
    if (r.vencedorIdx >= 0) vitorias[r.vencedorIdx]++;
    if (r.causaFalencia) {
      const causa = r.causaFalencia.startsWith('Aluguel de ') ? 'Aluguel' : r.causaFalencia;
      causas[causa] = (causas[causa] ?? 0) + 1;
    }
  }
  const totalTurnos = Object.values(estacoes).reduce((a, b) => a + b, 0);
  const problemasTodos = resultados.flatMap((r) => r.problemas);

  console.log(`\n=== ${titulo} (${partidas} partidas, ${nJogadores} jogadores, ${((Date.now() - inicio) / 1000).toFixed(1)} s) ===`);
  const rodadas = resultados.map((r) => r.turnos / nJogadores).sort((a, b) => a - b);
  const quantil = (q: number) => rodadas[Math.min(rodadas.length - 1, Math.floor(q * rodadas.length))]?.toFixed(0);
  console.log(`Duração média: ${media(rodadas).toFixed(1)} rodadas (mediana ${quantil(0.5)}, 10% ${quantil(0.1)}, 90% ${quantil(0.9)}), ${media(resultados.map((r) => r.acoes)).toFixed(0)} ações`);
  console.log(`Fim por falência: ${pct(fim('falencia'), n)} | por tempo: ${pct(fim('tempo'), n)} | travadas (limite de ${LIMITE_ACOES} ações): ${fim('travou')}`);
  console.log(`Causa da falência: ${Object.entries(causas).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, n)}`).join(' | ')}`);
  console.log(`Dinheiro médio no fim (não falidos): R$ ${media(resultados.flatMap((r) => r.dinheiroFinal)).toFixed(0)}`);
  console.log(`Vitórias por ordem de jogada: ${vitorias.map((v, i) => `${i + 1}º ${pct(v, n)}`).join(' | ')}`);
  console.log('Casas mais lucrativas (aluguel médio por partida):');
  Object.entries(aluguel).sort((a, b) => b[1] - a[1]).slice(0, 10)
    .forEach(([pos, v]) => console.log(`  ${TABULEIRO[Number(pos)].nome.padEnd(28)} R$ ${(v / n).toFixed(0)}`));
  console.log(`Turnos por estação: ${LISTA_ESTACOES.map((e) => `${ESTACOES[e].nome} ${pct(estacoes[e] ?? 0, totalTurnos)}`).join(' | ')}`);
  const listaRecusas = Object.entries(recusas).sort((a, b) => b[1] - a[1]);
  if (listaRecusas.length) {
    console.log('Ações dos bots recusadas pelo motor:');
    listaRecusas.slice(0, 10).forEach(([k, v]) => console.log(`  ${v}x ${k}`));
  }
  if (problemasTodos.length) {
    console.log(`ESTADOS INVÁLIDOS: ${problemasTodos.length}`);
    problemasTodos.slice(0, 10).forEach((p) => console.log(`  ${p}`));
  }
  if (excecoes.length) {
    console.log(`EXCEÇÕES: ${excecoes.length}`);
    excecoes.slice(0, 3).forEach((e) => console.log(`  ${e}`));
  }
  return problemasTodos.length + excecoes.length;
}

const partidas = Number(process.argv[2] ?? 1000) || 1000;
const regras2 = { ...REGRAS_PADRAO, segundosTurno: 0 };
const classicas: Regras = {
  ...regras2,
  leilaoObrigatorio: false, propriedadesIniciais: false, construcaoPorIgual: true, aluguelDobroGrupoCompleto: true,
  condominioCom3Casas: false, incorporadora: false, lanceFantasma: false, minutosLimite: 0, fimNaPrimeiraFalencia: false,
};
let falhas = 0;
falhas += rodarCenario('2 jogadores, regras padrão', partidas, 2, regras2);
falhas += rodarCenario('4 jogadores, regras padrão', partidas, 4, regras2);
falhas += rodarCenario('2 jogadores, regras clássicas, sem limite de tempo', partidas, 2, classicas);
if (falhas > 0) process.exitCode = 1;
