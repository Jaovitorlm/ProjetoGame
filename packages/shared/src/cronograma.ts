// Linha do tempo "oficial" de um lote de eventos: em que segundo, contado da jogada, cada acontecimento aparece na mesa.
// É a mesma em todos os aparelhos: o som toca por ela (mesmo se alguém pular ou acelerar a animação), o servidor
// espera por ela antes da próxima jogada do bot e a música da estação nova entra nela. As durações são as da mesa 3D
// em velocidade normal, e a mesa usa estas mesmas constantes.
import { TABULEIRO } from './motor/tabuleiro';
import type { Evento } from './tipos';

export const TEMPOS_DA_MESA = {
  dados: 1.2,
  /** Um pulo de casa em casa, e o pulo longo de um movimento direto (carta, Cadeia). */
  pulo: 0.24,
  puloLongo: 0.75,
  /** O peão achata ao pousar na última casa. */
  pouso: 0.16,
  /** A carta sai do monte e voa até a frente da tela. */
  vooDaCarta: 1.1,
  moedas: { voo: 0.8, valor: 1.1, jorro: 0.5, saidaDoPagador: 0.18, minimo: 4, maximo: 18 },
  dono: 0.6,
  construir: 0.65,
  demolir: 0.25,
  destaque: { carta: 1, cadeia: 1, falencia: 1.4 },
  roleta: { entrando: 0.45, girando: 3.2, parada: 2.1, saindo: 0.3 },
  onda: 1.8,
} as const;

const NUM_CASAS = TABULEIRO.length;

/**
 * Segundos entre a hora da jogada no servidor e o zero da linha do tempo. A jogada leva um pouco para chegar a cada
 * aparelho (rede, celular ocupado): com essa folga todos já a receberam quando o primeiro som e a primeira animação
 * começam, e começam juntos.
 */
export const FOLGA_DA_JOGADA = 0.25;

/** Quantas moedas voam para um valor (mais dinheiro, mais moedas). */
export function moedasDoValor(valor: number): number {
  const { minimo, maximo } = TEMPOS_DA_MESA.moedas;
  return Math.min(maximo, Math.max(minimo, Math.round(valor / 25)));
}

/** Quanto dura o jorro de moedas, com o valor aparecendo em quem paga e em quem recebe. */
export function duracaoDasMoedas(valor: number, pagador: boolean, recebedor: boolean): number {
  const m = TEMPOS_DA_MESA.moedas;
  const quantas = moedasDoValor(valor);
  const intervalo = Math.min(0.06, m.jorro / quantas);
  const inicio = pagador ? m.saidaDoPagador : 0;
  const ultimaMoeda = inicio + (quantas - 1) * intervalo;
  let fim = ultimaMoeda + m.voo;
  if (pagador) fim = Math.max(fim, m.valor);
  if (recebedor) fim = Math.max(fim, ultimaMoeda + m.voo * 0.8 + m.valor);
  return fim;
}

const R = TEMPOS_DA_MESA.roleta;
/** Do começo do evento da roleta até o ponteiro começar a girar (a carta sai do monte e o cartaz sobe). */
export const SEGUNDOS_ATE_GIRAR = TEMPOS_DA_MESA.vooDaCarta + R.entrando;
/** Do começo do evento da roleta até o cartaz sair da tela, quando a estação nova entra. */
export const SEGUNDOS_ATE_A_ESTACAO = SEGUNDOS_ATE_GIRAR + R.girando + R.parada + R.saindo;

export interface Momento {
  /** Segundos desde a jogada em que o evento começa na mesa. */
  inicio: number;
  /** Quanto ele segura a fila antes do próximo. */
  duracao: number;
  /** Eventos `moveu`: quando o peão pousa em cada casa do caminho. */
  pousos?: number[];
}

/** Casas em que o peão pousa, uma por pulo. Movimento direto (Cadeia) é um pulo só. */
export function caminhoDoMovimento(de: number, para: number, passos: number, direto: boolean): number[] {
  if (direto || passos === 0 || de === para) return de === para ? [] : [para];
  const sentido = passos > 0 ? 1 : -1;
  return Array.from({ length: Math.abs(passos) }, (_, i) => (((de + sentido * (i + 1)) % NUM_CASAS) + NUM_CASAS) % NUM_CASAS);
}

function duracaoDoEvento(ev: Evento, mudouAEstacao: boolean): number {
  const t = TEMPOS_DA_MESA;
  switch (ev.tipo) {
    case 'dados': return t.dados;
    case 'passou_inicio':
    case 'recebeu': return duracaoDasMoedas(ev.valor, false, true);
    case 'pagou': return duracaoDasMoedas(ev.valor, true, ev.para !== null);
    case 'comprou': return t.dono + duracaoDasMoedas(ev.preco, true, false);
    case 'incorporou': return t.dono;
    case 'construiu': return t.construir;
    case 'vendeu_construcao': return t.demolir;
    case 'carta': return t.vooDaCarta + t.destaque.carta;
    case 'cadeia_entrou': return t.destaque.cadeia;
    case 'falencia': return t.destaque.falencia;
    case 'roleta': return SEGUNDOS_ATE_A_ESTACAO + (mudouAEstacao ? t.onda : 0);
    default: return 0;
  }
}

/**
 * Momento de cada evento do lote, na mesma ordem. Segue a fila da mesa: um evento começa quando o anterior termina,
 * menos os honorários de quem passa pelo Marco Zero no meio do caminho, que entram quando o peão pisa lá (sem parar).
 */
export function cronogramaDoLote(eventos: Evento[]): Momento[] {
  const t = TEMPOS_DA_MESA;
  const momentos: Momento[] = [];
  let agora = 0;
  for (let i = 0; i < eventos.length; i++) {
    const ev = eventos[i]!;
    if (ev.tipo !== 'moveu') {
      const proximo = eventos[i + 1];
      const duracao = duracaoDoEvento(ev, ev.tipo === 'roleta' && proximo?.tipo === 'estacao');
      momentos.push({ inicio: agora, duracao });
      agora += duracao;
      continue;
    }
    const casas = caminhoDoMovimento(ev.de, ev.para, ev.passos, ev.direto ?? false);
    const pulo = ev.direto ? t.puloLongo : t.pulo;
    const pousos = casas.map((_, k) => agora + (k + 1) * pulo);
    const duracao = casas.length ? casas.length * pulo + t.pouso : 0;
    momentos.push({ inicio: agora, duracao, pousos });
    const zero = casas.indexOf(0);
    const honorarios = eventos[i + 1];
    if (zero >= 0 && zero < casas.length - 1 && honorarios?.tipo === 'passou_inicio' && honorarios.jogador === ev.jogador) {
      momentos.push({ inicio: pousos[zero]!, duracao: 0 });
      i++;
      // A linha do histórico que o motor escreve junto com os honorários aparece com eles.
      if (eventos[i + 1]?.tipo === 'mensagem') {
        momentos.push({ inicio: pousos[zero]!, duracao: 0 });
        i++;
      }
    }
    agora += duracao;
  }
  return momentos;
}

/** Quanto o lote inteiro leva na mesa, em segundos. */
export function duracaoDoLote(eventos: Evento[]): number {
  return cronogramaDoLote(eventos).reduce((fim, m) => Math.max(fim, m.inicio + m.duracao), 0);
}
