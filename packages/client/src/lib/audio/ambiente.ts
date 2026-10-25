// Sons contínuos do clima (chuva e cigarras): nascem com o efeito da estação e o volume segue a intensidade dele,
// que sobe e desce na transição gradual de clima.
import { agoraNoServidor } from '../relogio';
import { bufferDeRuido, contextoDoAmbiente, saidaDeEfeitos } from './motor';
import { envelopeDaVolta, proximoInicioDoLoop } from './loopDeArquivo';

export interface Textura {
  /** Intensidade de 0 (sem som) a 1 (cheio), suavizada para não dar estalo. */
  intensidade(valor: number): void;
  parar(): void;
}

/** Quem monta a textura devolve o que precisa parar e pode registrar limpezas (timers) com `aoParar`. */
type Montagem = (ctx: AudioContext, entrada: AudioBufferSourceNode, saida: GainNode, aoParar: (limpar: () => void) => void) => AudioScheduledSourceNode[];

function criarTextura(volumeCheio: number, montar: Montagem): Textura | null {
  try {
    const ctx = contextoDoAmbiente();
    const buffer = bufferDeRuido();
    const destino = saidaDeEfeitos();
    if (!ctx || !buffer || !destino) return null;
    const fonte = ctx.createBufferSource();
    const nivel = ctx.createGain();
    fonte.buffer = buffer;
    fonte.loop = true;
    // Começa sem som: o volume sobe com a intensidade do efeito.
    nivel.gain.value = 0;
    nivel.connect(destino);
    const limpezas: (() => void)[] = [];
    const extras = montar(ctx, fonte, nivel, (limpar) => limpezas.push(limpar));
    fonte.start();
    return {
      intensidade(valor) {
        nivel.gain.setTargetAtTime(volumeCheio * Math.min(1, Math.max(0, valor)), ctx.currentTime, 0.12);
      },
      parar() {
        for (const limpar of limpezas) limpar();
        try {
          fonte.stop();
          for (const e of extras) e.stop();
        } catch {
          /* já parada */
        }
        nivel.disconnect();
      },
    };
  } catch {
    return null;
  }
}

/** Chuva constante: ruído filtrado em torno de 1,8 kHz. */
function montarChuva(): Textura | null {
  return criarTextura(0.05, (ctx, fonte, saida) => {
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.value = 1800;
    fonte.connect(filtro).connect(saida);
    return [];
  });
}

/**
 * Cigarras do tempo seco: três vozes de ruído agudo e estreito, cada uma pulsando num ritmo rápido diferente e
 * engrossando e sumindo no próprio tempo (como cantos de cigarras diferentes), então o som nunca fica um zumbido contínuo.
 */
function montarCigarras(): Textura | null {
  const vozes = [
    { frequencia: 4300, pulso: 31, ciclo: 0.11 },
    { frequencia: 5100, pulso: 37, ciclo: 0.17 },
    { frequencia: 6000, pulso: 43, ciclo: 0.23 },
  ];
  return criarTextura(0.018, (ctx, fonte, saida) => {
    const osciladores: AudioScheduledSourceNode[] = [];
    for (const voz of vozes) {
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'bandpass';
      filtro.frequency.value = voz.frequencia;
      filtro.Q.value = 14;
      const nivel = ctx.createGain();
      nivel.gain.value = 0.3;
      const rapido = ctx.createOscillator();
      rapido.frequency.value = voz.pulso;
      const profundidadeRapida = ctx.createGain();
      profundidadeRapida.gain.value = 0.3;
      const lento = ctx.createOscillator();
      lento.frequency.value = voz.ciclo;
      const profundidadeLenta = ctx.createGain();
      profundidadeLenta.gain.value = 0.3;
      rapido.connect(profundidadeRapida).connect(nivel.gain);
      lento.connect(profundidadeLenta).connect(nivel.gain);
      rapido.start();
      lento.start();
      fonte.connect(filtro).connect(nivel).connect(saida);
      osciladores.push(rapido, lento);
    }
    return osciladores;
  });
}

/** Um grito de plateia ("uhuu!"): quatro vozes de dente de serra que sobem de altura juntas, passadas por um filtro de vogal. */
function gritar(ctx: AudioContext, saida: AudioNode): void {
  const t0 = ctx.currentTime;
  const base = 300 + Math.random() * 220;
  const duracao = 0.7 + Math.random() * 0.6;
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.setValueAtTime(700, t0);
  filtro.frequency.linearRampToValueAtTime(1500, t0 + duracao * 0.6);
  filtro.Q.value = 3;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(1.1, t0 + 0.12);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
  filtro.connect(g).connect(saida);
  for (let i = 0; i < 4; i++) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const f = base * (1 + (Math.random() - 0.5) * 0.12) * (i % 2 ? 1.5 : 1);
    osc.frequency.setValueAtTime(f, t0);
    osc.frequency.exponentialRampToValueAtTime(f * 1.28, t0 + duracao * 0.5);
    osc.connect(filtro);
    osc.start(t0);
    osc.stop(t0 + duracao + 0.05);
  }
}

