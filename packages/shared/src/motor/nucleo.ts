// Núcleo do motor: criação da partida e aplicação de ações.
// Toda ação trabalha numa cópia (structuredClone) do estado; a entrada nunca é alterada.
import type {
  AcaoJogador, AcaoSistema, Contexto, EstadoJogo, Evento, Fase, Jogador, JogadorId, JogadorInicial, OfertaTroca,
  Posse, Regras, Resultado,
} from '../tipos';
import { ESTACOES, formatarReais as rs, LISTA_ESTACOES } from '../meta';
import {
  calcularAluguel, construcaoAposVenda, custoDeshipoteca, custoIncorporacao, erroConstruir, erroDeshipotecar,
  erroHipotecar, erroIncorporar, erroVenderConstrucao, patrimonio, proximaConstrucao, somaDados,
} from './regras';
import {
  CARTAS, CARTAS_POR_ID, casasDoGrupo, FIANCA, ID_HABEAS_CORPUS, NUM_CASAS, POS_CADEIA, POSICOES_COMPRAVEIS,
  TABULEIRO,
} from './tabuleiro';

const MAX_HISTORICO = 100;

/** Execução de uma ação: cópia do estado, eventos gerados, sorteio e relógio. */
interface Exec {
  s: EstadoJogo;
  ev: Evento[];
  ctx: Contexto;
}

/** Erro de regra: interrompe a ação e vira { ok: false, erro }. A cópia do estado é descartada. */
class ErroRegra extends Error {}

function falha(mensagem: string): never {
  throw new ErroRegra(mensagem);
}

/** Linha no histórico (limitado às mais recentes) e evento 'mensagem'. */
function log(x: Exec, texto: string): void {
  x.s.historico.push(texto);
  if (x.s.historico.length > MAX_HISTORICO) x.s.historico.splice(0, x.s.historico.length - MAX_HISTORICO);
  x.ev.push({ tipo: 'mensagem', texto });
}

function idxJogador(s: EstadoJogo, id: JogadorId): number {
  return s.jogadores.findIndex((j) => j.id === id);
}

function nomeJogador(s: EstadoJogo, id: JogadorId | null): string {
  if (id === null) return 'o banco';
  return s.jogadores.find((j) => j.id === id)?.nome ?? id;
}

/** Fisher-Yates com o sorteio do contexto. */
function embaralhar<T>(lista: T[], rng: (max: number) => number): T[] {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const k = rng(i + 1);
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
}

// ================================================================ Criação

/** Cria uma partida nova (sorteia estação inicial, embaralha cartas, aplica regras de início). */
export function criarPartida(id: string, jogadores: JogadorInicial[], regras: Regras, ctx: Contexto): EstadoJogo {
  if (jogadores.length < 2 || jogadores.length > 6) throw new Error('A partida precisa de 2 a 6 jogadores.');
  if (new Set(jogadores.map((j) => j.id)).size !== jogadores.length) throw new Error('Jogadores com id repetido.');
  const lista: Jogador[] = jogadores.map((j) => ({
    id: j.id,
    nome: j.nome,
    peao: j.peao,
    cor: j.cor,
    dinheiro: regras.dinheiroInicial,
    pos: 0,
    naCadeia: false,
    tentativasCadeia: 0,
    perderVezes: 0,
    duplasSeguidas: 0,
    incorporadoraUsada: false,
    falido: false,
  }));
  const estacao = LISTA_ESTACOES[ctx.rng(LISTA_ESTACOES.length)];
  const baralho = embaralhar(CARTAS.map((c) => c.id), ctx.rng);
  const posses: Record<number, Posse> = {};
  for (const pos of POSICOES_COMPRAVEIS) posses[pos] = { dono: null, construcoes: 0, hipotecada: false };
  const cartasGuardadas: Record<JogadorId, string[]> = {};
  for (const j of lista) cartasGuardadas[j.id] = [];

  const historico: string[] = [];
  historico.push(`A partida começou! Estação inicial: ${ESTACOES[estacao].nome}. ${ESTACOES[estacao].efeito}`);

  if (regras.propriedadesIniciais) {
    const pool = TABULEIRO.filter((c) => c.tipo === 'propriedade').map((c) => c.pos);
    const recebidas: Record<JogadorId, string[]> = {};
    for (let rodada = 0; rodada < 3; rodada++) {
      for (const j of lista) {
        if (pool.length === 0) break;
        const pos = pool.splice(ctx.rng(pool.length), 1)[0];
        posses[pos].dono = j.id;
        j.dinheiro -= TABULEIRO[pos].preco!;
        (recebidas[j.id] ??= []).push(TABULEIRO[pos].nome);
      }
    }
    for (const j of lista) {
      if (recebidas[j.id]) historico.push(`${j.nome} recebeu ${recebidas[j.id].join(', ')} (pagou o preço de tabela).`);
    }
  }
  historico.push(`Vez de ${lista[0].nome}.`);

  return {
    id,
    versao: 0,
    regras: { ...regras },
    jogadores: lista,
    vez: 0,
    fase: 'rolar',
    estacao,
    posses,
    ultimosDados: null,
    compraPendente: null,
    leilao: null,
    divida: null,
    votacao: null,
    propostas: [],
    baralho,
    cartasGuardadas,
    inicio: ctx.agora,
    prazoTurno: regras.segundosTurno > 0 ? ctx.agora + regras.segundosTurno * 1000 : null,
    vencedor: null,
    historico,
  };
}

// ================================================================ Aplicar ação

const SEM_MUDANCA = Symbol('sem_mudanca');

/** Aplica uma ação. Nunca muta `estado`. Ação inválida devolve { ok: false, erro } com mensagem em português. */
export function aplicarAcao(estado: EstadoJogo, acao: AcaoJogador | AcaoSistema, ctx: Contexto): Resultado {
  if (estado.fase === 'fim') return { ok: false, erro: 'A partida já acabou.' };
  const x: Exec = { s: structuredClone(estado), ev: [], ctx };
  try {
    if (despachar(x, acao) === SEM_MUDANCA) return { ok: true, estado, eventos: [] };
  } catch (e) {
    if (e instanceof ErroRegra) return { ok: false, erro: e.message };
    throw e;
  }
  const s = x.s;
  s.versao = estado.versao + 1;
  if (s.fase === 'fim') {
    s.prazoTurno = null;
  } else if (s.fase !== estado.fase || s.vez !== estado.vez || acao.tipo === 'lance' || acao.tipo === 'tempo_esgotado') {
    s.prazoTurno = s.regras.segundosTurno > 0 ? ctx.agora + s.regras.segundosTurno * 1000 : null;
  }
  return { ok: true, estado: s, eventos: x.ev };
}
export const applyAction = aplicarAcao;

