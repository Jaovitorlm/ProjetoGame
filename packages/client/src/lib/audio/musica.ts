// Música por estação: um sequenciador que agenda as notas (geradas em `teoria.ts`) com um pouco de antecedência,
// toca cada estação em loop e faz crossfade ao trocar. A maioria é sintetizada por código; as estações listadas em
// ARQUIVOS_DE_MUSICA tocam uma gravação (loop com fade cruzado).
import type { Estacao } from '@bi/shared';
import { aoDestravarAudio, contextoAudivel, contextoDoAmbiente, corda, rajada, saidaDaMusica, tom } from './motor';
import {
  COMPASSOS_POR_VOLTA, ESTILOS, PASSOS_POR_COMPASSO, frequenciaDaNota, gerarVolta, segundosPorPasso,
  type Compasso, type EstacaoMusical, type Estilo, type NotaAgendada,
} from './teoria';
import { embaralharFaixas, envelopeDaVolta, proximoInicioDoLoop, sorteioComSemente } from './loopDeArquivo';

const SEGUNDOS_DO_CROSSFADE = 2.5;
/** Fade de entrada das músicas que chegam depois de um atraso. */
const SEGUNDOS_DA_ENTRADA_LENTA = 3;
const ANTECEDENCIA = 0.6;
const INTERVALO_DO_RELOGIO_MS = 100;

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
let sementeDesejada: number | null = null;
/** A faixa que abriu a última entrada de cada estação de gravações, para a próxima abrir com outra. */
const ultimaAbertura = new Map<EstacaoMusical, string>();
const buffersDeArquivo = new Map<string, Promise<AudioBuffer>>();

interface Faixa {
  trilha: EstacaoMusical;
  estilo: Estilo;
  volta: Compasso[];
  saida: GainNode;
  compasso: number;
  passo: number;
  proximo: number;
  /** Quando o crossfade de saída termina: depois disso a faixa é descartada. */
  fimEm: number | null;
  /**
   * Faixa gravada: as músicas da lista (`buffer` nulo até decodificar), qual toca em seguida, quando ela entra e o que
   * está tocando (para parar ao descartar).
   */
  arquivo?: {
    ganho: number;
    lista: { url: string; buffer: AudioBuffer | null }[];
    indice: number;
    proximoInicio: number | null;
    tocou: boolean;
    fontes: AudioBufferSourceNode[];
  };
}

const voltas = new Map<EstacaoMusical, Compasso[]>();
let faixas: Faixa[] = [];
let relogio: ReturnType<typeof setInterval> | null = null;
let desejada: EstacaoMusical | null = null;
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

function agendarPasso(ctx: AudioContext, faixa: Faixa): void {
  const duracaoDoPasso = segundosPorPasso(faixa.estilo);
  const instrumentos = INSTRUMENTOS[faixa.trilha];
  for (const nota of faixa.volta[faixa.compasso]!) {
    if (nota.passo === faixa.passo) instrumentos[nota.voz](ctx, faixa.proximo, nota, duracaoDoPasso, faixa.saida);
  }
  bateria(ctx, faixa.proximo, faixa.estilo, faixa.passo, faixa.saida);
  faixa.proximo += duracaoDoPasso;
  faixa.passo++;
  if (faixa.passo >= PASSOS_POR_COMPASSO) {
    faixa.passo = 0;
    faixa.compasso = (faixa.compasso + 1) % COMPASSOS_POR_VOLTA;
  }
}

