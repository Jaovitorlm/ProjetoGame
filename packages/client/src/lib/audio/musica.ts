// Música por estação: um sequenciador que agenda as notas (geradas em `teoria.ts`) com um pouco de antecedência,
// toca cada estação em loop e faz crossfade ao trocar. A maioria é sintetizada por código; as estações listadas em
// ARQUIVOS_DE_MUSICA tocam uma gravação (loop com fade cruzado).
// A música segue o relógio do servidor: a da estação nova entra na hora marcada pelo servidor (`musicaDesde`) e cada
// aparelho calcula em que nota, ou em que ponto da gravação, ela está. Assim dois celulares na mesma sala tocam
// juntos, mesmo se um pulou a animação, recarregou a página ou ficou com a tela bloqueada.
import type { Estacao } from '@bi/shared';
import { segundosAte } from '../relogio';
import { aoDestravarAudio, contextoAudivel, contextoDoAmbiente, corda, rajada, saidaDaMusica, tom } from './motor';
import {
  COMPASSOS_POR_VOLTA, ESTILOS, PASSOS_POR_COMPASSO, frequenciaDaNota, gerarVolta, segundosPorPasso,
  type Compasso, type EstacaoMusical, type Estilo, type NotaAgendada,
} from './teoria';
import { embaralharFaixas, envelopeDaVolta, ordemDasFaixas, posicaoNaLista, proximoInicioDoLoop } from './loopDeArquivo';

const SEGUNDOS_DO_CROSSFADE = 2.5;
/** Fade de entrada das músicas que chegam depois de um atraso. */
const SEGUNDOS_DA_ENTRADA_LENTA = 3;
/** Fade curto de quem entra no meio de uma gravação (recarregou, voltou da tela bloqueada). */
const SEGUNDOS_DA_ENTRADA_NO_MEIO = 0.4;
const ANTECEDENCIA = 0.6;
const INTERVALO_DO_RELOGIO_MS = 100;
/**
 * Diferença entre onde a música está e onde o relógio do servidor diz que devia estar que faz ela se reposicionar
 * (o relógio de áudio anda um pouco diferente do relógio do aparelho). A trilha sintetizada só muda a próxima nota e
 * pode corrigir cedo; a gravação precisa recomeçar do ponto certo, um corte pequeno, então espera mais.
 */
const TOLERANCIA_SINTETICA = 0.04;
const TOLERANCIA_DA_GRAVACAO = 0.15;

/**
 * Estações cuja música é uma lista de gravações em `public/musica/`. `ganho` acerta o volume dos arquivos com o resto
 * da mixagem. As faixas tocam uma depois da outra (fade cruzado); a ordem é sorteada a cada entrada nela e a que abre nunca repete a da vez anterior.
 */
const ARQUIVOS_DE_MUSICA: Partial<Record<EstacaoMusical, { urls: string[]; ganho: number; atraso?: number }>> = {
  // Cinco músicas sertanejas; tocam em ordem aleatória a cada vez que o Camaru entra.
  // A música espera `atraso` segundos: a plateia entra primeiro e a música chega devagar depois.
  camaru: { urls: [1, 2, 3, 4, 5].map((n) => `/musica/camaru-${n}.mp3`), ganho: 0.7, atraso: 2.5 },
};
/** Estações que ficam em silêncio se as gravações não carregarem (em vez de cair na trilha sintetizada). */
const SEM_MUSICA: ReadonlySet<EstacaoMusical> = new Set(['camaru']);
const buffersDeArquivo = new Map<string, Promise<AudioBuffer>>();

/** Quando e como a música de uma estação começou, igual para todos os aparelhos da partida. */
export interface SincroniaDaMusica {
  /** Hora do servidor (ms) em que a música começa. */
  desde: number;
  /** Id da partida e quantas vezes a estação já entrou nela: dão a ordem das gravações. */
  partida: string;
  vez: number;
}

