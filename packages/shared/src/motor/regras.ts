// Regras de leitura: aluguel, estações, patrimônio e validações de construção, hipoteca e Incorporadora.
// Nada aqui altera o estado; funciona com o estado completo e com o público.
import type { Estacao, Grupo, JogadorId } from '../tipos';
import { formatarReais as rs, GRUPOS } from '../meta';
import {
  casasDoGrupo, casasDoTipo, ehCompravel, nivel, POS, TABULEIRO, type EstadoLeitura,
} from './tabuleiro';

/** Multiplicador de aluguel da estação para a casa (1 = sem efeito). */
export function multiplicadorEstacao(estacao: Estacao, pos: number): number {
  const casa = TABULEIRO[pos];
  switch (estacao) {
    case 'normal':
      return 1;
    case 'seco':
      if (pos === POS.dmae) return 2;
      if (casa?.grupo === 'marrom') return 0.5;
      return 1;
    case 'chuvas':
      if (pos === POS.rondon || pos === POS.cemig) return 0;
      return 1;
    case 'camaru':
      if (pos === POS.rodoviaria || pos === POS.aeroporto) return 2;
      if (casa?.grupo === 'marrom') return 2;
      return 1;
    case 'aulas':
      if (casa?.grupo === 'amarelo') return 2;
      if (pos === POS.transporteColetivo) return 2;
      return 1;
  }
}

export type TomSelo = 'aumenta' | 'reduz' | 'zera' | 'bonus';

const SELOS: Record<TomSelo, string> = { aumenta: 'x2', reduz: '½', zera: 'R$ 0', bonus: 'R$ 400' };

/** Efeito da estação na casa: aumenta (x2), reduz (metade), zera (sem aluguel) ou bônus (Camaru), ou null. */
export function tomSeloEstacao(estado: EstadoLeitura, pos: number): TomSelo | null {
  if (estado.estacao === 'camaru' && pos === POS.camaru) return 'bonus';
  const m = multiplicadorEstacao(estado.estacao, pos);
  if (m === 2) return 'aumenta';
  if (m === 0.5) return 'reduz';
  if (m === 0) return 'zera';
  return null;
}

/** Selo da estação para a casa (ex.: "x2", "½", "R$ 0", "R$ 400"), ou null. */
export function seloEstacao(estado: EstadoLeitura, pos: number): string | null {
  const tom = tomSeloEstacao(estado, pos);
  return tom ? SELOS[tom] : null;
}

/** Quantos níveis de construção cada lote do grupo, que seja de `dono`, tem (para a construção e a venda por igual). */
function niveisDoDono(estado: EstadoLeitura, grupo: Grupo, dono: JogadorId): number[] {
  return casasDoGrupo(grupo).filter((p) => estado.posses[p].dono === dono).map((p) => nivel(estado.posses[p].construcoes, estado.regras));
}

/** Níveis de construção que a licença atual ainda permite no grupo (0 se não há licença). */
export function niveisLiberados(estado: EstadoLeitura, grupo: Grupo): number {
  const lib = estado.construcaoLiberada;
  return lib && lib.grupo === grupo ? lib.restantes : 0;
}

export function grupoCompleto(s: EstadoLeitura, grupo: Grupo, dono: JogadorId): boolean {
  return casasDoGrupo(grupo).every((p) => s.posses[p]?.dono === dono);
}

/** Aluguel que quem cair em `pos` pagaria agora (considera estação, grupo completo, hipoteca). */
export function calcularAluguel(estado: EstadoLeitura, pos: number, somaDados: number): number {
  const casa = TABULEIRO[pos];
  const posse = estado.posses[pos];
  if (!ehCompravel(casa) || !posse || !posse.dono || posse.hipotecada) return 0;
  const dono = posse.dono;
  let base = 0;
  let mult = multiplicadorEstacao(estado.estacao, pos);
  if (casa.tipo === 'propriedade') {
    base = casa.alugueis![posse.construcoes];
    if (posse.construcoes === 0 && estado.regras.aluguelDobroGrupoCompleto && grupoCompleto(estado, casa.grupo!, dono)) {
      mult *= 2;
    }
  } else if (casa.tipo === 'transporte') {
    const n = casasDoTipo('transporte').filter((p) => estado.posses[p]?.dono === dono).length;
    base = 50 * 2 ** (n - 1);
  } else {
    const n = casasDoTipo('servico').filter((p) => estado.posses[p]?.dono === dono).length;
    base = somaDados * [4, 10, 20, 40][n - 1];
  }
  return Math.round(base * mult);
}