function despachar(x: Exec, acao: AcaoJogador | AcaoSistema): void | typeof SEM_MUDANCA {
  const s = x.s;
  if (acao.tipo === 'tempo_esgotado') return tempoEsgotado(x);
  if (acao.tipo === 'verificar_fim') {
    if (!tempoAcabou(s, x.ctx.agora)) return SEM_MUDANCA;
    encerrarPartida(x, 'Acabou o tempo da partida.');
    return;
  }
  const j = idxJogador(s, acao.jogador);
  if (j < 0) falha('Jogador não encontrado nesta partida.');
  if (s.jogadores[j].falido) falha('Você já faliu, sô. Agora é só torcer pelos outros.');

  switch (acao.tipo) {
    case 'rolar':
      exigirVez(x, j, ['rolar']);
      return rolarDados(x, j);
    case 'comprar':
      return comprar(x, j);
    case 'recusar_compra':
      exigirVez(x, j, ['decisao_compra']);
      return recusarCompra(x);
    case 'lance':
      return darLance(x, j, acao.valor);
    case 'desistir_leilao':
      return desistirLeilao(x, j);
    case 'pagar_fianca':
      return pagarFianca(x, j);
    case 'usar_habeas_corpus':
      return usarHabeasCorpus(x, j);
    case 'construir':
      exigirGestao(x, j, 'construir');
      return fazerConstrucao(x, j, acao.pos);
    case 'vender_construcao':
      exigirGestao(x, j, 'vender_construcao');
      return fazerVenda(x, j, acao.pos);
    case 'hipotecar':
      exigirGestao(x, j, 'hipotecar');
      return fazerHipoteca(x, j, acao.pos);
    case 'deshipotecar':
      exigirGestao(x, j, 'deshipotecar');
      return fazerDeshipoteca(x, j, acao.pos);
    case 'incorporar':
      exigirGestao(x, j, 'incorporar');
      return incorporar(x, j, acao.pos);
    case 'votar':
      return votar(x, j, acao.aprovar);
    case 'pagar_divida':
      exigirDevedor(x, j);
      if (s.jogadores[j].dinheiro < totalDivida(x)) {
        falha(`Ainda faltam ${rs(totalDivida(x) - s.jogadores[j].dinheiro)}. Venda construções, hipoteque ou negocie.`);
      }
      return quitarDivida(x);
    case 'declarar_falencia':
      exigirDevedor(x, j);
      return falir(x, j);
    case 'propor_troca':
      return proporTroca(x, j, acao.para, acao.oferece, acao.pede);
    case 'aceitar_troca':
      return aceitarTroca(x, j, acao.id);
    case 'recusar_troca':
      return recusarTroca(x, j, acao.id);
    case 'cancelar_troca':
      return cancelarTroca(x, j, acao.id);
    case 'encerrar_vez':
      exigirVez(x, j, ['pos_rolagem']);
      if (tempoAcabou(s, x.ctx.agora)) return encerrarPartida(x, 'Acabou o tempo da partida.');
      return passarVez(x);
    default:
      falha('Ação desconhecida.');
  }
}

// ================================================================ Validação de vez e fase

const DESCRICAO_FASE: Record<Fase, string> = {
  rolar: 'agora é hora de rolar os dados',
  decisao_compra: 'agora é hora de decidir a compra',
  leilao: 'tem um leilão rolando',
  votacao: 'tem uma votação em andamento',
  divida: 'tem uma dívida para resolver',
  pos_rolagem: 'os dados já foram rolados nesta vez',
  fim: 'a partida já acabou',
};

function exigirVez(x: Exec, j: number, fases: Fase[]): void {
  if (j !== x.s.vez) falha(`Não é a sua vez, uai. É a vez de ${x.s.jogadores[x.s.vez].nome}.`);
  if (!fases.includes(x.s.fase)) falha(`Agora não dá: ${DESCRICAO_FASE[x.s.fase]}.`);
}

/** Construir, vender, hipotecar, tirar hipoteca e Incorporadora: na própria vez (rolar ou pós-rolagem). Vender e hipotecar também na dívida. */
function exigirGestao(x: Exec, j: number, tipo: 'construir' | 'vender_construcao' | 'hipotecar' | 'deshipotecar' | 'incorporar'): void {
  const s = x.s;
  if ((tipo === 'vender_construcao' || tipo === 'hipotecar') && s.fase === 'divida' && s.divida?.devedor === s.jogadores[j].id) return;
  exigirVez(x, j, ['rolar', 'pos_rolagem']);
}

function exigirDevedor(x: Exec, j: number): void {
  const s = x.s;
  if (s.fase !== 'divida' || !s.divida) falha('Não há dívida para resolver agora.');
  if (s.divida.devedor !== s.jogadores[j].id) falha(`Quem está devendo é ${nomeJogador(s, s.divida.devedor)}.`);
}

// ================================================================ Dinheiro

function receber(x: Exec, j: number, valor: number, motivo: string): void {
  if (valor <= 0) return;
  const p = x.s.jogadores[j];
  p.dinheiro += valor;
  x.ev.push({ tipo: 'recebeu', jogador: p.id, valor, motivo });
  log(x, `${p.nome} recebeu ${rs(valor)} (${motivo}).`);
}

/** Paga se tiver dinheiro; senão abre a fase de dívida e devolve false. */
function cobrar(x: Exec, j: number, para: JogadorId | null, valor: number, motivo: string): boolean {
  return cobrarVarios(x, j, [{ para, valor }], motivo);
}

function cobrarVarios(x: Exec, j: number, credores: { para: JogadorId | null; valor: number }[], motivo: string): boolean {
  const s = x.s;
  const p = s.jogadores[j];
  const lista = credores.filter((c) => c.valor > 0);
  const total = lista.reduce((a, c) => a + c.valor, 0);
  if (total === 0) return true;
  if (p.dinheiro >= total) {
    for (const c of lista) transferir(x, j, c.para, c.valor, motivo);
    return true;
  }
  s.divida = { devedor: p.id, credores: lista, motivo };
  s.fase = 'divida';
  x.ev.push({ tipo: 'divida', jogador: p.id, valor: total });
  log(x, `${p.nome} precisa pagar ${rs(total)} (${motivo}), mas só tem ${rs(p.dinheiro)}. Venda construções, hipoteque ou negocie, sô.`);
  return false;
}