interface Faixa {
  trilha: EstacaoMusical;
  estilo: Estilo;
  volta: Compasso[];
  saida: GainNode;
  /** Hora do servidor em que a faixa começa (null sem sincronia: começa quando foi pedida). */
  desde: number | null;
  /** Atraso da entrada (gravações que esperam a plateia), já somado em `ancora`. */
  atraso: number;
  /** Tempo do AudioContext em que a primeira nota (ou a primeira gravação) entra. */
  ancora: number;
  /** Próximo passo a agendar, contado desde a âncora, e quando ele soa. */
  indice: number;
  proximo: number;
  /** Quando o crossfade de saída termina: depois disso a faixa é descartada. */
  fimEm: number | null;
  /** Faixa gravada: as músicas na ordem da vez (`buffer` nulo até decodificar) e o que está tocando. */
  arquivo?: {
    ganho: number;
    lista: { url: string; buffer: AudioBuffer | null }[];
    /** Já se sabe qual música da lista toca agora (precisa das durações). */
    posicionado: boolean;
    indice: number;
    /** Começo teórico da próxima música, no tempo do AudioContext (pode estar no passado ao entrar no meio). */
    proximoInicio: number;
    tocou: boolean;
    fontes: AudioBufferSourceNode[];
  };
}

const voltas = new Map<EstacaoMusical, Compasso[]>();
let faixas: Faixa[] = [];
let relogio: ReturnType<typeof setInterval> | null = null;
let desejada: EstacaoMusical | null = null;
let sincroniaDesejada: SincroniaDaMusica | null = null;
let tocando: EstacaoMusical | null = null;
let ouvindoPrimeiroToque = false;

// Vozes: cada uma é um timbre diferente sobre as mesmas primitivas.

type Timbre = (ctx: AudioContext, t: number, nota: NotaAgendada, passo: number, saida: AudioNode) => void;

/** Viola caipira: corda beliscada, triângulo mais um dente de serra desafinado que some rápido. */
const viola: Timbre = (ctx, t, n, passo, saida) => {
  const f = frequenciaDaNota(n.midi);
  const dur = Math.max(0.35, n.duracao * passo * 1.4);
  tom(ctx, t, f, dur, { tipo: 'triangle', volume: 0.16, filtro: 3200, destino: saida });
  tom(ctx, t, f, 0.12, { tipo: 'sawtooth', volume: 0.05, filtro: 2400, desafinar: 8, destino: saida });
};

/** Violão de aço batendo o acorde: cada corda é uma corda dedilhada de verdade (Karplus-Strong), uma depois da outra. */
const violao: Timbre = (ctx, t, n, _passo, saida) => {
  const forca = n.forca ?? 1;
  corda(ctx, t + (n.atraso ?? 0), frequenciaDaNota(n.midi), 0.55, { volume: 0.075 * forca, brilho: 0.6, sustentacao: 0.9955, destino: saida });
};

/**
 * Viola caipira: dez cordas em cinco pares. Os pares graves soam em oitava (a corda fina dobra a grossa uma oitava acima)
 * e os agudos em uníssono, levemente desafinados: esse "brilho de dobra" é o que faz uma viola parecer viola.
 */
const violaCaipira: Timbre = (ctx, t, n, passo, saida) => {
  const f = frequenciaDaNota(n.midi);
  const dur = Math.max(0.3, n.duracao * passo * 1.1);
  const grave = n.midi < 64;
  corda(ctx, t, f, dur, { volume: 0.14, brilho: 0.92, sustentacao: 0.9975, destino: saida });
  corda(ctx, t + 0.004, grave ? f * 2 : f * 1.0035, dur, { volume: grave ? 0.09 : 0.12, brilho: 0.95, sustentacao: 0.9975, destino: saida });
};

/** Baixo acústico: uma corda grave e redonda, com pouca sustentação. */
const baixoAcustico: Timbre = (ctx, t, n, passo, saida) => {
  corda(ctx, t, frequenciaDaNota(n.midi), Math.max(0.3, n.duracao * passo), { volume: 0.28, brilho: 0.15, sustentacao: 0.9935, destino: saida });
};

const marimba: Timbre = (ctx, t, n, passo, saida) => {
  const f = frequenciaDaNota(n.midi);
  tom(ctx, t, f, Math.max(0.4, n.duracao * passo * 1.5), { tipo: 'sine', volume: 0.2, destino: saida });
  tom(ctx, t, f * 4, 0.08, { tipo: 'sine', volume: 0.06, destino: saida });
};

