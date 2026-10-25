// Efeitos sonoros curtos do jogo, quase todos sintetizados (cada um é uma receita pequena sobre `tom` e `rajada`); a
// sirene da Cadeia é uma gravação, com a receita sintetizada de reserva se o arquivo não carregar.
import { contextoAudivel, rajada, saidaDeEfeitos, tom } from './motor';

export type Efeito =
  | 'dados' | 'pulo' | 'carta_voa' | 'carta'
  | 'moeda' | 'pagar' | 'salario' | 'comprar' | 'construir' | 'vender' | 'incorporar'
  | 'cadeia' | 'liberdade' | 'falencia' | 'vitoria' | 'derrota'
  | 'proposta' | 'troca' | 'erro' | 'sua_vez'
  | 'roleta_tique' | 'roleta_fim' | 'estacao' | 'trovao' | 'fogos';

type Receita = (ctx: AudioContext, t: number) => void;

/** Variação pequena de altura para o mesmo som não soar como máquina (ex.: cada pulo do peão). */
const variar = (base: number, quanto = 0.06): number => base * (1 + (Math.random() * 2 - 1) * quanto);

/** "Ding" de moeda: dois parciais agudos que decaem rápido. */
function ding(ctx: AudioContext, t: number, frequencia: number, volume = 0.12): void {
  tom(ctx, t, frequencia, 0.35, { tipo: 'sine', volume, ataque: 0.003 });
  tom(ctx, t, frequencia * 2.76, 0.12, { tipo: 'sine', volume: volume * 0.35, ataque: 0.002 });
}

/** Batida grave de impacto: seno que cai de altura mais um estalo de ruído. */
function batida(ctx: AudioContext, t: number, de: number, ate: number, volume = 0.3, duracao = 0.16): void {
  tom(ctx, t, de, duracao, { tipo: 'sine', volume, ate, ataque: 0.002 });
  rajada(ctx, t, 0.05, { filtro: 'lowpass', frequencia: 1800, volume: volume * 0.5 });
}

/** Gravações dos efeitos que usam arquivo (em `public/musica/`), decodificadas uma vez. */
const GRAVACOES: Partial<Record<Efeito, { url: string; ganho: number }>> = {
  cadeia: { url: '/musica/sirene.mp3', ganho: 0.6 },
};
const buffersDasGravacoes = new Map<string, Promise<AudioBuffer>>();

function carregarGravacao(ctx: AudioContext, url: string): Promise<AudioBuffer> {
  let buffer = buffersDasGravacoes.get(url);
  if (!buffer) {
    buffer = fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`som não encontrado: ${url}`))))
      .then((dados) => ctx.decodeAudioData(dados));
    buffersDasGravacoes.set(url, buffer);
    // Falhou: a próxima vez baixa de novo.
    buffer.catch(() => buffersDasGravacoes.delete(url));
  }
  return buffer;
}

/** Toca a gravação do efeito; se ela não carregar, toca a receita sintetizada. */
function tocarGravacao(ctx: AudioContext, efeito: Efeito, gravacao: { url: string; ganho: number }, t: number): void {
  carregarGravacao(ctx, gravacao.url).then(
    (buffer) => {
      const destino = saidaDeEfeitos();
      if (!destino) return;
      const fonte = ctx.createBufferSource();
      const nivel = ctx.createGain();
      fonte.buffer = buffer;
      nivel.gain.value = gravacao.ganho;
      fonte.connect(nivel).connect(destino);
      // Se o arquivo chegou depois da hora, começa do ponto em que já estaria (junto com os outros aparelhos).
      const agora = ctx.currentTime;
      fonte.start(Math.max(t, agora), Math.max(0, agora - t));
    },
    () => RECEITAS[efeito](ctx, Math.max(t, ctx.currentTime)),
  );
}