function transferir(x: Exec, j: number, para: JogadorId | null, valor: number, motivo: string): void {
  const s = x.s;
  const p = s.jogadores[j];
  p.dinheiro -= valor;
  if (para) s.jogadores[idxJogador(s, para)].dinheiro += valor;
  x.ev.push({ tipo: 'pagou', de: p.id, para, valor, motivo });
  log(x, `${p.nome} pagou ${rs(valor)} para ${nomeJogador(s, para)} (${motivo}).`);
}

function totalDivida(x: Exec): number {
  return x.s.divida ? x.s.divida.credores.reduce((a, c) => a + c.valor, 0) : 0;
}

// ================================================================ Movimento e casas

function rolarDados(x: Exec, j: number): void {
  const s = x.s;
  const p = s.jogadores[j];
  const d1 = x.ctx.rng(6) + 1;
  const d2 = x.ctx.rng(6) + 1;
  const dupla = d1 === d2;
  s.ultimosDados = [d1, d2];
  x.ev.push({ tipo: 'dados', jogador: p.id, dados: [d1, d2], dupla });
  log(x, `${p.nome} tirou ${d1} e ${d2}${dupla ? ' (dupla!)' : ''}.`);

  if (p.naCadeia) {
    if (dupla) {
      sairCadeia(x, j, 'dupla');
      p.duplasSeguidas = 0;
      andarEResolver(x, j, d1 + d2);
      return;
    }
    p.tentativasCadeia++;
    if (p.tentativasCadeia >= 3) {
      if (!cobrar(x, j, null, FIANCA, 'Fiança da Cadeia')) return;
      sairCadeia(x, j, 'terceira_tentativa');
      andarEResolver(x, j, d1 + d2);
      return;
    }
    log(x, `${p.nome} continua na Cadeia (tentativa ${p.tentativasCadeia} de 3).`);
    s.fase = 'pos_rolagem';
    return;
  }

  if (dupla) {
    p.duplasSeguidas++;
    if (p.duplasSeguidas >= 3) {
      log(x, `Três duplas seguidas! ${p.nome} vai direto para a Cadeia.`);
      irParaCadeia(x, j);
      concluir(x);
      return;
    }
  } else {
    p.duplasSeguidas = 0;
  }
  andarEResolver(x, j, d1 + d2);
}

function andarEResolver(x: Exec, j: number, passos: number): void {
  andar(x, j, passos);
  if (!resolverCasa(x, j)) concluir(x);
}

/** Anda para a frente; paga honorários ao passar ou parar no Marco Zero. */
function andar(x: Exec, j: number, passos: number): void {
  const s = x.s;
  const p = s.jogadores[j];
  const de = p.pos;
  const para = (de + passos) % NUM_CASAS;
  p.pos = para;
  x.ev.push({ tipo: 'moveu', jogador: p.id, de, para, passos });
  if (de + passos >= NUM_CASAS) {
    const valor = s.regras.honorarios;
    p.dinheiro += valor;
    x.ev.push({ tipo: 'passou_inicio', jogador: p.id, valor });
    log(x, `${p.nome} passou pelo Marco Zero e recebeu ${rs(valor)} de honorários.`);
  }
  log(x, `${p.nome} foi para ${TABULEIRO[para].nome}.`);
}

function voltar(x: Exec, j: number, casas: number): void {
  const p = x.s.jogadores[j];
  const de = p.pos;
  const para = (de - casas + NUM_CASAS) % NUM_CASAS;
  p.pos = para;
  x.ev.push({ tipo: 'moveu', jogador: p.id, de, para, passos: -casas });
  log(x, `${p.nome} voltou ${casas} casas e foi para ${TABULEIRO[para].nome}.`);
}

function irParaCadeia(x: Exec, j: number): void {
  const p = x.s.jogadores[j];
  const de = p.pos;
  p.pos = POS_CADEIA;
  p.naCadeia = true;
  p.tentativasCadeia = 0;
  p.duplasSeguidas = 0;
  x.ev.push({ tipo: 'moveu', jogador: p.id, de, para: POS_CADEIA, passos: 0, direto: true });
  x.ev.push({ tipo: 'cadeia_entrou', jogador: p.id });
  log(x, `${p.nome} foi para a Cadeia, sem passar pelo Marco Zero.`);
}

function sairCadeia(x: Exec, j: number, como: 'dupla' | 'fianca' | 'habeas_corpus' | 'terceira_tentativa'): void {
  const p = x.s.jogadores[j];
  p.naCadeia = false;
  p.tentativasCadeia = 0;
  x.ev.push({ tipo: 'cadeia_saiu', jogador: p.id, como });
  const texto = {
    dupla: 'tirou dupla e saiu da Cadeia',
    fianca: `pagou ${rs(FIANCA)} de fiança e saiu da Cadeia`,
    habeas_corpus: 'usou o Habeas Corpus e saiu da Cadeia',
    terceira_tentativa: `pagou ${rs(FIANCA)} na terceira tentativa e saiu da Cadeia`,
  }[como];
  log(x, `${p.nome} ${texto}.`);
}

/** Resolve a casa onde o jogador parou. Devolve true se abriu uma fase pendente (compra, leilão, votação, dívida). */
function resolverCasa(x: Exec, j: number, desconto = 0): boolean {
  const s = x.s;
  const p = s.jogadores[j];
  const casa = TABULEIRO[p.pos];
  switch (casa.tipo) {
    case 'propriedade':
    case 'transporte':
    case 'servico': {
      const posse = s.posses[casa.pos];
      if (!posse.dono) {
        const preco = Math.max(0, casa.preco! - desconto);
        s.compraPendente = { pos: casa.pos, preco };
        s.fase = 'decisao_compra';
        log(x, `${casa.nome} está sem dono. Preço: ${rs(preco)}${desconto ? ` (com ${rs(desconto)} de desconto)` : ''}.`);
        return true;
      }
      if (posse.dono === p.id) return false;
      if (posse.hipotecada) {
        log(x, `${casa.nome} está hipotecada: não cobra aluguel.`);
        return false;
      }
      const valor = calcularAluguel(s, casa.pos, somaDados(s));
      if (valor <= 0) {
        log(x, `${casa.nome} não cobra aluguel agora (${ESTACOES[s.estacao].nome}).`);
        return false;
      }
      return !cobrar(x, j, posse.dono, valor, `Aluguel de ${casa.nome}`);
    }
    case 'sorte_reves':
      return tirarCarta(x, j);
    case 'previsao_tempo':
      girarRoleta(x, j);
      return false;
    case 'imposto':
      return !cobrar(x, j, null, casa.valor!, casa.nome);
    case 'receba': {
      const valor = s.estacao === 'camaru' ? 400 : casa.valor!;
      receber(x, j, valor, casa.nome);
      return false;
    }
    case 'va_para_cadeia':
      irParaCadeia(x, j);
      return false;
    default:
      return false;
  }
}