/** Piano elétrico: seno com um harmônico que decai mais depressa que o fundamental. */
const pianoEletrico: Timbre = (ctx, t, n, passo, saida) => {
  const f = frequenciaDaNota(n.midi);
  const dur = Math.max(0.6, n.duracao * passo * 2);
  tom(ctx, t, f, dur, { tipo: 'sine', volume: 0.17, destino: saida });
  tom(ctx, t, f * 2, dur * 0.4, { tipo: 'sine', volume: 0.07, destino: saida });
};

const chip: Timbre = (ctx, t, n, passo, saida) => {
  tom(ctx, t, frequenciaDaNota(n.midi), Math.max(0.12, n.duracao * passo * 0.9), { tipo: 'square', volume: 0.075, filtro: 3500, destino: saida });
};

const baixoSuave: Timbre = (ctx, t, n, passo, saida) => {
  const f = frequenciaDaNota(n.midi);
  const dur = Math.max(0.3, n.duracao * passo * 1.2);
  tom(ctx, t, f, dur, { tipo: 'sine', volume: 0.26, destino: saida });
  tom(ctx, t, f * 2, dur * 0.5, { tipo: 'triangle', volume: 0.05, destino: saida });
};

const baixoChip: Timbre = (ctx, t, n, passo, saida) => {
  tom(ctx, t, frequenciaDaNota(n.midi), Math.max(0.12, n.duracao * passo * 0.8), { tipo: 'triangle', volume: 0.24, destino: saida });
};

/** Colchão de acorde: dois tons levemente desafinados, entrada e saída lentas. */
const colchao: Timbre = (ctx, t, n, passo, saida) => {
  const f = frequenciaDaNota(n.midi);
  const dur = n.duracao * passo;
  tom(ctx, t, f, dur, { tipo: 'sine', volume: 0.05, ataque: 0.6, sustentar: true, destino: saida });
  tom(ctx, t, f, dur, { tipo: 'triangle', volume: 0.025, ataque: 0.8, sustentar: true, desafinar: 7, filtro: 1400, destino: saida });
};

interface Instrumentos {
  violao: Timbre;
  melodia: Timbre;
  harmonia: Timbre;
  arpejo: Timbre;
  baixo: Timbre;
  pad: Timbre;
}

const INSTRUMENTOS: Record<EstacaoMusical, Instrumentos> = {
  normal: { violao, melodia: marimba, harmonia: marimba, arpejo: marimba, baixo: baixoSuave, pad: colchao },
  seco: { violao, melodia: viola, harmonia: viola, arpejo: viola, baixo: baixoSuave, pad: colchao },
  chuvas: { violao, melodia: pianoEletrico, harmonia: pianoEletrico, arpejo: pianoEletrico, baixo: baixoSuave, pad: colchao },
  camaru: { violao, melodia: violaCaipira, harmonia: violaCaipira, arpejo: violaCaipira, baixo: baixoAcustico, pad: colchao },
  aulas: { violao, melodia: chip, harmonia: chip, arpejo: chip, baixo: baixoChip, pad: colchao },
};

function bateria(ctx: AudioContext, t: number, estilo: Estilo, passo: number, saida: AudioNode): void {
  const { bateria: b } = estilo;
  if (!b) return;
  if (b.bumbo.includes(passo)) {
    tom(ctx, t, 140, 0.16, { tipo: 'sine', volume: 0.32, ate: 48, ataque: 0.002, destino: saida });
  }
  if (b.caixa.includes(passo)) {
    rajada(ctx, t, 0.12, { filtro: 'bandpass', frequencia: 1900, q: 0.8, volume: 0.13, destino: saida });
    tom(ctx, t, 190, 0.08, { tipo: 'triangle', volume: 0.07, ate: 120, destino: saida });
  }
  if (b.chimbal.includes(passo)) {
    rajada(ctx, t, 0.05, { filtro: 'highpass', frequencia: 7000, volume: 0.055, destino: saida });
  }
}

/** Onde a âncora da faixa deve estar agora, pelo relógio do servidor. */
function ancoraPeloRelogio(ctx: AudioContext, faixa: Faixa): number | null {
  return faixa.desde === null ? null : ctx.currentTime + segundosAte(faixa.desde) + faixa.atraso;
}

/** Próximo passo da trilha sintetizada que ainda não passou, contado da âncora. */
function reposicionarSintetica(faixa: Faixa, agora: number): void {
  const duracao = segundosPorPasso(faixa.estilo);
  faixa.indice = Math.max(0, Math.ceil((agora + 0.05 - faixa.ancora) / duracao));
  faixa.proximo = faixa.ancora + faixa.indice * duracao;
}

