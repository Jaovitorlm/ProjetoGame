// Teoria musical pura (sem Web Audio): estilos das estações e a geração das notas de cada compasso.
// Tudo é determinístico (semente fixa por estação), então a trilha de cada estação é sempre a mesma e testável.

import type { Estacao } from '@bi/shared';
import { criarSorteio } from '../sorteio';

export const PASSOS_POR_COMPASSO = 16;
export const COMPASSOS_POR_VOLTA = 8;

export type Voz = 'melodia' | 'harmonia' | 'arpejo' | 'baixo' | 'pad' | 'violao';

export interface NotaAgendada {
  voz: Voz;
  /** Passo (semicolcheia) dentro do compasso, de 0 a 15. */
  passo: number;
  /** Número MIDI (60 = dó central). */
  midi: number;
  /** Duração em passos. */
  duracao: number;
  /** Segundos de atraso depois do passo (as cordas de uma batida de violão não soam juntas). */
  atraso?: number;
  /** Força da nota, de 0 a 1 (acento da batida). Sem valor, 1. */
  forca?: number;
}

/** Nota escrita à mão: [passo, grau da escala, duração em passos]. */
export type NotaEscrita = readonly [number, number, number];

/** Uma batida de violão: para baixo (da corda grave à aguda) ou para cima; `forte` acentua. */
export interface Batida {
  passo: number;
  baixo: boolean;
  forte?: boolean;
}

/** Os 7 graus de uma escala, em semitons acima da tônica. */
export type Escala = readonly [number, number, number, number, number, number, number];

export interface Estilo {
  bpm: number;
  /** Tônica (MIDI) do grau 0. */
  tonica: number;
  escala: Escala;
  semente: number;
  /** Grau da raiz do acorde de cada compasso da volta (8 compassos). */
  progressao: readonly number[];
  melodia: {
    /** Passos em que uma nota pode nascer. */
    passos: readonly number[];
    /** Chance de cada passo elegível tocar (0 a 1). */
    densidade: number;
    /** Graus mais grave e mais agudo (0 = tônica, 7 = tônica uma oitava acima). */
    grauMin: number;
    grauMax: number;
    /** Segunda voz uma terça abaixo, como numa dupla sertaneja. */
    tercas: boolean;
  } | null;
  /** Melodia composta à mão, um conjunto de notas por compasso da volta (vale no lugar da sorteada). */
  escrito?: readonly (readonly NotaEscrita[])[];
  /** Batida do violão: o acorde de cada compasso é tocado nestes passos. */
  violao?: readonly Batida[];
  /** Passos em que o arpejo toca, percorrendo as notas do acorde. */
  arpejo: readonly number[] | null;
  baixo: readonly { passo: number; quinta: boolean }[];
  pad: boolean;
  bateria: { bumbo: readonly number[]; caixa: readonly number[]; chimbal: readonly number[] } | null;
}

export type Compasso = readonly NotaAgendada[];