function girarRoleta(x: Exec, j: number): void {
  const s = x.s;
  const anterior = s.estacao;
  const resultado = LISTA_ESTACOES[x.ctx.rng(LISTA_ESTACOES.length)];
  x.ev.push({ tipo: 'roleta', jogador: s.jogadores[j].id, resultado, anterior });
  if (resultado === anterior) {
    log(x, `A roleta parou em ${ESTACOES[resultado].nome}: a estação continua.`);
    return;
  }
  s.estacao = resultado;
  x.ev.push({ tipo: 'estacao', estacao: resultado });
  log(x, `Mudou o tempo! Agora é ${ESTACOES[resultado].nome}. ${ESTACOES[resultado].efeito}`);
}

// ================================================================ Cartas

function tirarCarta(x: Exec, j: number): boolean {
  const s = x.s;
  const p = s.jogadores[j];
  if (s.baralho.length === 0) {
    const guardadas = new Set(Object.values(s.cartasGuardadas).flat());
    s.baralho = embaralhar(CARTAS.map((c) => c.id).filter((id) => !guardadas.has(id)), x.ctx.rng);
    log(x, 'O baralho de Sorte ou Revés acabou e foi embaralhado de novo.');
  }
  const id = s.baralho.shift()!;
  const carta = CARTAS_POR_ID[id];
  x.ev.push({ tipo: 'carta', jogador: p.id, carta });
  log(x, `${p.nome} tirou ${carta.tipo === 'sorte' ? 'Sorte' : 'Revés'}: ${carta.texto}`);
  const e = carta.efeito;
  const motivo = carta.tipo === 'sorte' ? 'Sorte' : 'Revés';
  switch (e.tipo) {
    case 'receber':
      receber(x, j, e.valor, motivo);
      return false;
    case 'pagar':
      return !cobrar(x, j, null, e.valor, motivo);
    case 'avancar': {
      const passos = (e.ate - p.pos + NUM_CASAS) % NUM_CASAS || NUM_CASAS;
      andar(x, j, passos);
      return resolverCasa(x, j, e.desconto ?? 0);
    }
    case 'voltar':
      voltar(x, j, e.casas);
      return resolverCasa(x, j);
    case 'todos_recebem':
      s.jogadores.forEach((q, i) => {
        if (!q.falido) receber(x, i, e.valor, motivo);
      });
      return false;
    case 'pagar_cada_jogador': {
      const credores = s.jogadores.filter((q, i) => i !== j && !q.falido).map((q) => ({ para: q.id, valor: e.valor }));
      return !cobrarVarios(x, j, credores, motivo);
    }
    case 'pagar_por_construcao': {
      let total = 0;
      for (const pos of POSICOES_COMPRAVEIS) {
        const posse = s.posses[pos];
        if (posse.dono !== p.id) continue;
        total += posse.construcoes === 5 ? e.condominio : posse.construcoes * e.casa;
      }
      if (total === 0) {
        log(x, `${p.nome} não tem construções: escapou do carnê, trem bão!`);
        return false;
      }
      return !cobrar(x, j, null, total, 'Carnê do IPTU');
    }
    case 'desafio': {
      const votantes = s.jogadores.filter((q, i) => i !== j && !q.falido);
      if (votantes.length === 0) {
        receber(x, j, e.ganho, 'Desafio');
        return false;
      }
      s.votacao = { alvo: p.id, ganho: e.ganho, perda: e.perda, votos: {} };
      s.fase = 'votacao';
      log(x, `Desafio! ${votantes.map((q) => q.nome).join(', ')}: ${p.nome} conseguiu? Votem!`);
      return true;
    }
    case 'habeas_corpus':
      s.cartasGuardadas[p.id].push(id);
      log(x, `${p.nome} guardou o Habeas Corpus.`);
      return false;
    case 'perder_vez':
      p.perderVezes++;
      log(x, `${p.nome} vai perder a próxima jogada.`);
      return false;
  }
}

// ================================================================ Fluxo do turno

/** Depois de resolver tudo: joga de novo (dupla) ou vai para o pós-rolagem. */
function concluir(x: Exec): void {
  const s = x.s;
  s.compraPendente = null;
  s.leilao = null;
  s.votacao = null;
  const p = s.jogadores[s.vez];
  if (p.falido) return passarVez(x);
  if (!p.naCadeia && p.duplasSeguidas > 0) {
    s.fase = 'rolar';
    log(x, `${p.nome} tirou dupla e joga de novo.`);
  } else {
    s.fase = 'pos_rolagem';
  }
}

function passarVez(x: Exec): void {
  const s = x.s;
  s.jogadores[s.vez].duplasSeguidas = 0;
  let i = s.vez;
  for (let guarda = 0; guarda < 200; guarda++) {
    i = (i + 1) % s.jogadores.length;
    const q = s.jogadores[i];
    if (q.falido) continue;
    if (q.perderVezes > 0) {
      q.perderVezes--;
      x.ev.push({ tipo: 'perdeu_vez', jogador: q.id });
      log(x, `${q.nome} perdeu a vez.`);
      continue;
    }
    break;
  }
  s.vez = i;
  s.fase = 'rolar';
  s.compraPendente = null;
  s.leilao = null;
  s.votacao = null;
  s.divida = null;
  const p = s.jogadores[i];
  p.duplasSeguidas = 0;
  x.ev.push({ tipo: 'vez', jogador: p.id });
  log(x, `Vez de ${p.nome}.`);
}

function tempoAcabou(s: EstadoJogo, agora: number): boolean {
  return s.regras.minutosLimite > 0 && agora >= s.inicio + s.regras.minutosLimite * 60_000;
}