/** Valor investido em construções numa casa. */
export function valorConstrucoes(estado: EstadoLeitura, pos: number): number {
  const casa = TABULEIRO[pos];
  const posse = estado.posses[pos];
  if (!posse || casa.tipo !== 'propriedade') return 0;
  return nivel(posse.construcoes, estado.regras) * casa.construcao!;
}

/** Dinheiro + valor das posses (hipotecadas valem preço menos hipoteca) + custo das construções. */
export function patrimonio(estado: EstadoLeitura, jogador: JogadorId): number {
  const j = estado.jogadores.find((p) => p.id === jogador);
  if (!j) return 0;
  let total = j.dinheiro;
  for (const [k, posse] of Object.entries(estado.posses)) {
    if (posse.dono !== jogador) continue;
    const pos = Number(k);
    const casa = TABULEIRO[pos];
    total += posse.hipotecada ? casa.preco! - casa.hipoteca! : casa.preco!;
    total += valorConstrucoes(estado, pos);
  }
  return total;
}

export function custoDeshipoteca(pos: number): number {
  return Math.round(TABULEIRO[pos].hipoteca! * 1.1);
}

/**
 * Incorporadora: 2 vezes o preço. O lote nunca tem construção aqui, porque o grupo está dividido entre
 * dois donos (só se constrói com o grupo completo, e lote de grupo com construção não entra em troca).
 */
export function custoIncorporacao(pos: number): number {
  return 2 * TABULEIRO[pos].preco!;
}


/** Próximo valor de `construcoes` ao construir. */
export function proximaConstrucao(atual: number, condominioCom3Casas: boolean): number {
  if (atual === 4 || (atual === 3 && condominioCom3Casas)) return 5;
  return atual + 1;
}

/** Valor de `construcoes` depois de vender uma. */
export function construcaoAposVenda(atual: number, condominioCom3Casas: boolean): number {
  if (atual === 5) return condominioCom3Casas ? 3 : 4;
  return atual - 1;
}

function dadosCasa(estado: EstadoLeitura, j: number, pos: number) {
  const casa = TABULEIRO[pos];
  const posse = estado.posses[pos];
  const jog = estado.jogadores[j];
  return { casa, posse, jog };
}

// As funções "erro..." devolvem a mensagem de erro em português ou null se a ação é válida.
// Não checam vez nem fase (isso fica com quem chama).

export function erroConstruir(estado: EstadoLeitura, j: number, pos: number): string | null {
  const { casa, posse, jog } = dadosCasa(estado, j, pos);
  if (!casa || casa.tipo !== 'propriedade') return 'Só dá para construir em bairros e avenidas.';
  if (posse.dono !== jog.id) return `${casa.nome} não é sua.`;
  const grupo = casa.grupo!;
  if (niveisLiberados(estado, grupo) <= 0) return `Só dá para construir quando você cai numa casa sua do grupo ${GRUPOS[grupo].nome}.`;
  if (casasDoGrupo(grupo).some((p) => estado.posses[p].dono === jog.id && estado.posses[p].hipotecada)) return 'Tem casa hipotecada nesse grupo. Pague a hipoteca antes de construir.';
  if (posse.construcoes === 5) return `${casa.nome} já tem condomínio, não cabe mais nada, sô.`;
  if (estado.estacao === 'chuvas' && pos === POS.rondon) return 'A Rondon Pacheco está alagada: não aceita construção durante as chuvas.';
  if (estado.regras.construcaoPorIgual) {
    const meu = nivel(posse.construcoes, estado.regras);
    if (meu > Math.min(...niveisDoDono(estado, grupo, jog.id))) return 'Construção por igual: construa primeiro nas outras casas suas do grupo.';
  }
  if (jog.dinheiro < casa.construcao!) return `Dinheiro insuficiente: cada construção em ${casa.nome} custa ${rs(casa.construcao!)}.`;
  return null;
}