/**
 * Plateia do show: murmúrio de muita gente (ruído passado por três filtros de vogal que oscilam devagar), palmas
 * (ruído agudo picotado por osciladores rápidos) e, de tempos em tempos, um grito de empolgação.
 */
function montarPlateiaSintetica(): Textura | null {
  return criarTextura(0.16, (ctx, fonte, saida, aoParar) => {
    const nos: AudioScheduledSourceNode[] = [];
    const murmurio = ctx.createGain();
    murmurio.gain.value = 0.55;
    for (const [frequencia, ganho] of [[450, 1], [1300, 0.6], [2600, 0.3]] as const) {
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'bandpass';
      filtro.frequency.value = frequencia;
      filtro.Q.value = 1.3;
      const g = ctx.createGain();
      g.gain.value = ganho;
      fonte.connect(filtro).connect(g).connect(murmurio);
    }
    murmurio.connect(saida);
    const modular = (alvo: AudioParam, frequencia: number, profundidade: number, tipo: OscillatorType = 'sine') => {
      const osc = ctx.createOscillator();
      osc.type = tipo;
      osc.frequency.value = frequencia;
      const p = ctx.createGain();
      p.gain.value = profundidade;
      osc.connect(p).connect(alvo);
      osc.start();
      nos.push(osc);
    };
    // O murmúrio sobe e desce como uma multidão que se anima e se acalma.
    modular(murmurio.gain, 0.13, 0.22);
    modular(murmurio.gain, 0.37, 0.12);

    const palmas = ctx.createGain();
    palmas.gain.value = 0.1;
    const agudo = ctx.createBiquadFilter();
    agudo.type = 'highpass';
    agudo.frequency.value = 2200;
    fonte.connect(agudo).connect(palmas).connect(saida);
    for (const f of [9.3, 13.1, 17.7, 23.9]) modular(palmas.gain, f, 0.05, 'sawtooth');
    modular(palmas.gain, 0.09, 0.07);

    let timer: ReturnType<typeof setTimeout> | null = null;
    const proximoGrito = () => {
      timer = setTimeout(() => {
        gritar(ctx, saida);
        proximoGrito();
      }, 3500 + Math.random() * 5000);
    };
    proximoGrito();
    aoParar(() => {
      if (timer) clearTimeout(timer);
    });
    return nos;
  });
}

const URL_DA_PLATEIA = '/musica/plateia.mp3';
const VOLUME_DA_PLATEIA = 0.12;
/** Constante de tempo do volume da plateia: ela entra (e sai) aos poucos, uns 6 s para chegar quase no cheio. */
const SUAVIDADE_DA_PLATEIA = 2.5;
/** A plateia fica no volume cheio por este tempo e depois desce até `VOLUME_CALMO` (fração do cheio) em `SEGUNDOS_PARA_ACALMAR`. */
const SEGUNDOS_ATE_ACALMAR = 5;
const SEGUNDOS_PARA_ACALMAR = 8;
const VOLUME_CALMO = 0.5;
/** Descendo, o volume segue mais rápido, para acompanhar a saída da música. */
const SUAVIDADE_DA_SAIDA = 0.6;
/** Quanto tempo a plateia leva para sumir depois de `parar`: o mesmo da saída da música (fade de 2,5 s), com folga. */
const SAIDA_DA_PLATEIA_MS = 2700;
let plateiaGravada: Promise<AudioBuffer> | null = null;

function carregarPlateia(ctx: AudioContext): Promise<AudioBuffer> {
  if (!plateiaGravada) {
    plateiaGravada = fetch(URL_DA_PLATEIA)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('plateia não encontrada'))))
      .then((dados) => ctx.decodeAudioData(dados));
    // Falhou: a próxima plateia tenta baixar de novo.
    plateiaGravada.catch(() => (plateiaGravada = null));
  }
  return plateiaGravada;
}

/**
 * Plateia gravada (aplausos e gritos de multidão) em loop, com fade cruzado entre as voltas. Se o arquivo faltar,
 * a plateia sintetizada assume.
 */