function encerrarPartida(x: Exec, motivo: string): void {
  const s = x.s;
  const patrimonios: Record<JogadorId, number> = {};
  let vencedor: JogadorId | null = null;
  let melhor = -Infinity;
  for (const j of s.jogadores) {
    patrimonios[j.id] = j.falido ? 0 : patrimonio(s, j.id);
    if (!j.falido && patrimonios[j.id] > melhor) {
      melhor = patrimonios[j.id];
      vencedor = j.id;
    }
  }
  s.fase = 'fim';
  s.vencedor = vencedor;
  s.compraPendente = null;
  s.leilao = null;
  s.votacao = null;
  s.divida = null;
  s.prazoTurno = null;
  x.ev.push({ tipo: 'fim', vencedor, motivo, patrimonios });
  log(x, `${motivo} Fim de jogo! ${vencedor ? `${nomeJogador(s, vencedor)} venceu com patrimônio de ${rs(melhor)}.` : 'Ninguém venceu.'}`);
}

// ================================================================ Compra e leilão

function comprar(x: Exec, j: number): void {
  exigirVez(x, j, ['decisao_compra']);
  const s = x.s;
  const p = s.jogadores[j];
  const cp = s.compraPendente!;
  const casa = TABULEIRO[cp.pos];
  if (p.dinheiro < cp.preco) falha(`Dinheiro insuficiente: ${casa.nome} custa ${rs(cp.preco)} e você tem ${rs(p.dinheiro)}.`);
  p.dinheiro -= cp.preco;
  s.posses[cp.pos].dono = p.id;
  x.ev.push({ tipo: 'comprou', jogador: p.id, pos: cp.pos, preco: cp.preco });
  log(x, `${p.nome} comprou ${casa.nome} por ${rs(cp.preco)}.`);
  concluir(x);
}

function recusarCompra(x: Exec): void {
  const s = x.s;
  const pos = s.compraPendente!.pos;
  s.compraPendente = null;
  log(x, `${s.jogadores[s.vez].nome} não quis comprar ${TABULEIRO[pos].nome}.`);
  if (s.regras.leilaoObrigatorio) iniciarLeilao(x, pos);
  else concluir(x);
}

function iniciarLeilao(x: Exec, pos: number): void {
  const s = x.s;
  const casa = TABULEIRO[pos];
  const ativos = s.jogadores.filter((q) => !q.falido).map((q) => q.id);
  let fantasma: number | null = null;
  if (s.regras.lanceFantasma) fantasma = Math.round((casa.preco! * (50 + x.ctx.rng(31))) / 100);
  s.leilao = { pos, lanceAtual: fantasma ?? 0, lider: fantasma ? 'banco' : null, ativos };
  s.fase = 'leilao';
  x.ev.push({ tipo: 'leilao_inicio', pos, lanceFantasma: fantasma });
  log(x, `Leilão de ${casa.nome} (preço de tabela ${rs(casa.preco!)})!`);
  if (fantasma) {
    x.ev.push({ tipo: 'lance', jogador: 'banco', valor: fantasma });
    log(x, `O Banco do Triângulo abriu com um lance-fantasma de ${rs(fantasma)}.`);
  }
  verificarFimLeilao(x);
}

function exigirLeilao(x: Exec, j: number) {
  const s = x.s;
  if (s.fase !== 'leilao' || !s.leilao) falha('Não tem leilão acontecendo agora.');
  const id = s.jogadores[j].id;
  if (!s.leilao.ativos.includes(id)) falha('Você já saiu deste leilão.');
  return s.leilao;
}

function darLance(x: Exec, j: number, valor: number): void {
  const L = exigirLeilao(x, j);
  const p = x.s.jogadores[j];
  if (!Number.isInteger(valor) || valor <= 0) falha('O lance precisa ser um valor inteiro em reais.');
  if (L.lider === p.id) falha('Você já tem o maior lance.');
  if (valor <= L.lanceAtual) falha(`O lance precisa ser maior que ${rs(L.lanceAtual)}.`);
  if (valor > p.dinheiro) falha(`Você só tem ${rs(p.dinheiro)}.`);
  L.lanceAtual = valor;
  L.lider = p.id;
  x.ev.push({ tipo: 'lance', jogador: p.id, valor });
  log(x, `${p.nome} deu um lance de ${rs(valor)}.`);
  verificarFimLeilao(x);
}

function desistirLeilao(x: Exec, j: number): void {
  const L = exigirLeilao(x, j);
  const p = x.s.jogadores[j];
  if (L.lider === p.id) falha('Você está com o maior lance, não dá para desistir agora.');
  L.ativos = L.ativos.filter((id) => id !== p.id);
  log(x, `${p.nome} saiu do leilão.`);
  verificarFimLeilao(x);
}

function verificarFimLeilao(x: Exec): void {
  const L = x.s.leilao!;
  if (L.ativos.length === 0 || (L.ativos.length === 1 && L.lider === L.ativos[0])) finalizarLeilao(x);
}

function finalizarLeilao(x: Exec): void {
  const s = x.s;
  const L = s.leilao!;
  const casa = TABULEIRO[L.pos];
  if (L.lider && L.lider !== 'banco') {
    const j = idxJogador(s, L.lider);
    const p = s.jogadores[j];
    p.dinheiro -= L.lanceAtual;
    s.posses[L.pos].dono = p.id;
    x.ev.push({ tipo: 'leilao_fim', pos: L.pos, vencedor: p.id, valor: L.lanceAtual });
    log(x, `${p.nome} arrematou ${casa.nome} por ${rs(L.lanceAtual)}.`);
  } else {
    x.ev.push({ tipo: 'leilao_fim', pos: L.pos, vencedor: null, valor: L.lanceAtual });
    log(x, L.lider === 'banco'
      ? `Ninguém cobriu o lance do banco: ${casa.nome} continua sem dono.`
      : `Ninguém deu lance: ${casa.nome} continua sem dono.`);
  }
  s.leilao = null;
  concluir(x);
}

// ================================================================ Votação (carta de desafio)