function tique(): void {
  const ctx = contextoAudivel();
  if (!ctx) {
    // Mudo: nada é agendado, e a faixa recomeça do "agora" quando o som voltar (sem notas atrasadas de uma vez).
    const base = contextoDoAmbiente();
    if (base) for (const f of faixas) f.proximo = Math.max(f.proximo, base.currentTime + 0.1);
    return;
  }
  const agora = ctx.currentTime;
  // Com a página escondida o navegador atrasa os relógios: melhor deixar a música parada que tocar picotada.
  const escondida = typeof document !== 'undefined' && document.hidden;
  for (const faixa of faixas) {
    if (faixa.arquivo) {
      agendarArquivo(ctx, faixa, agora);
      continue;
    }
    if (escondida) {
      faixa.proximo = Math.max(faixa.proximo, agora + 0.1);
      continue;
    }
    if (faixa.proximo < agora - 0.5) faixa.proximo = agora + 0.05;
    while (faixa.proximo < agora + ANTECEDENCIA) agendarPasso(ctx, faixa);
  }
  const vivas = faixas.filter((f) => f.fimEm === null || f.fimEm > agora);
  for (const f of faixas) {
    if (vivas.includes(f)) continue;
    f.saida.disconnect();
    for (const fonte of f.arquivo?.fontes ?? []) {
      try {
        fonte.stop();
      } catch {
        /* já terminou */
      }
    }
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

/** Agenda as voltas do arquivo com antecedência; cada uma entra por fade cruzado sobre o fim da anterior. */
function agendarArquivo(ctx: AudioContext, faixa: Faixa, agora: number): void {
  const a = faixa.arquivo!;
  if (a.proximoInicio === null) return;
  if (a.proximoInicio < agora - 0.5) a.proximoInicio = agora + 0.05;
  while (a.proximoInicio < agora + ANTECEDENCIA) {
    const buffer = a.lista[a.indice % a.lista.length]!.buffer;
    // A próxima música ainda está baixando: espera (a atual já foi agendada até o fim).
    if (!buffer) return;
    const inicio = a.proximoInicio;
    const duracao = buffer.duration;
    const env = envelopeDaVolta(duracao, !a.tocou);
    const fonte = ctx.createBufferSource();
    const g = ctx.createGain();
    fonte.buffer = buffer;
    if (env.entrada > 0) {
      g.gain.setValueAtTime(0.0001, inicio);
      g.gain.linearRampToValueAtTime(a.ganho, inicio + env.entrada);
    } else {
      g.gain.setValueAtTime(a.ganho, inicio);
    }
    if (env.saida > 0) {
      g.gain.setValueAtTime(a.ganho, inicio + env.saidaEm);
      g.gain.linearRampToValueAtTime(0.0001, inicio + duracao);
    }
    fonte.connect(g).connect(faixa.saida);
    fonte.start(inicio);
    a.fontes = [...a.fontes.slice(-2), fonte];
    a.tocou = true;
    a.proximoInicio = proximoInicioDoLoop(inicio, duracao);
    a.indice++;
  }
}

function criarSaidaDaFaixa(ctx: AudioContext, atraso = 0): GainNode | null {
  const destino = saidaDaMusica();
  if (!destino) return null;
  const saida = ctx.createGain();
  const agora = ctx.currentTime;
  saida.gain.setValueAtTime(0.0001, agora);
  saida.gain.setValueAtTime(0.0001, agora + atraso);
  saida.gain.linearRampToValueAtTime(1, agora + atraso + (atraso > 0 ? SEGUNDOS_DA_ENTRADA_LENTA : SEGUNDOS_DO_CROSSFADE));
  saida.connect(destino);
  return saida;
}

function iniciarFaixaSintetica(ctx: AudioContext, trilha: EstacaoMusical): void {
  const saida = criarSaidaDaFaixa(ctx);
  if (!saida) return;
  const estilo = ESTILOS[trilha];
  let volta = voltas.get(trilha);
  if (!volta) {
    volta = gerarVolta(estilo);
    voltas.set(trilha, volta);
  }
  faixas.push({ trilha, estilo, volta, saida, compasso: 0, passo: 0, proximo: ctx.currentTime + 0.1, fimEm: null });
  garantirRelogio();
}

function iniciarFaixa(ctx: AudioContext, trilha: EstacaoMusical): void {
  const gravada = ARQUIVOS_DE_MUSICA[trilha];
  if (!gravada) {
    iniciarFaixaSintetica(ctx, trilha);
    return;
  }
  const saida = criarSaidaDaFaixa(ctx, gravada.atraso ?? 0);
  if (!saida) return;
  const urls = embaralharFaixas(gravada.urls, ultimaAbertura.get(trilha), sementeDesejada === null ? undefined : sorteioComSemente(sementeDesejada));
  ultimaAbertura.set(trilha, urls[0]!);
  const arquivo: NonNullable<Faixa['arquivo']> = {
    ganho: gravada.ganho,
    lista: urls.map((url) => ({ url, buffer: null })),
    indice: 0,
    proximoInicio: null,
    tocou: false,
    fontes: [],
  };
  const faixa: Faixa = { trilha, estilo: ESTILOS[trilha], volta: [], saida, compasso: 0, passo: 0, proximo: 0, fimEm: null, arquivo };
  faixas.push(faixa);
  garantirRelogio();
  const viva = () => faixas.includes(faixa) && faixa.fimEm === null;
  const semArquivos = () => {
    // Nenhuma gravação carregou: a trilha sintetizada segura a estação, se ela tiver uma.
    faixas = faixas.filter((f) => f !== faixa);
    faixa.saida.disconnect();
    if (!SEM_MUSICA.has(trilha)) iniciarFaixaSintetica(ctx, trilha);
  };
  // A que abre a estação carrega primeiro e as outras vêm atrás, para a música começar logo.
  const ordem = arquivo.lista.map((_, k) => arquivo.lista[(arquivo.indice + k) % arquivo.lista.length]!);
  void (async () => {
    for (const item of ordem) {
      try {
        item.buffer = await carregarArquivo(ctx, item.url);
      } catch {
        // Música que não carrega sai da lista; o índice continua apontando para a mesma posição relativa.
        const posicao = arquivo.lista.indexOf(item);
        arquivo.lista.splice(posicao, 1);
        if (posicao < arquivo.indice) arquivo.indice--;
      }
      if (!viva()) return;
      if (arquivo.proximoInicio === null && item.buffer) arquivo.proximoInicio = ctx.currentTime + 0.05 + (gravada.atraso ?? 0);
    }
    if (arquivo.lista.length === 0) semArquivos();
  })();
}

function sairFaixas(ctx: AudioContext): void {
  const agora = ctx.currentTime;
  for (const f of faixas) {
    if (f.fimEm !== null) continue;
    f.saida.gain.cancelScheduledValues(agora);
    f.saida.gain.setValueAtTime(f.saida.gain.value, agora);
    f.saida.gain.linearRampToValueAtTime(0.0001, agora + SEGUNDOS_DO_CROSSFADE);
    f.fimEm = agora + SEGUNDOS_DO_CROSSFADE + 0.2;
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
  sairFaixas(ctx);
  tocando = desejada;
  if (desejada) iniciarFaixa(ctx, desejada);
}

/** A trilha segue a estação da mesa. Pedir a que já toca não faz nada. */
export function tocarMusicaDaEstacao(estacao: Estacao, semente?: number): void {
  desejada = estacao;
  // A semente vem do servidor: todos os aparelhos sorteiam a mesma ordem de músicas.
  sementeDesejada = semente ?? null;
  aplicar();
}

/** Para a música com um fade curto (a mesa saiu da tela, fim da partida). */
export function pararMusica(): void {
  desejada = null;
  aplicar();
}