function montarPlateia(): Textura | null {
  try {
    const ctx = contextoDoAmbiente();
    const destino = saidaDeEfeitos();
    if (!ctx || !destino) return null;
    // `calma` baixa a plateia até metade depois dos primeiros segundos: ela não fica gritando a música inteira.
    // Fica num nó à parte para não brigar com a automação de volume da intensidade.
    const calma = ctx.createGain();
    const inicio = ctx.currentTime;
    calma.gain.setValueAtTime(1, inicio + SEGUNDOS_ATE_ACALMAR);
    calma.gain.linearRampToValueAtTime(VOLUME_CALMO, inicio + SEGUNDOS_ATE_ACALMAR + SEGUNDOS_PARA_ACALMAR);
    calma.connect(destino);
    const nivel = ctx.createGain();
    nivel.gain.value = 0;
    nivel.connect(calma);
    let ultima = 0;
    let parada = false;
    let proximoInicio = 0;
    let primeira = true;
    let timer: ReturnType<typeof setInterval> | null = null;
    let reserva: Textura | null = null;
    const fontes: AudioBufferSourceNode[] = [];

    // As voltas seguem uma grade no relógio do servidor: a plateia grita e aplaude junto em todos os celulares da sala.
    const voltaDaGrade = (periodo: number) => ctx.currentTime - ((agoraNoServidor() / 1000) % periodo);
    const pararFontes = () => {
      for (const f of fontes.splice(0)) {
        try {
          f.stop();
        } catch {
          /* já terminou */
        }
      }
    };
    const agendar = (buffer: AudioBuffer) => {
      if (parada) return;
      const agora = ctx.currentTime;
      const periodo = proximoInicioDoLoop(0, buffer.duration);
      // Tela bloqueada ou aba escondida tiram o AudioContext do relógio: volta para a grade.
      const desvio = (((proximoInicio - voltaDaGrade(periodo)) % periodo) + periodo) % periodo;
      if (Math.min(desvio, periodo - desvio) > 0.3) {
        pararFontes();
        proximoInicio = voltaDaGrade(periodo);
      }
      while (proximoInicio < agora + 3) {
        const teorico = proximoInicio;
        const inicio = Math.max(teorico, agora + 0.05);
        const deslocamento = inicio - teorico;
        proximoInicio = proximoInicioDoLoop(teorico, buffer.duration);
        if (deslocamento > buffer.duration - 0.5) continue;
        const env = envelopeDaVolta(buffer.duration, primeira);
        const fonte = ctx.createBufferSource();
        const g = ctx.createGain();
        fonte.buffer = buffer;
        const entrada = deslocamento > 0 ? 0.4 : env.entrada;
        g.gain.setValueAtTime(entrada > 0 ? 0.0001 : 1, inicio);
        if (entrada > 0) g.gain.linearRampToValueAtTime(1, inicio + entrada);
        if (env.saida > 0 && teorico + env.saidaEm > inicio + entrada) {
          g.gain.setValueAtTime(1, teorico + env.saidaEm);
          g.gain.linearRampToValueAtTime(0.0001, teorico + buffer.duration);
        }
        fonte.connect(g).connect(nivel);
        fonte.start(inicio, deslocamento);
        fontes.push(fonte);
        if (fontes.length > 4) fontes.shift();
        primeira = false;
      }
    };

    carregarPlateia(ctx).then(
      (buffer) => {
        if (parada) return;
        proximoInicio = voltaDaGrade(proximoInicioDoLoop(0, buffer.duration));
        agendar(buffer);
        timer = setInterval(() => agendar(buffer), 1000);
      },
      () => {
        if (parada) return;
        reserva = montarPlateiaSintetica();
        reserva?.intensidade(ultima);
      },
    );

    return {
      intensidade(valor) {
        const anterior = ultima;
        ultima = Math.min(1, Math.max(0, valor));
        // Curva quadrática: durante a subida (e a descida) a plateia fica mais baixa que o volume linear, e só chega no cheio no fim.
        nivel.gain.setTargetAtTime(VOLUME_DA_PLATEIA * ultima * ultima, ctx.currentTime, ultima < anterior ? SUAVIDADE_DA_SAIDA : SUAVIDADE_DA_PLATEIA);
        reserva?.intensidade(ultima);
      },
      parar() {
        parada = true;
        if (timer) clearInterval(timer);
        reserva?.parar();
        // Sai aos poucos, como entrou: o volume desce e só depois as fontes são paradas.
        const agora = ctx.currentTime;
        nivel.gain.cancelScheduledValues(agora);
        nivel.gain.setValueAtTime(nivel.gain.value, agora);
        nivel.gain.linearRampToValueAtTime(0, agora + SAIDA_DA_PLATEIA_MS / 1000);
        setTimeout(() => {
          for (const f of fontes) {
            try {
              f.stop();
            } catch {
              /* já terminou */
            }
          }
          nivel.disconnect();
          calma.disconnect();
        }, SAIDA_DA_PLATEIA_MS);
      },
    };
  } catch {
    return null;
  }
}

/**
 * Textura que só nasce quando o áudio já está destravado: o efeito de clima costuma ser criado antes do primeiro toque
 * (iPhone), e sem isso ficaria mudo a estação inteira. O clima chama `intensidade` a cada quadro, então a nova tentativa
 * (no máximo duas por segundo) vem de graça.
 */
function quandoPuder(montar: () => Textura | null): Textura {
  let real: Textura | null = null;
  let ultima = 0;
  let ultimaTentativa = -Infinity;
  let parada = false;
  return {
    intensidade(valor) {
      ultima = valor;
      if (!real && !parada && performance.now() - ultimaTentativa > 500) {
        ultimaTentativa = performance.now();
        real = montar();
      }
      real?.intensidade(valor);
    },
    parar() {
      parada = true;
      real?.parar();
      real = null;
    },
  };
}

export const criarChuva = (): Textura => quandoPuder(montarChuva);
export const criarCigarras = (): Textura => quandoPuder(montarCigarras);
export const criarPlateia = (): Textura => quandoPuder(montarPlateia);