function votar(x: Exec, j: number, aprovar: boolean): void {
  const s = x.s;
  const V = s.votacao;
  if (s.fase !== 'votacao' || !V) falha('Não tem votação acontecendo agora.');
  const p = s.jogadores[j];
  if (V.alvo === p.id) falha('Quem está sendo julgado não vota, sô.');
  if (p.id in V.votos) falha('Você já votou.');
  V.votos[p.id] = !!aprovar;
  log(x, `${p.nome} ${aprovar ? 'aprovou' : 'reprovou'} o desafio.`);
  const faltam = s.jogadores.filter((q) => !q.falido && q.id !== V.alvo && !(q.id in V.votos));
  if (faltam.length === 0) resolverVotacao(x);
}

function resolverVotacao(x: Exec): void {
  const s = x.s;
  const V = s.votacao!;
  const votos = Object.values(V.votos);
  const favor = votos.filter((v) => v).length;
  const contra = votos.length - favor;
  const j = idxJogador(s, V.alvo);
  s.votacao = null;
  if (favor >= contra) {
    log(x, `Desafio aprovado (${favor} a ${contra})! Nó, que fôlego!`);
    receber(x, j, V.ganho, 'Desafio');
    concluir(x);
  } else {
    log(x, `Desafio reprovado (${contra} a ${favor}).`);
    if (cobrar(x, j, null, V.perda, 'Desafio')) concluir(x);
  }
}

// ================================================================ Cadeia

function pagarFianca(x: Exec, j: number): void {
  exigirVez(x, j, ['rolar']);
  const p = x.s.jogadores[j];
  if (!p.naCadeia) falha('Você não está na Cadeia.');
  if (p.dinheiro < FIANCA) falha(`A fiança custa ${rs(FIANCA)} e você só tem ${rs(p.dinheiro)}.`);
  p.dinheiro -= FIANCA;
  x.ev.push({ tipo: 'pagou', de: p.id, para: null, valor: FIANCA, motivo: 'Fiança da Cadeia' });
  sairCadeia(x, j, 'fianca');
}

function usarHabeasCorpus(x: Exec, j: number): void {
  exigirVez(x, j, ['rolar']);
  const s = x.s;
  const p = s.jogadores[j];
  if (!p.naCadeia) falha('Você não está na Cadeia.');
  const cartas = s.cartasGuardadas[p.id] ?? [];
  const k = cartas.indexOf(ID_HABEAS_CORPUS);
  if (k < 0) falha('Você não tem a carta de Habeas Corpus.');
  cartas.splice(k, 1);
  s.baralho.push(ID_HABEAS_CORPUS);
  sairCadeia(x, j, 'habeas_corpus');
}

// ================================================================ Construção, hipoteca, Incorporadora

function fazerConstrucao(x: Exec, j: number, pos: number): void {
  const s = x.s;
  const erro = erroConstruir(s, j, pos);
  if (erro) falha(erro);
  const casa = TABULEIRO[pos];
  const posse = s.posses[pos];
  const p = s.jogadores[j];
  p.dinheiro -= casa.construcao!;
  posse.construcoes = proximaConstrucao(posse.construcoes, s.regras.condominioCom3Casas);
  x.ev.push({ tipo: 'construiu', jogador: p.id, pos, construcoes: posse.construcoes });
  log(x, `${p.nome} construiu ${posse.construcoes === 5 ? 'um condomínio' : 'uma casa'} em ${casa.nome} (${rs(casa.construcao!)}).`);
}

function fazerVenda(x: Exec, j: number, pos: number): void {
  const s = x.s;
  const erro = erroVenderConstrucao(s, j, pos);
  if (erro) falha(erro);
  const casa = TABULEIRO[pos];
  const posse = s.posses[pos];
  const p = s.jogadores[j];
  const valor = Math.floor(casa.construcao! / 2);
  const eraCondominio = posse.construcoes === 5;
  posse.construcoes = construcaoAposVenda(posse.construcoes, s.regras.condominioCom3Casas);
  p.dinheiro += valor;
  x.ev.push({ tipo: 'vendeu_construcao', jogador: p.id, pos, construcoes: posse.construcoes });
  log(x, `${p.nome} vendeu ${eraCondominio ? 'o condomínio' : 'uma casa'} de ${casa.nome} por ${rs(valor)}.`);
}

function fazerHipoteca(x: Exec, j: number, pos: number): void {
  const s = x.s;
  const erro = erroHipotecar(s, j, pos);
  if (erro) falha(erro);
  const casa = TABULEIRO[pos];
  const p = s.jogadores[j];
  s.posses[pos].hipotecada = true;
  p.dinheiro += casa.hipoteca!;
  x.ev.push({ tipo: 'hipotecou', jogador: p.id, pos });
  log(x, `${p.nome} hipotecou ${casa.nome} e recebeu ${rs(casa.hipoteca!)} do Banco do Triângulo.`);
}

function fazerDeshipoteca(x: Exec, j: number, pos: number): void {
  const s = x.s;
  const erro = erroDeshipotecar(s, j, pos);
  if (erro) falha(erro);
  const custo = custoDeshipoteca(pos);
  const p = s.jogadores[j];
  s.posses[pos].hipotecada = false;
  p.dinheiro -= custo;
  x.ev.push({ tipo: 'deshipotecou', jogador: p.id, pos });
  log(x, `${p.nome} tirou a hipoteca de ${TABULEIRO[pos].nome} pagando ${rs(custo)}.`);
}

function incorporar(x: Exec, j: number, pos: number): void {
  const s = x.s;
  const erro = erroIncorporar(s, j, pos);
  if (erro) falha(erro);
  const p = s.jogadores[j];
  const posse = s.posses[pos];
  const de = posse.dono!;
  const valor = custoIncorporacao(s, pos);
  p.dinheiro -= valor;
  s.jogadores[idxJogador(s, de)].dinheiro += valor;
  posse.dono = p.id;
  p.incorporadoraUsada = true;
  x.ev.push({ tipo: 'incorporou', jogador: p.id, pos, de, valor });
  log(x, `Incorporadora! ${p.nome} comprou ${TABULEIRO[pos].nome} de ${nomeJogador(s, de)} à força por ${rs(valor)}.`);
}

// ================================================================ Dívida e falência

function quitarDivida(x: Exec): void {
  const s = x.s;
  const d = s.divida!;
  const j = idxJogador(s, d.devedor);
  for (const c of d.credores) transferir(x, j, c.para, c.valor, d.motivo);
  s.divida = null;
  const p = s.jogadores[j];
  // A dívida veio da fiança da terceira tentativa: sai da Cadeia e anda o que tirou nos dados.
  if (j === s.vez && p.naCadeia && p.tentativasCadeia >= 3) {
    sairCadeia(x, j, 'terceira_tentativa');
    andarEResolver(x, j, somaDados(s));
    return;
  }
  concluir(x);
}

