// Trânsito da Volta às aulas: estudantes e ônibus indo do Terminal (Transporte Coletivo) até as escolas do grupo amarelo
// (Umuarama, Santa Mônica, UFU), do outro lado da mesa, e voltando. Só contas (sem WebGL): a posição de cada um vem do
// tempo, então não há estado para guardar nem alocar por quadro.
import { LADO, poseDaCasa } from '../geometria';

export interface Ponto {
  x: number;
  z: number;
}

/** Posição e direção de quem anda numa rota. `dx` e `dz` são a direção do trecho (unitária). */
export interface PontoNaRota extends Ponto {
  dx: number;
  dz: number;
}

const TERMINAL = 5;
/** Casas do grupo amarelo onde os estudantes entram: Umuarama, Santa Mônica e UFU. */
export const ESCOLAS = [26, 27, 29] as const;

/** Distância da borda do tabuleiro até a calçada dos estudantes e até a rua do ônibus. */
const AFASTAMENTO_DA_CALCADA = 0.55;
const AFASTAMENTO_DA_RUA = 1;

export interface Rota {
  pontos: readonly Ponto[];
  comprimento: number;
}

function montarRota(pontos: Ponto[]): Rota {
  let comprimento = 0;
  for (let i = 1; i < pontos.length; i++) comprimento += Math.hypot(pontos[i]!.x - pontos[i - 1]!.x, pontos[i]!.z - pontos[i - 1]!.z);
  return { pontos, comprimento };
}

/**
 * Rota do terminal até a escola em volta do tabuleiro: sai da frente do Terminal, contorna pelo lado `lado` (1 = direita,
 * -1 = esquerda) e chega na calçada da escola, do outro lado da mesa.
 */
export function rotaDoTerminalAEscola(escola: number, lado: 1 | -1, afastamento = AFASTAMENTO_DA_CALCADA): Rota {
  const r = LADO / 2 + afastamento;
  const terminal = poseDaCasa(TERMINAL);
  const alvo = poseDaCasa(escola);
  // As casas de cima e as de baixo ficam à mesma distância do centro; só o sinal de z muda.
  const zBaixo = terminal.z > 0 ? r : -r;
  return montarRota([
    { x: terminal.x, z: zBaixo },
    { x: lado * r, z: zBaixo },
    { x: lado * r, z: -zBaixo },
    { x: alvo.x, z: -zBaixo },
  ]);
}

/** Onde está quem andou `distancia` pela rota (parado no começo ou no fim se passou). Muda e devolve `saida`. */
export function pontoNaRota(rota: Rota, distancia: number, saida: PontoNaRota = { x: 0, z: 0, dx: 0, dz: 1 }): PontoNaRota {
  let falta = Math.min(Math.max(distancia, 0), rota.comprimento);
  const p = rota.pontos;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1]!;
    const b = p[i]!;
    const trecho = Math.hypot(b.x - a.x, b.z - a.z);
    if (falta <= trecho || i === p.length - 1) {
      const k = trecho === 0 ? 0 : Math.min(1, falta / trecho);
      saida.x = a.x + (b.x - a.x) * k;
      saida.z = a.z + (b.z - a.z) * k;
      saida.dx = trecho === 0 ? 0 : (b.x - a.x) / trecho;
      saida.dz = trecho === 0 ? 1 : (b.z - a.z) / trecho;
      return saida;
    }
    falta -= trecho;
  }
  return saida;
}

export type EtapaDoEstudante = 'esperando' | 'indo' | 'na_escola' | 'voltando';

export interface TempoDoEstudante {
  espera: number;
  escola: number;
  velocidade: number;
}

/** Em que etapa está o estudante `tempo` segundos depois de começar o ciclo, e quanto andou na rota (da ida ou da volta). */
export function etapaDoEstudante(rota: Rota, c: TempoDoEstudante, tempo: number): { etapa: EtapaDoEstudante; distancia: number; duracaoDoCiclo: number } {
  const andar = rota.comprimento / c.velocidade;
  const duracaoDoCiclo = c.espera + andar + c.escola + andar;
  let t = ((tempo % duracaoDoCiclo) + duracaoDoCiclo) % duracaoDoCiclo;
  if (t < c.espera) return { etapa: 'esperando', distancia: 0, duracaoDoCiclo };
  t -= c.espera;
  if (t < andar) return { etapa: 'indo', distancia: t * c.velocidade, duracaoDoCiclo };
  t -= andar;
  if (t < c.escola) return { etapa: 'na_escola', distancia: rota.comprimento, duracaoDoCiclo };
  t -= c.escola;
  return { etapa: 'voltando', distancia: rota.comprimento - t * c.velocidade, duracaoDoCiclo };
}

export interface CicloDoOnibus {
  velocidade: number;
  /** Quanto tempo fica parado em cada ponto, antes de seguir. */
  parada: number;
}

/** Onde está o ônibus (distância na rota) no instante `t`: vai até a escola, para, volta ao terminal, para, e de novo. */
export function distanciaDoOnibus(rota: Rota, c: CicloDoOnibus, t: number): { distancia: number; andando: boolean; indo: boolean } {
  const andar = rota.comprimento / c.velocidade;
  const ciclo = 2 * (andar + c.parada);
  let k = ((t % ciclo) + ciclo) % ciclo;
  if (k < c.parada) return { distancia: 0, andando: false, indo: true };
  k -= c.parada;
  if (k < andar) return { distancia: k * c.velocidade, andando: true, indo: true };
  k -= andar;
  if (k < c.parada) return { distancia: rota.comprimento, andando: false, indo: false };
  k -= c.parada;
  return { distancia: rota.comprimento - k * c.velocidade, andando: true, indo: false };
}

/** A rua do ônibus: do Terminal, pela direita, até a frente de Santa Mônica (o meio do grupo amarelo). */
export function rotaDoOnibus(): Rota {
  return rotaDoTerminalAEscola(27, 1, AFASTAMENTO_DA_RUA);
}