function agendarPasso(ctx: AudioContext, faixa: Faixa): void {
  const duracaoDoPasso = segundosPorPasso(faixa.estilo);
  const instrumentos = INSTRUMENTOS[faixa.trilha];
  const passo = faixa.indice % PASSOS_POR_COMPASSO;
  const compasso = Math.floor(faixa.indice / PASSOS_POR_COMPASSO) % COMPASSOS_POR_VOLTA;
  for (const nota of faixa.volta[compasso]!) {
    if (nota.passo === passo) instrumentos[nota.voz](ctx, faixa.proximo, nota, duracaoDoPasso, faixa.saida);
  }
  bateria(ctx, faixa.proximo, faixa.estilo, passo, faixa.saida);
  faixa.indice++;
  faixa.proximo = faixa.ancora + faixa.indice * duracaoDoPasso;
}

function pararFontes(faixa: Faixa): void {
  for (const fonte of faixa.arquivo?.fontes ?? []) {
    try {
      fonte.stop();
    } catch {
      /* já terminou */
    }
  }
  if (faixa.arquivo) faixa.arquivo.fontes = [];
}

/**
 * O AudioContext para quando a tela bloqueia (iPhone) e a aba escondida atrasa os relógios: se a música se afastou do
 * relógio do servidor, ela volta para o ponto em que os outros aparelhos estão.
 */
function realinhar(ctx: AudioContext, faixa: Faixa, agora: number): void {
  const esperada = ancoraPeloRelogio(ctx, faixa);
  const tolerancia = faixa.arquivo ? TOLERANCIA_DA_GRAVACAO : TOLERANCIA_SINTETICA;
  if (esperada === null || Math.abs(esperada - faixa.ancora) < tolerancia) return;
  faixa.ancora = esperada;
  if (faixa.arquivo) {
    pararFontes(faixa);
    faixa.arquivo.posicionado = false;
  } else {
    reposicionarSintetica(faixa, agora);
  }
}

function tique(): void {
  const ctx = contextoAudivel();
  // Mudo: nada é agendado; quando o som voltar, a faixa se reposiciona pelo relógio (sem notas atrasadas de uma vez).
  if (!ctx) return;
  const agora = ctx.currentTime;
  // Com a página escondida o navegador atrasa os relógios: melhor deixar a música parada que tocar picotada.
  const escondida = typeof document !== 'undefined' && document.hidden;
  for (const faixa of faixas) {
    // A faixa que está saindo continua tocando até o fim do crossfade (que pode estar marcado para daqui a pouco).
    if (faixa.fimEm === null) realinhar(ctx, faixa, agora);
    if (faixa.arquivo) {
      agendarArquivo(ctx, faixa, agora);
      continue;
    }
    if (escondida) continue;
    if (faixa.proximo < agora - 0.5) reposicionarSintetica(faixa, agora);
    while (faixa.proximo < agora + ANTECEDENCIA) agendarPasso(ctx, faixa);
  }
  const vivas = faixas.filter((f) => f.fimEm === null || f.fimEm > agora);
  for (const f of faixas) {
    if (vivas.includes(f)) continue;
    f.saida.disconnect();
    pararFontes(f);
  }
  faixas = vivas;
}

function garantirRelogio(): void {
  if (relogio === null) relogio = setInterval(tique, INTERVALO_DO_RELOGIO_MS);
}

function carregarArquivo(ctx: AudioContext, url: string): Promise<AudioBuffer> {
  let buffer = buffersDeArquivo.get(url);
  if (!buffer) {
    buffer = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`música não encontrada: ${url}`))))
      .then((dados) => ctx.decodeAudioData(dados));
    buffersDeArquivo.set(url, buffer);
    // Falhou: a próxima tentativa baixa de novo.
    buffer.catch(() => buffersDeArquivo.delete(url));
  }
  return buffer;
}