const RECEITAS: Record<Efeito, Receita> = {
  // Dados chacoalhando no copo e batendo na mesa: cliques cada vez mais espaçados e duas batidas secas no fim.
  dados(ctx, t) {
    let atraso = 0;
    for (let i = 0; i < 9; i++) {
      rajada(ctx, t + atraso, 0.04, { filtro: 'bandpass', frequencia: variar(2200, 0.3), q: 3, volume: 0.34 - i * 0.02 });
      atraso += 0.045 + i * 0.012;
    }
    batida(ctx, t + atraso + 0.02, 180, 90, 0.22, 0.1);
    batida(ctx, t + atraso + 0.16, 150, 80, 0.18, 0.1);
  },
  pulo(ctx, t) {
    tom(ctx, t, variar(300), 0.09, { tipo: 'sine', volume: 0.1, ate: variar(150), ataque: 0.004 });
  },
  // Carta saindo do monte: um "swish" de ar passando.
  carta_voa(ctx, t) {
    rajada(ctx, t, 0.28, { filtro: 'bandpass', frequencia: 600, ate: 3200, q: 1.4, volume: 0.13, ataque: 0.06 });
  },
  carta(ctx, t) {
    tom(ctx, t, 523, 0.14, { volume: 0.12 });
    tom(ctx, t + 0.09, 784, 0.28, { volume: 0.12 });
    ding(ctx, t + 0.09, 1568, 0.05);
  },
  moeda(ctx, t) {
    ding(ctx, t, 1319);
    ding(ctx, t + 0.07, 1760);
  },
  // Dinheiro saindo: duas notas descendo, sem brilho.
  pagar(ctx, t) {
    tom(ctx, t, 520, 0.12, { tipo: 'triangle', volume: 0.13, ate: 440 });
    tom(ctx, t + 0.1, 380, 0.22, { tipo: 'triangle', volume: 0.13, ate: 300 });
  },
  // Caixa registradora: gaveta abrindo e o "cha-ching".
  salario(ctx, t) {
    rajada(ctx, t, 0.06, { filtro: 'highpass', frequencia: 3000, volume: 0.14 });
    ding(ctx, t + 0.06, 1568, 0.14);
    ding(ctx, t + 0.17, 2093, 0.14);
    ding(ctx, t + 0.3, 2637, 0.1);
  },
  comprar(ctx, t) {
    [523, 659, 784].forEach((f, i) => tom(ctx, t + i * 0.08, f, 0.2, { volume: 0.13 }));
    ding(ctx, t + 0.24, 1568, 0.12);
    ding(ctx, t + 0.32, 2093, 0.1);
  },
  // Duas marteladas e a casinha brotando com um "boing".
  construir(ctx, t) {
    batida(ctx, t, 240, 110, 0.3, 0.12);
    batida(ctx, t + 0.17, 260, 120, 0.3, 0.12);
    tom(ctx, t + 0.4, 280, 0.28, { tipo: 'sine', volume: 0.16, ate: 760, ataque: 0.01 });
    tom(ctx, t + 0.62, 660, 0.18, { tipo: 'triangle', volume: 0.1, ate: 520 });
  },
  vender(ctx, t) {
    batida(ctx, t, 200, 90, 0.2, 0.1);
    ding(ctx, t + 0.12, 1175, 0.12);
    ding(ctx, t + 0.2, 1568, 0.12);
    ding(ctx, t + 0.28, 1976, 0.1);
  },
  // Compra forçada: acorde grave e ameaçador.
  incorporar(ctx, t) {
    tom(ctx, t, 110, 0.7, { tipo: 'sawtooth', volume: 0.12, filtro: 700, ataque: 0.05 });
    tom(ctx, t, 131, 0.7, { tipo: 'sawtooth', volume: 0.1, filtro: 700, ataque: 0.05 });
    tom(ctx, t + 0.25, 98, 0.6, { tipo: 'sawtooth', volume: 0.12, filtro: 600, ataque: 0.04 });
    batida(ctx, t + 0.25, 120, 50, 0.3, 0.25);
  },
  // Reserva da sirene gravada: a porta bate e o "uóóó-uóóó" sobe e desce duas vezes, como a sirene americana de polícia.
  cadeia(ctx, t) {
    batida(ctx, t, 140, 55, 0.35, 0.25);
    const CICLO = 0.55;
    for (let i = 0; i < 3; i++) {
      const inicio = t + 0.15 + i * CICLO;
      tom(ctx, inicio, 620, CICLO / 2, { tipo: 'sawtooth', volume: 0.1, ate: 1180, filtro: 2600, ataque: 0.04 });
      tom(ctx, inicio + CICLO / 2, 1180, CICLO / 2, { tipo: 'sawtooth', volume: 0.1, ate: 620, filtro: 2600, ataque: 0.01 });
    }
  },
  liberdade(ctx, t) {
    [392, 523, 659, 784].forEach((f, i) => tom(ctx, t + i * 0.09, f, 0.22, { tipo: 'triangle', volume: 0.14 }));
    ding(ctx, t + 0.36, 1568, 0.1);
  },
  // Trombone triste: quatro notas descendo, a última com vibrato.
  falencia(ctx, t) {
    const notas: [number, number, number][] = [[294, 0, 0.35], [277, 0.4, 0.35], [262, 0.8, 0.35], [247, 1.2, 1.1]];
    for (const [f, atraso, dur] of notas) {
      tom(ctx, t + atraso, f, dur, { tipo: 'sawtooth', volume: 0.13, filtro: 900, ataque: 0.04 });
      tom(ctx, t + atraso, f * 1.005, dur, { tipo: 'sawtooth', volume: 0.08, filtro: 900, ataque: 0.04 });
    }
    tom(ctx, t + 1.2, 247, 1.1, { tipo: 'sine', volume: 0.06, ate: 220 });
  },
  vitoria(ctx, t) {
    const fanfarra: [number, number, number][] = [[523, 0, 0.16], [523, 0.16, 0.16], [523, 0.32, 0.16], [659, 0.48, 0.3], [784, 0.8, 0.22], [1047, 1.05, 0.9]];
    for (const [f, atraso, dur] of fanfarra) {
      tom(ctx, t + atraso, f, dur, { tipo: 'square', volume: 0.09, filtro: 3200 });
      tom(ctx, t + atraso, f / 2, dur, { tipo: 'triangle', volume: 0.12 });
    }
    ding(ctx, t + 1.05, 2093, 0.12);
    ding(ctx, t + 1.2, 2637, 0.1);
  },
  derrota(ctx, t) {
    [392, 330, 262].forEach((f, i) => tom(ctx, t + i * 0.28, f, 0.4, { tipo: 'triangle', volume: 0.13, filtro: 1200 }));
  },
  proposta(ctx, t) {
    tom(ctx, t, 880, 0.14, { tipo: 'sine', volume: 0.12 });
    tom(ctx, t + 0.16, 1175, 0.3, { tipo: 'sine', volume: 0.12 });
  },
  // Aperto de mão fechado: acorde maior curto e brilhante.
  troca(ctx, t) {
    [523, 659, 784].forEach((f) => tom(ctx, t, f, 0.45, { tipo: 'triangle', volume: 0.1 }));
    ding(ctx, t + 0.05, 2093, 0.08);
  },
  erro(ctx, t) {
    tom(ctx, t, 190, 0.22, { tipo: 'sawtooth', volume: 0.13, filtro: 800, ate: 140 });
  },
  sua_vez(ctx, t) {
    tom(ctx, t, 660, 0.18, { volume: 0.18 });
    tom(ctx, t + 0.14, 880, 0.18, { volume: 0.18 });
    tom(ctx, t + 0.28, 1175, 0.32, { volume: 0.18 });
  },
  roleta_tique(ctx, t) {
    tom(ctx, t, 900, 0.03, { tipo: 'square', volume: 0.08 });
  },
  roleta_fim(ctx, t) {
    [523, 659, 784].forEach((f, i) => tom(ctx, t + i * 0.12, f, i === 2 ? 0.3 : 0.15, { volume: 0.18 }));
    ding(ctx, t + 0.24, 1568, 0.08);
  },
  // Troca de estação: vento varrendo a mesa e três notas subindo.
  estacao(ctx, t) {
    rajada(ctx, t, 1.4, { filtro: 'bandpass', frequencia: 300, ate: 2400, q: 0.9, volume: 0.16, ataque: 0.5 });
    [392, 587, 880].forEach((f, i) => tom(ctx, t + 0.15 + i * 0.15, f, i === 2 ? 0.5 : 0.22, { volume: 0.12 }));
  },
  trovao(ctx, t) {
    rajada(ctx, t, 1.6, { filtro: 'lowpass', frequencia: 320, volume: 0.5, ataque: 0.02 });
    rajada(ctx, t + 0.25, 1.2, { filtro: 'lowpass', frequencia: 180, volume: 0.35, ataque: 0.1 });
  },
  fogos(ctx, t) {
    rajada(ctx, t, 0.35, { filtro: 'lowpass', frequencia: 2400, volume: 0.18 });
    tom(ctx, t, 420, 0.3, { tipo: 'sine', volume: 0.05, ate: 900 });
  },
};

/** Som que já devia ter tocado há mais que isto (aparelho atrasado, aba que estava escondida) não toca mais. */
const ATRASO_MAXIMO = 1.5;

/**
 * Toca um efeito agora ou daqui a `daquiA` segundos (os sons de uma jogada são agendados todos de uma vez, na linha do
 * tempo do servidor). Sem áudio destravado ou com o som desligado, não faz nada.
 */
export function tocarEfeito(efeito: Efeito, daquiA = 0): void {
  if (daquiA < -ATRASO_MAXIMO) return;
  try {
    const ctx = contextoAudivel();
    if (!ctx) return;
    const t = ctx.currentTime + Math.max(0, daquiA);
    const gravacao = GRAVACOES[efeito];
    if (gravacao) tocarGravacao(ctx, efeito, gravacao, t);
    else RECEITAS[efeito](ctx, t);
  } catch {
    /* som é enfeite: nunca derruba o jogo */
  }
}