export function frequenciaDaNota(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Nota MIDI de um grau da escala; graus acima de 6 sobem de oitava e negativos descem. */
export function notaDoGrau(estilo: Estilo, grau: number): number {
  const oitava = Math.floor(grau / 7);
  const dentro = ((grau % 7) + 7) % 7;
  return estilo.tonica + oitava * 12 + estilo.escala[dentro]!;
}

/** Tríade sobre um grau (raiz, terça e quinta da própria escala). */
export function acordeDoGrau(estilo: Estilo, grau: number): [number, number, number] {
  return [notaDoGrau(estilo, grau), notaDoGrau(estilo, grau + 2), notaDoGrau(estilo, grau + 4)];
}

/** Graus (0 a 6) que formam o acorde de um grau de raiz. */
function grausDoAcorde(raiz: number): number[] {
  return [raiz, raiz + 2, raiz + 4].map((g) => ((g % 7) + 7) % 7);
}

function sortearGrau(estilo: Estilo, anterior: number, forte: boolean, raiz: number, sorteio: () => number): number {
  const { grauMin, grauMax } = estilo.melodia!;
  if (forte) {
    // Tempo forte: cai numa nota do acorde, a mais próxima do grau anterior.
    const candidatos: number[] = [];
    for (let g = grauMin; g <= grauMax; g++) if (grausDoAcorde(raiz).includes(((g % 7) + 7) % 7)) candidatos.push(g);
    candidatos.sort((a, b) => Math.abs(a - anterior) - Math.abs(b - anterior));
    return candidatos[Math.min(candidatos.length - 1, Math.floor(sorteio() * 2))] ?? anterior;
  }
  const passo = [-2, -1, -1, 0, 1, 1, 2][Math.floor(sorteio() * 7)]!;
  return Math.min(grauMax, Math.max(grauMin, anterior + passo));
}

function compassoDe(estilo: Estilo, indice: number, sorteio: () => number, grauInicial: number): { notas: NotaAgendada[]; grau: number } {
  const raiz = estilo.progressao[indice % estilo.progressao.length]!;
  const notas: NotaAgendada[] = [];
  const acorde = acordeDoGrau(estilo, raiz);

  if (estilo.pad) {
    for (const midi of acorde) notas.push({ voz: 'pad', passo: 0, midi: midi + 12, duracao: PASSOS_POR_COMPASSO });
  }
  for (const b of estilo.baixo) {
    notas.push({ voz: 'baixo', passo: b.passo, midi: (b.quinta ? acorde[2] : acorde[0]) - 12, duracao: 4 });
  }
  if (estilo.arpejo) {
    const ordem = [0, 1, 2, 1];
    estilo.arpejo.forEach((passo, i) => {
      notas.push({ voz: 'arpejo', passo, midi: acorde[ordem[i % ordem.length]!]! + 12, duracao: 3 });
    });
  }

  if (estilo.violao) {
    // Voicing aberto de violão: raiz e quinta graves, depois raiz, terça e quinta na região média.
    const cordas = [acorde[0] - 12, acorde[2] - 12, acorde[0], acorde[1], acorde[2]];
    for (const b of estilo.violao) {
      const ordem = b.baixo ? cordas : [...cordas].reverse();
      ordem.forEach((midi, k) => {
        notas.push({ voz: 'violao', passo: b.passo, midi, duracao: 2, atraso: k * 0.011, forca: b.forte ? 1 : 0.6 });
      });
    }
  }

  let grau = grauInicial;
  if (estilo.escrito && estilo.melodia) {
    for (const [passo, g, duracao] of estilo.escrito[indice % estilo.escrito.length]!) {
      notas.push({ voz: 'melodia', passo, midi: notaDoGrau(estilo, g), duracao });
      if (estilo.melodia.tercas) notas.push({ voz: 'harmonia', passo, midi: notaDoGrau(estilo, g - 2), duracao });
    }
  } else if (estilo.melodia) {
    const { passos, densidade, tercas } = estilo.melodia;
    passos.forEach((passo, i) => {
      const forte = passo % 8 === 0;
      if (!forte && sorteio() > densidade) return;
      grau = sortearGrau(estilo, grau, forte, raiz, sorteio);
      const proximo = passos[i + 1] ?? PASSOS_POR_COMPASSO;
      const duracao = Math.max(2, Math.min(6, proximo - passo));
      notas.push({ voz: 'melodia', passo, midi: notaDoGrau(estilo, grau), duracao });
      if (tercas) notas.push({ voz: 'harmonia', passo, midi: notaDoGrau(estilo, grau - 2), duracao });
    });
  }
  return { notas, grau };
}

/**
 * A volta inteira da música: 8 compassos. Os quatro primeiros apresentam o tema; os quatro seguintes repetem os três
 * primeiros e mudam o último, para o loop ter começo, meio e resposta.
 */
export function gerarVolta(estilo: Estilo): Compasso[] {
  const sorteio = criarSorteio(estilo.semente);
  // Melodia escrita à mão: cada compasso é exatamente o que foi composto.
  if (estilo.escrito) return Array.from({ length: COMPASSOS_POR_VOLTA }, (_, i) => compassoDe(estilo, i, sorteio, 0).notas);
  const volta: Compasso[] = [];
  const graus: number[] = [];
  let grau = estilo.melodia ? Math.round((estilo.melodia.grauMin + estilo.melodia.grauMax) / 2) : 0;
  for (let i = 0; i < 4; i++) {
    graus.push(grau);
    const { notas, grau: fim } = compassoDe(estilo, i, sorteio, grau);
    volta.push(notas);
    grau = fim;
  }
  // Repetição do tema: reaproveita as notas da melodia dos três primeiros compassos e troca só o acorde por baixo.
  for (let i = 0; i < 3; i++) {
    const harmoniaNova = compassoDe(estilo, i + 4, criarSorteio(estilo.semente + 100 + i), graus[i]!).notas;
    const melodia = volta[i]!.filter((n) => n.voz === 'melodia' || n.voz === 'harmonia');
    volta.push([...harmoniaNova.filter((n) => n.voz !== 'melodia' && n.voz !== 'harmonia'), ...melodia]);
  }
  volta.push(compassoDe(estilo, 7, sorteio, grau).notas);
  return volta;
}

export function segundosPorPasso(estilo: Estilo): number {
  return 60 / estilo.bpm / 4;
}

const MAIOR: Escala = [0, 2, 4, 5, 7, 9, 11];
const MENOR: Escala = [0, 2, 3, 5, 7, 8, 10];
const FRIGIO: Escala = [0, 1, 3, 5, 7, 8, 10];

const TODOS_OS_PASSOS_PARES = [0, 2, 4, 6, 8, 10, 12, 14];

/** Cada estação do jogo tem a sua trilha, com o mesmo nome. */
export type EstacaoMusical = Estacao;

export const ESTILOS: Record<EstacaoMusical, Estilo> = {
  // Dia normal: calmo e ensolarado, marimba suave e pouca coisa acontecendo.
  normal: {
    bpm: 92, tonica: 60, escala: MAIOR, semente: 11,
    progressao: [0, 5, 3, 4, 0, 5, 3, 4],
    melodia: { passos: TODOS_OS_PASSOS_PARES, densidade: 0.42, grauMin: 2, grauMax: 9, tercas: false },
    arpejo: null,
    baixo: [{ passo: 0, quinta: false }, { passo: 8, quinta: true }],
    pad: true,
    bateria: { bumbo: [], caixa: [], chimbal: [2, 6, 10, 14] },
  },
  // Tempo seco: frígio, esparso, quente e seco como o cerrado em agosto.
  seco: {
    bpm: 78, tonica: 57, escala: FRIGIO, semente: 23,
    progressao: [0, 1, 0, 6, 0, 1, 0, 0],
    melodia: { passos: [0, 3, 6, 8, 11, 14], densidade: 0.5, grauMin: 3, grauMax: 9, tercas: false },
    arpejo: null,
    baixo: [{ passo: 0, quinta: false }],
    pad: true,
    bateria: null,
  },
  // Muitas chuvas: menor, lento, arpejo de piano elétrico caindo como gotas.
  chuvas: {
    bpm: 66, tonica: 50, escala: MENOR, semente: 37,
    progressao: [0, 5, 3, 6, 0, 5, 3, 6],
    melodia: { passos: [0, 4, 8, 12], densidade: 0.5, grauMin: 4, grauMax: 10, tercas: false },
    arpejo: [0, 3, 6, 9, 12],
    baixo: [{ passo: 0, quinta: false }],
    pad: true,
    bateria: null,
  },
  // Tempo do Camaru: pagode de viola caipira, o sertanejo raiz do Triângulo (Tião Carreiro e Pardinho, Tonico e Tinoco).
  // Em lá maior, I-IV-V, 118 BPM, levada de violão em colcheias (baixo e para cima), baixo alternado raiz e quinta e a
  // viola cantando o refrão em terças paralelas, como a dupla. Quase sem percussão: só um ganzá nos contratempos e o bumbo no 1 e no 3.
  camaru: {
    bpm: 118, tonica: 57, escala: MAIOR, semente: 53,
    progressao: [0, 0, 3, 0, 3, 0, 4, 0],
    melodia: { passos: [], densidade: 1, grauMin: 7, grauMax: 14, tercas: true },
    escrito: [
      // Frase A (A, A, D, A): pergunta, sobe até o mi e desce.
      [[0, 11, 2], [2, 12, 2], [4, 11, 2], [6, 9, 2], [8, 11, 4], [12, 9, 2], [14, 8, 2]],
      [[0, 7, 6], [6, 8, 2], [8, 9, 4], [12, 8, 2], [14, 7, 2]],
      [[0, 10, 2], [2, 11, 2], [4, 12, 2], [6, 11, 2], [8, 10, 4], [12, 9, 2], [14, 10, 2]],
      [[0, 9, 4], [4, 8, 2], [6, 9, 2], [8, 11, 6], [14, 9, 2]],
      // Frase B (D, A, E, A): resposta mais aguda, passa pelo V e volta para casa no lá.
      [[0, 12, 4], [4, 11, 2], [6, 10, 2], [8, 12, 4], [12, 14, 4]],
      [[0, 13, 3], [3, 12, 1], [4, 11, 4], [8, 9, 4], [12, 11, 4]],
      [[0, 11, 2], [2, 13, 2], [4, 14, 2], [6, 13, 2], [8, 12, 4], [12, 11, 2], [14, 9, 2]],
      [[0, 9, 2], [2, 8, 2], [4, 7, 8], [12, 7, 4]],
    ],
    // Levada de pagode: colcheias contínuas, baixo marcado nos quatro tempos e contratempo para cima.
    violao: [
      { passo: 0, baixo: true, forte: true },
      { passo: 2, baixo: false },
      { passo: 4, baixo: true, forte: true },
      { passo: 6, baixo: false },
      { passo: 8, baixo: true, forte: true },
      { passo: 10, baixo: false },
      { passo: 12, baixo: true, forte: true },
      { passo: 14, baixo: false },
    ],
    arpejo: null,
    // Baixo alternado: raiz no 1 e no 3, quinta no 2 e no 4.
    baixo: [{ passo: 0, quinta: false }, { passo: 4, quinta: true }, { passo: 8, quinta: false }, { passo: 12, quinta: true }],
    pad: false,
    bateria: { bumbo: [0, 8], caixa: [], chimbal: [2, 6, 10, 14] },
  },
  // Volta às aulas: animada, estilo videogame.
  aulas: {
    bpm: 126, tonica: 53, escala: MAIOR, semente: 71,
    progressao: [0, 4, 5, 3, 0, 4, 5, 4],
    melodia: { passos: TODOS_OS_PASSOS_PARES, densidade: 0.65, grauMin: 7, grauMax: 14, tercas: false },
    arpejo: [1, 3, 5, 7, 9, 11, 13, 15],
    baixo: [{ passo: 0, quinta: false }, { passo: 3, quinta: false }, { passo: 6, quinta: true }, { passo: 8, quinta: false }, { passo: 11, quinta: false }, { passo: 14, quinta: true }],
    pad: false,
    bateria: { bumbo: [0, 4, 8, 12], caixa: [4, 12], chimbal: [2, 6, 10, 14] },
  },
};