/** Descobre qual música da lista toca agora, pelo tempo desde a âncora. Falso enquanto falta uma duração. */
function posicionarArquivo(faixa: Faixa, agora: number): boolean {
  const a = faixa.arquivo!;
  const decorrido = agora - faixa.ancora;
  const posicao = decorrido <= 0 ? { indice: 0, inicio: 0 } : posicaoNaLista(a.lista.map((m) => m.buffer?.duration ?? null), decorrido);
  if (!posicao) return false;
  a.indice = posicao.indice;
  a.proximoInicio = faixa.ancora + posicao.inicio;
  a.posicionado = true;
  return true;
}

/** Agenda as voltas do arquivo com antecedência; cada uma entra por fade cruzado sobre o fim da anterior. */
function agendarArquivo(ctx: AudioContext, faixa: Faixa, agora: number): void {
  const a = faixa.arquivo!;
  if (!a.lista.length || (!a.posicionado && !posicionarArquivo(faixa, agora))) return;
  while (a.proximoInicio < agora + ANTECEDENCIA) {
    const buffer = a.lista[a.indice % a.lista.length]!.buffer;
    // A próxima música ainda está baixando: espera (a atual já foi agendada até o fim).
    if (!buffer) return;
    const teorico = a.proximoInicio;
    const duracao = buffer.duration;
    // Entrando no meio (recarregou, voltou da tela bloqueada): começa do ponto em que os outros aparelhos estão.
    const inicio = Math.max(teorico, agora + 0.05);
    const deslocamento = inicio - teorico;
    a.proximoInicio = proximoInicioDoLoop(teorico, duracao);
    a.indice++;
    if (deslocamento > duracao - 0.5) continue;
    const env = envelopeDaVolta(duracao, !a.tocou);
    const fonte = ctx.createBufferSource();
    const g = ctx.createGain();
    fonte.buffer = buffer;
    if (deslocamento > 0) {
      g.gain.setValueAtTime(0.0001, inicio);
      g.gain.linearRampToValueAtTime(a.ganho, inicio + SEGUNDOS_DA_ENTRADA_NO_MEIO);
    } else if (env.entrada > 0) {
      g.gain.setValueAtTime(0.0001, inicio);
      g.gain.linearRampToValueAtTime(a.ganho, inicio + env.entrada);
    } else {
      g.gain.setValueAtTime(a.ganho, inicio);
    }
    const saidaEm = teorico + env.saidaEm;
    if (env.saida > 0 && saidaEm > inicio + SEGUNDOS_DA_ENTRADA_NO_MEIO) {
      g.gain.setValueAtTime(a.ganho, saidaEm);
      g.gain.linearRampToValueAtTime(0.0001, teorico + duracao);
    }
    fonte.connect(g).connect(faixa.saida);
    fonte.start(inicio, deslocamento);
    a.fontes = [...a.fontes.slice(-2), fonte];
    a.tocou = true;
  }
}

/** Saída da faixa, com fade de entrada a partir de `entraEm` (tempo do AudioContext). */
function criarSaidaDaFaixa(ctx: AudioContext, entraEm: number, lenta: boolean): GainNode | null {
  const destino = saidaDaMusica();
  if (!destino) return null;
  const saida = ctx.createGain();
  const inicio = Math.max(ctx.currentTime, entraEm);
  saida.gain.setValueAtTime(0.0001, ctx.currentTime);
  saida.gain.setValueAtTime(0.0001, inicio);
  saida.gain.linearRampToValueAtTime(1, inicio + (lenta ? SEGUNDOS_DA_ENTRADA_LENTA : SEGUNDOS_DO_CROSSFADE));
  saida.connect(destino);
  return saida;
}

function iniciarFaixaSintetica(ctx: AudioContext, trilha: EstacaoMusical, desde: number | null, ancora: number): void {
  const saida = criarSaidaDaFaixa(ctx, ancora, false);
  if (!saida) return;
  const estilo = ESTILOS[trilha];
  let volta = voltas.get(trilha);
  if (!volta) {
    volta = gerarVolta(estilo);
    voltas.set(trilha, volta);
  }
  const faixa: Faixa = { trilha, estilo, volta, saida, desde, atraso: 0, ancora, indice: 0, proximo: ancora, fimEm: null };
  reposicionarSintetica(faixa, ctx.currentTime);
  faixas.push(faixa);
  garantirRelogio();
}