export function erroVenderConstrucao(estado: EstadoLeitura, j: number, pos: number): string | null {
  const { casa, posse, jog } = dadosCasa(estado, j, pos);
  if (!casa || casa.tipo !== 'propriedade') return 'Só bairros e avenidas têm construções.';
  if (posse.dono !== jog.id) return `${casa.nome} não é sua.`;
  if (posse.construcoes === 0) return `${casa.nome} não tem construção para vender.`;
  if (estado.regras.construcaoPorIgual) {
    const meu = nivel(posse.construcoes, estado.regras);
    if (meu < Math.max(...niveisDoDono(estado, casa.grupo!, jog.id))) return 'Venda por igual: venda primeiro nas suas casas do grupo que têm mais construções.';
  }
  return null;
}

export function erroHipotecar(estado: EstadoLeitura, j: number, pos: number): string | null {
  const { casa, posse, jog } = dadosCasa(estado, j, pos);
  if (!ehCompravel(casa) || !posse) return 'Essa casa não pode ser hipotecada.';
  if (posse.dono !== jog.id) return `${casa.nome} não é sua.`;
  if (posse.hipotecada) return `${casa.nome} já está hipotecada.`;
  if (casa.tipo === 'propriedade' && casasDoGrupo(casa.grupo!).some((p) => estado.posses[p].dono === jog.id && estado.posses[p].construcoes > 0)) {
    return 'Venda as construções suas desse grupo antes de hipotecar.';
  }
  return null;
}

export function erroDeshipotecar(estado: EstadoLeitura, j: number, pos: number): string | null {
  const { casa, posse, jog } = dadosCasa(estado, j, pos);
  if (!ehCompravel(casa) || !posse) return 'Essa casa não pode ser hipotecada.';
  if (posse.dono !== jog.id) return `${casa.nome} não é sua.`;
  if (!posse.hipotecada) return `${casa.nome} não está hipotecada.`;
  const custo = custoDeshipoteca(pos);
  if (jog.dinheiro < custo) return `Dinheiro insuficiente: tirar a hipoteca de ${casa.nome} custa ${rs(custo)}.`;
  return null;
}

export function erroIncorporar(estado: EstadoLeitura, j: number, pos: number): string | null {
  const { casa, posse, jog } = dadosCasa(estado, j, pos);
  if (!estado.regras.incorporadora) return 'A regra da Incorporadora está desligada nesta partida.';
  if (jog.incorporadoraUsada) return 'Você já usou a Incorporadora nesta partida.';
  if (!casa || casa.tipo !== 'propriedade') return 'A Incorporadora só compra bairros e avenidas.';
  const grupo = casasDoGrupo(casa.grupo!);
  if (grupo.length !== 3) return 'A Incorporadora só vale para grupos de 3 lotes.';
  if (!posse.dono || posse.dono === jog.id) return 'A Incorporadora só compra lote que é de um adversário.';
  if (posse.construcoes > 0) return 'A Incorporadora não compra lote com construção.';
  if (!grupo.filter((p) => p !== pos).every((p) => estado.posses[p].dono === jog.id)) {
    return 'Para usar a Incorporadora, você precisa ter os outros 2 lotes do grupo.';
  }
  const custo = custoIncorporacao(pos);
  if (jog.dinheiro < custo) return `Dinheiro insuficiente: a Incorporadora custa ${rs(custo)} por ${casa.nome}.`;
  return null;
}

/** Soma dos últimos dados (companhias de serviço). Sem dados rolados ainda, usa a média 7. */
export function somaDados(estado: EstadoLeitura): number {
  return estado.ultimosDados ? estado.ultimosDados[0] + estado.ultimosDados[1] : 7;
}