function falir(x: Exec, j: number): void {
  const s = x.s;
  const d = s.divida!;
  const p = s.jogadores[j];
  const unico = d.credores.length === 1 && d.credores[0].para ? d.credores[0].para : null;
  const minhas = POSICOES_COMPRAVEIS.filter((pos) => s.posses[pos].dono === p.id);
  const cartas = s.cartasGuardadas[p.id] ?? [];
  if (unico) {
    const c = s.jogadores[idxJogador(s, unico)];
    c.dinheiro += p.dinheiro;
    for (const pos of minhas) s.posses[pos].dono = c.id;
    (s.cartasGuardadas[c.id] ??= []).push(...cartas);
    log(x, `${p.nome} faliu! ${c.nome} fica com ${rs(p.dinheiro)}, as propriedades (com hipotecas e construções) e as cartas guardadas.`);
  } else {
    let resto = p.dinheiro;
    for (const cr of d.credores) {
      if (!cr.para || resto <= 0) continue;
      const parte = Math.min(resto, cr.valor);
      s.jogadores[idxJogador(s, cr.para)].dinheiro += parte;
      resto -= parte;
    }
    for (const pos of minhas) s.posses[pos] = { dono: null, construcoes: 0, hipotecada: false };
    s.baralho.push(...cartas);
    log(x, `${p.nome} faliu! As propriedades voltam para o Banco do Triângulo, sem dono.`);
  }
  p.dinheiro = 0;
  p.falido = true;
  p.naCadeia = false;
  p.perderVezes = 0;
  s.cartasGuardadas[p.id] = [];
  s.propostas = s.propostas.filter((t) => t.de !== p.id && t.para !== p.id);
  s.divida = null;
  x.ev.push({ tipo: 'falencia', jogador: p.id, credor: unico });

  const vivos = s.jogadores.filter((q) => !q.falido);
  if (vivos.length <= 1) return encerrarPartida(x, `${p.nome} faliu e só sobrou ${vivos[0]?.nome ?? 'ninguém'}.`);
  if (s.regras.fimNaPrimeiraFalencia) return encerrarPartida(x, `${p.nome} faliu.`);
  if (j === s.vez) passarVez(x);
  else concluir(x);
}

/** Vende construções e hipoteca o necessário para chegar a `alvo` em dinheiro (usado no tempo esgotado e pelos bots). */
function liquidarAte(x: Exec, j: number, alvo: number): void {
  const s = x.s;
  const p = s.jogadores[j];
  for (let guarda = 0; guarda < 200 && p.dinheiro < alvo; guarda++) {
    const minhas = POSICOES_COMPRAVEIS.filter((pos) => s.posses[pos].dono === p.id);
    const venda = minhas
      .filter((pos) => !erroVenderConstrucao(s, j, pos))
      .sort((a, b) => s.posses[b].construcoes - s.posses[a].construcoes)[0];
    if (venda !== undefined) {
      fazerVenda(x, j, venda);
      continue;
    }
    const hip = minhas.filter((pos) => !erroHipotecar(s, j, pos)).sort((a, b) => TABULEIRO[a].hipoteca! - TABULEIRO[b].hipoteca!)[0];
    if (hip !== undefined) {
      fazerHipoteca(x, j, hip);
      continue;
    }
    break;
  }
}

// ================================================================ Negociação

function contarHC(s: EstadoJogo, id: JogadorId): number {
  return (s.cartasGuardadas[id] ?? []).filter((c) => c === ID_HABEAS_CORPUS).length;
}

function erroOferta(s: EstadoJogo, j: number, o: OfertaTroca, quem: string): string | null {
  const p = s.jogadores[j];
  if (!o || typeof o !== 'object') return 'Oferta inválida.';
  const dinheiro = o.dinheiro ?? 0;
  const hc = o.habeasCorpus ?? 0;
  const posses = o.posses ?? [];
  if (!Number.isInteger(dinheiro) || dinheiro < 0) return 'Valor em dinheiro inválido.';
  if (!Number.isInteger(hc) || hc < 0) return 'Quantidade de Habeas Corpus inválida.';
  if (!Array.isArray(posses) || new Set(posses).size !== posses.length) return 'Lista de casas inválida.';
  if (dinheiro > p.dinheiro) return `${quem} não tem ${rs(dinheiro)} (${p.nome} tem ${rs(p.dinheiro)}).`;
  if (hc > contarHC(s, p.id)) return `${p.nome} não tem ${hc} carta(s) de Habeas Corpus.`;
  for (const pos of posses) {
    const casa = TABULEIRO[pos];
    const posse = s.posses[pos];
    if (!posse) return 'Essa casa não pode ser negociada.';
    if (posse.dono !== p.id) return `${casa.nome} não é de ${p.nome}.`;
    if (casa.tipo === 'propriedade' && casasDoGrupo(casa.grupo!).some((q) => s.posses[q].construcoes > 0)) {
      return `Não dá para negociar ${casa.nome}: o grupo tem construções. Venda antes.`;
    }
  }
  return null;
}

function ofertaVazia(o: OfertaTroca): boolean {
  return !(o.dinheiro > 0) && !(o.habeasCorpus > 0) && !(o.posses?.length > 0);
}

function normalizar(o: OfertaTroca): OfertaTroca {
  return { dinheiro: o?.dinheiro ?? 0, posses: [...(o?.posses ?? [])], habeasCorpus: o?.habeasCorpus ?? 0 };
}

function exigirFaseTroca(x: Exec): void {
  if (x.s.fase === 'leilao' || x.s.fase === 'votacao') falha(`Espere: ${DESCRICAO_FASE[x.s.fase]}. Depois vocês negociam.`);
}