function iniciarFaixa(ctx: AudioContext, trilha: EstacaoMusical, sincronia: SincroniaDaMusica | null): void {
  // Sem sincronia (modo demonstração), a música começa agora.
  const desde = sincronia?.desde ?? null;
  const base = desde === null ? ctx.currentTime + 0.1 : ctx.currentTime + segundosAte(desde);
  const gravada = ARQUIVOS_DE_MUSICA[trilha];
  if (!gravada) {
    iniciarFaixaSintetica(ctx, trilha, desde, base);
    return;
  }
  const atraso = gravada.atraso ?? 0;
  const ancora = base + atraso;
  const saida = criarSaidaDaFaixa(ctx, ancora, atraso > 0);
  if (!saida) return;
  const urls = sincronia ? ordemDasFaixas(gravada.urls, sincronia.partida, sincronia.vez) : embaralharFaixas(gravada.urls);
  const arquivo: NonNullable<Faixa['arquivo']> = {
    ganho: gravada.ganho,
    lista: urls.map((url) => ({ url, buffer: null })),
    posicionado: false,
    indice: 0,
    proximoInicio: ancora,
    tocou: false,
    fontes: [],
  };
  const faixa: Faixa = { trilha, estilo: ESTILOS[trilha], volta: [], saida, desde, atraso, ancora, indice: 0, proximo: 0, fimEm: null, arquivo };
  faixas.push(faixa);
  garantirRelogio();
  const viva = () => faixas.includes(faixa) && faixa.fimEm === null;
  const semArquivos = () => {
    // Nenhuma gravação carregou: a trilha sintetizada segura a estação, se ela tiver uma.
    faixas = faixas.filter((f) => f !== faixa);
    faixa.saida.disconnect();
    if (!SEM_MUSICA.has(trilha)) iniciarFaixaSintetica(ctx, trilha, desde, base);
  };
  // Na ordem da lista: a que abre carrega primeiro, para a música começar logo.
  void (async () => {
    for (const item of [...arquivo.lista]) {
      try {
        item.buffer = await carregarArquivo(ctx, item.url);
      } catch {
        // Música que não carrega sai da lista (a posição é recalculada sem ela).
        arquivo.lista.splice(arquivo.lista.indexOf(item), 1);
        if (arquivo.posicionado) {
          pararFontes(faixa);
          arquivo.posicionado = false;
        }
      }
      if (!viva()) return;
    }
    if (arquivo.lista.length === 0) semArquivos();
  })();
}

/** As faixas que tocam saem com crossfade a partir de `quando` (tempo do AudioContext): é quando a nova entra. */
function sairFaixas(ctx: AudioContext, quando: number): void {
  const agora = ctx.currentTime;
  const inicio = Math.max(agora, quando);
  for (const f of faixas) {
    if (f.fimEm !== null) continue;
    f.saida.gain.cancelScheduledValues(agora);
    f.saida.gain.setValueAtTime(f.saida.gain.value, agora);
    f.saida.gain.setValueAtTime(f.saida.gain.value, inicio);
    f.saida.gain.linearRampToValueAtTime(0.0001, inicio + SEGUNDOS_DO_CROSSFADE);
    f.fimEm = inicio + SEGUNDOS_DO_CROSSFADE + 0.2;
  }
}

/** Toca o que foi pedido, se o áudio já estiver destravado; senão espera o primeiro toque. */
function aplicar(): void {
  const ctx = contextoDoAmbiente();
  if (!ctx) {
    if (!ouvindoPrimeiroToque) {
      ouvindoPrimeiroToque = true;
      aoDestravarAudio(() => aplicar());
    }
    return;
  }
  if (desejada === tocando) return;
  const sincronia = desejada ? sincroniaDesejada : null;
  // A música antiga segue até a hora da nova (quem pulou a animação espera junto com os outros).
  sairFaixas(ctx, sincronia ? ctx.currentTime + segundosAte(sincronia.desde) : ctx.currentTime);
  tocando = desejada;
  if (desejada) iniciarFaixa(ctx, desejada, sincronia);
}

/** A trilha segue a estação da mesa. Pedir a que já toca não faz nada. */
export function tocarMusicaDaEstacao(estacao: Estacao, sincronia?: SincroniaDaMusica): void {
  desejada = estacao;
  sincroniaDesejada = sincronia ?? null;
  aplicar();
}

/** Para a música com um fade curto (a mesa saiu da tela, fim da partida). */
export function pararMusica(): void {
  desejada = null;
  aplicar();
}