function proporTroca(x: Exec, j: number, para: JogadorId, oferece: OfertaTroca, pede: OfertaTroca): void {
  const s = x.s;
  exigirFaseTroca(x);
  const p = s.jogadores[j];
  const k = idxJogador(s, para);
  if (k < 0 || k === j) falha('Escolha outro jogador para negociar.');
  if (s.jogadores[k].falido) falha(`${s.jogadores[k].nome} já faliu.`);
  const of = normalizar(oferece);
  const pe = normalizar(pede);
  if (ofertaVazia(of) && ofertaVazia(pe)) falha('A proposta está vazia.');
  const e1 = erroOferta(s, j, of, 'Você');
  if (e1) falha(e1);
  const e2 = erroOferta(s, k, pe, s.jogadores[k].nome);
  if (e2) falha(e2);
  if (s.propostas.filter((t) => t.de === p.id).length >= 10) falha('Você já tem propostas demais em aberto. Cancele alguma antes.');
  let id = '';
  do {
    id = 't' + x.ctx.rng(36 ** 6).toString(36).padStart(6, '0');
  } while (s.propostas.some((t) => t.id === id));
  const proposta = { id, de: p.id, para, oferece: of, pede: pe };
  s.propostas.push(proposta);
  x.ev.push({ tipo: 'troca_proposta', proposta });
  log(x, `${p.nome} fez uma proposta de troca para ${s.jogadores[k].nome}.`);
}

function acharProposta(x: Exec, id: string) {
  const t = x.s.propostas.find((q) => q.id === id);
  if (!t) falha('Proposta não encontrada (talvez já tenha sido cancelada ou respondida).');
  return t;
}

function aceitarTroca(x: Exec, j: number, id: string): void {
  const s = x.s;
  exigirFaseTroca(x);
  const t = acharProposta(x, id);
  const p = s.jogadores[j];
  if (t.para !== p.id) falha('Só quem recebeu a proposta pode aceitar.');
  const a = idxJogador(s, t.de);
  if (s.jogadores[a].falido) falha(`${s.jogadores[a].nome} já faliu.`);
  const e1 = erroOferta(s, a, t.oferece, s.jogadores[a].nome);
  if (e1) falha(`A proposta não vale mais: ${e1}`);
  const e2 = erroOferta(s, j, t.pede, 'Você');
  if (e2) falha(`A proposta não vale mais: ${e2}`);
  const de = s.jogadores[a];
  // Dinheiro
  de.dinheiro += t.pede.dinheiro - t.oferece.dinheiro;
  p.dinheiro += t.oferece.dinheiro - t.pede.dinheiro;
  // Casas (vão com a hipoteca)
  for (const pos of t.oferece.posses) s.posses[pos].dono = p.id;
  for (const pos of t.pede.posses) s.posses[pos].dono = de.id;
  // Habeas Corpus
  moverHC(s, de.id, p.id, t.oferece.habeasCorpus);
  moverHC(s, p.id, de.id, t.pede.habeasCorpus);
  s.propostas = s.propostas.filter((q) => q.id !== id);
  x.ev.push({ tipo: 'troca_aceita', id });
  log(x, `${p.nome} aceitou a troca com ${de.nome}: ${descreverOferta(t.oferece)} por ${descreverOferta(t.pede)}.`);
}

function moverHC(s: EstadoJogo, de: JogadorId, para: JogadorId, n: number): void {
  for (let i = 0; i < n; i++) {
    const lista = s.cartasGuardadas[de];
    lista.splice(lista.indexOf(ID_HABEAS_CORPUS), 1);
    (s.cartasGuardadas[para] ??= []).push(ID_HABEAS_CORPUS);
  }
}

function descreverOferta(o: OfertaTroca): string {
  const partes: string[] = [];
  if (o.dinheiro > 0) partes.push(rs(o.dinheiro));
  for (const pos of o.posses) partes.push(TABULEIRO[pos].nome);
  if (o.habeasCorpus > 0) partes.push(o.habeasCorpus === 1 ? 'um Habeas Corpus' : `${o.habeasCorpus} Habeas Corpus`);
  return partes.length ? partes.join(', ') : 'nada';
}

function recusarTroca(x: Exec, j: number, id: string): void {
  const t = acharProposta(x, id);
  const p = x.s.jogadores[j];
  if (t.para !== p.id) falha('Só quem recebeu a proposta pode recusar.');
  x.s.propostas = x.s.propostas.filter((q) => q.id !== id);
  x.ev.push({ tipo: 'troca_recusada', id });
  log(x, `${p.nome} recusou a proposta de ${nomeJogador(x.s, t.de)}.`);
}

function cancelarTroca(x: Exec, j: number, id: string): void {
  const t = acharProposta(x, id);
  const p = x.s.jogadores[j];
  if (t.de !== p.id) falha('Só quem fez a proposta pode cancelar.');
  x.s.propostas = x.s.propostas.filter((q) => q.id !== id);
  x.ev.push({ tipo: 'troca_recusada', id });
  log(x, `${p.nome} cancelou a proposta para ${nomeJogador(x.s, t.para)}.`);
}

// ================================================================ Tempo esgotado

function tempoEsgotado(x: Exec): void {
  const s = x.s;
  const p = s.jogadores[s.vez];
  switch (s.fase) {
    case 'rolar':
      log(x, `Tempo esgotado: rolando os dados de ${p.nome} automaticamente.`);
      return rolarDados(x, s.vez);
    case 'decisao_compra':
      log(x, `Tempo esgotado: ${p.nome} não decidiu a compra.`);
      return recusarCompra(x);
    case 'leilao': {
      const L = s.leilao!;
      log(x, 'Tempo esgotado no leilão: quem não cobriu o lance saiu.');
      L.ativos = L.ativos.filter((id) => id === L.lider);
      return finalizarLeilao(x);
    }
    case 'votacao': {
      const V = s.votacao!;
      for (const q of s.jogadores) {
        if (!q.falido && q.id !== V.alvo && !(q.id in V.votos)) V.votos[q.id] = true;
      }
      log(x, 'Tempo esgotado na votação: quem não votou conta como aprovação.');
      return resolverVotacao(x);
    }
    case 'pos_rolagem':
      log(x, `Tempo esgotado: a vez de ${p.nome} acabou.`);
      if (tempoAcabou(s, x.ctx.agora)) return encerrarPartida(x, 'Acabou o tempo da partida.');
      return passarVez(x);
    case 'divida': {
      const d = s.divida!;
      const j = idxJogador(s, d.devedor);
      const total = totalDivida(x);
      log(x, `Tempo esgotado: o Banco do Triângulo vai resolver a dívida de ${s.jogadores[j].nome}.`);
      liquidarAte(x, j, total);
      if (s.jogadores[j].dinheiro >= total) return quitarDivida(x);
      return falir(x, j);
    }
    default:
      falha('Nada a fazer.');
  }
}
