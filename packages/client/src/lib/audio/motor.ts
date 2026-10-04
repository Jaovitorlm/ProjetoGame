// Motor de áudio: o AudioContext, as saídas (efeitos e música), os volumes lembrados neste aparelho e as peças de síntese
// (tom e ruído) que os efeitos, a música e o ambiente usam. Tudo é gerado por código, sem arquivos.
// No iPhone o áudio só toca depois de um toque do usuário: `destravarAudio` é chamado no primeiro toque.

const CHAVES = { mudo: 'bi.mudo', musica: 'bi.volumeMusica', efeitos: 'bi.volumeEfeitos' };

/** A música fica bem mais baixa que os efeitos no volume cheio: ela acompanha, não manda. */
const GANHO_DA_MUSICA = 0.55;

interface Cadeia {
  ctx: AudioContext;
  mestre: GainNode;
  efeitos: GainNode;
  musica: GainNode;
  abafo: GainNode;
}

let cadeia: Cadeia | null = null;
let mudo = lerMudo();
let volumeDaMusica = lerVolume(CHAVES.musica, 0.7);
let volumeDosEfeitos = lerVolume(CHAVES.efeitos, 1);
let ruido: AudioBuffer | null = null;
const aoDestravar = new Set<() => void>();

function lerMudo(): boolean {
  try {
    return localStorage.getItem(CHAVES.mudo) === 'sim';
  } catch {
    return false;
  }
}

function lerVolume(chave: string, padrao: number): number {
  try {
    const salvo = Number(localStorage.getItem(chave));
    return localStorage.getItem(chave) !== null && salvo >= 0 && salvo <= 1 ? salvo : padrao;
  } catch {
    return padrao;
  }
}

function gravar(chave: string, valor: string): void {
  try {
    localStorage.setItem(chave, valor);
  } catch {
    /* armazenamento bloqueado: vale só nesta sessão */
  }
}

function montar(): Cadeia | null {
  if (cadeia) return cadeia;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  const ctx = new AC();
  const mestre = ctx.createGain();
  const efeitos = ctx.createGain();
  const musica = ctx.createGain();
  const abafo = ctx.createGain();
  // O compressor segura os picos quando música, chuva e efeitos tocam juntos.
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.ratio.value = 4;
  efeitos.connect(mestre);
  musica.connect(abafo).connect(mestre);
  mestre.connect(compressor).connect(ctx.destination);
  cadeia = { ctx, mestre, efeitos, musica, abafo };
  aplicarVolumes(cadeia);
  return cadeia;
}

function aplicarVolumes(c: Cadeia): void {
  c.mestre.gain.setTargetAtTime(mudo ? 0 : 1, c.ctx.currentTime, 0.05);
  c.efeitos.gain.setTargetAtTime(volumeDosEfeitos, c.ctx.currentTime, 0.05);
  c.musica.gain.setTargetAtTime(volumeDaMusica * GANHO_DA_MUSICA, c.ctx.currentTime, 0.05);
}

export function estaMudo(): boolean {
  return mudo;
}

/** Liga ou desliga todos os sons do jogo (lembrado neste aparelho). */
export function definirMudo(valor: boolean): void {
  mudo = valor;
  gravar(CHAVES.mudo, valor ? 'sim' : 'nao');
  if (cadeia) aplicarVolumes(cadeia);
}

export function volumeDeMusica(): number {
  return volumeDaMusica;
}

export function volumeDeEfeitos(): number {
  return volumeDosEfeitos;
}

export function definirVolumeDeMusica(valor: number): void {
  volumeDaMusica = Math.min(1, Math.max(0, valor));
  gravar(CHAVES.musica, String(volumeDaMusica));
  if (cadeia) aplicarVolumes(cadeia);
}

export function definirVolumeDeEfeitos(valor: number): void {
  volumeDosEfeitos = Math.min(1, Math.max(0, valor));
  gravar(CHAVES.efeitos, String(volumeDosEfeitos));
  if (cadeia) aplicarVolumes(cadeia);
}

/** Quem precisa de áudio ligado (a música) registra aqui o que fazer assim que o primeiro toque destravar o contexto. */
export function aoDestravarAudio(acao: () => void): () => void {
  aoDestravar.add(acao);
  return () => aoDestravar.delete(acao);
}

/** WAV mudo de 0,1 s (8 kHz, 8 bits): tocado em loop num <audio>, faz o iOS tratar a página como mídia e ignorar o silencioso. */
function wavMudo(): string {
  const n = 800;
  const b = new Uint8Array(44 + n);
  const v = new DataView(b.buffer);
  const t = (o: number, x: string) => [...x].forEach((c, i) => b.set([c.charCodeAt(0)], o + i));
  t(0, 'RIFF'); v.setUint32(4, 36 + n, true); t(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  t(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
  let bin = '';
  for (const x of b) bin += String.fromCharCode(x);
  return `data:audio/wav;base64,${btoa(bin)}`;
}

let elementoMudo: HTMLAudioElement | null = null;

/** Verdadeiro quando o contexto existe e está tocando (no iPhone, só depois de um toque que o libere). */
export function audioDestravado(): boolean {
  return cadeia?.ctx.state === 'running';
}

export function destravarAudio(): void {
  try {
    // iOS 17+: sem isso o Web Audio obedece o botão de silencioso do iPhone e não sai som nenhum.
    const sessao = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (sessao) sessao.type = 'playing';
    if (!elementoMudo) {
      elementoMudo = new Audio(wavMudo());
      elementoMudo.loop = true;
      elementoMudo.setAttribute('playsinline', '');
    }
    if (elementoMudo.paused) void elementoMudo.play().catch(() => {});
    const c = montar();
    if (!c) return;
    // 'interrupted' é o estado do Safari depois de bloquear a tela ou trocar de app.
    if (c.ctx.state !== 'running') void c.ctx.resume();
    // Buffer silencioso: necessário no Safari para liberar o áudio.
    const fonte = c.ctx.createBufferSource();
    fonte.buffer = c.ctx.createBuffer(1, 1, 22050);
    fonte.connect(c.ctx.destination);
    fonte.start(0);
    for (const acao of aoDestravar) acao();
  } catch {
    /* sem áudio, tudo bem */
  }
}

/** O contexto, se o áudio já foi destravado e o jogador não silenciou (nada é agendado em silêncio). */
export function contextoAudivel(): AudioContext | null {
  if (!cadeia || mudo) return null;
  if (cadeia.ctx.state === 'suspended') void cadeia.ctx.resume();
  return cadeia.ctx;
}

/** O contexto mesmo mudo: o ambiente contínuo (chuva, cigarra) continua montado e só fica sem som. */
export function contextoDoAmbiente(): AudioContext | null {
  return cadeia?.ctx ?? null;
}

export function saidaDeEfeitos(): AudioNode | null {
  return cadeia?.efeitos ?? null;
}

export function saidaDaMusica(): AudioNode | null {
  return cadeia?.musica ?? null;
}

/** Baixa a música por um instante para um aviso ou efeito importante aparecer por cima. */
export function abafarMusica(segundos: number): void {
  if (!cadeia) return;
  const { ctx, abafo } = cadeia;
  const agora = ctx.currentTime;
  abafo.gain.cancelScheduledValues(agora);
  abafo.gain.setTargetAtTime(0.35, agora, 0.06);
  abafo.gain.setTargetAtTime(1, agora + segundos, 0.5);
}

export function bufferDeRuido(): AudioBuffer | null {
  const c = cadeia;
  if (!c) return null;
  if (!ruido) {
    ruido = c.ctx.createBuffer(1, c.ctx.sampleRate * 2, c.ctx.sampleRate);
    const dados = ruido.getChannelData(0);
    for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
  }
  return ruido;
}

export interface OpcoesDeTom {
  tipo?: OscillatorType;
  volume?: number;
  /** Tempo de subida do volume, em segundos. */
  ataque?: number;
  /** Frequência final: o tom desliza até ela durante a duração. */
  ate?: number;
  /** Filtro passa-baixa (Hz) para tirar o brilho. */
  filtro?: number;
  /** Sustenta o volume até perto do fim (pads) em vez de decair logo depois do ataque. */
  sustentar?: boolean;
  /** Desafina em centésimos de semitom (dois tons juntos dão corpo). */
  desafinar?: number;
  destino?: AudioNode;
}

/** Um tom com envelope. `inicio` é tempo absoluto do contexto (use `ctx.currentTime + atraso`). */
export function tom(ctx: AudioContext, inicio: number, frequencia: number, duracao: number, op: OpcoesDeTom = {}): void {
  const destino = op.destino ?? cadeia?.efeitos;
  if (!destino) return;
  const volume = op.volume ?? 0.18;
  const ataque = op.ataque ?? 0.012;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = op.tipo ?? 'triangle';
  osc.frequency.setValueAtTime(frequencia, inicio);
  if (op.ate) osc.frequency.exponentialRampToValueAtTime(op.ate, inicio + duracao);
  if (op.desafinar) osc.detune.value = op.desafinar;
  g.gain.setValueAtTime(0.0001, inicio);
  g.gain.linearRampToValueAtTime(volume, inicio + ataque);
  if (op.sustentar) {
    const solta = Math.min(0.5, duracao * 0.4);
    g.gain.setValueAtTime(volume, inicio + duracao - solta);
    g.gain.linearRampToValueAtTime(0.0001, inicio + duracao);
  } else {
    g.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);
  }
  let saida: AudioNode = osc;
  if (op.filtro) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = op.filtro;
    osc.connect(f);
    saida = f;
  }
  saida.connect(g).connect(destino);
  osc.start(inicio);
  osc.stop(inicio + duracao + 0.05);
}

export interface OpcoesDeRuido {
  filtro?: BiquadFilterType;
  frequencia?: number;
  /** Frequência final do filtro: o ruído varre de uma até a outra (vento, "swish"). */
  ate?: number;
  q?: number;
  volume?: number;
  ataque?: number;
  destino?: AudioNode;
}

/** Rajada de ruído filtrado com envelope (batida, trovão, estouro, chiado). */
export function rajada(ctx: AudioContext, inicio: number, duracao: number, op: OpcoesDeRuido = {}): void {
  const buffer = bufferDeRuido();
  const destino = op.destino ?? cadeia?.efeitos;
  if (!buffer || !destino) return;
  const volume = op.volume ?? 0.2;
  const ataque = op.ataque ?? 0.004;
  const fonte = ctx.createBufferSource();
  const filtro = ctx.createBiquadFilter();
  const g = ctx.createGain();
  fonte.buffer = buffer;
  filtro.type = op.filtro ?? 'lowpass';
  filtro.frequency.setValueAtTime(op.frequencia ?? 1000, inicio);
  if (op.ate) filtro.frequency.exponentialRampToValueAtTime(op.ate, inicio + duracao);
  filtro.Q.value = op.q ?? 0.7;
  g.gain.setValueAtTime(0.0001, inicio);
  g.gain.linearRampToValueAtTime(volume, inicio + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao);
  fonte.connect(filtro).connect(g).connect(destino);
  fonte.start(inicio, Math.random());
  fonte.stop(inicio + duracao + 0.05);
}

export interface OpcoesDeCorda {
  volume?: number;
  /** De 0 (nylon, som redondo) a 1 (aço, som brilhante). */
  brilho?: number;
  /** Quanto da energia sobra a cada volta da corda (perto de 1 = soa mais tempo). */
  sustentacao?: number;
  destino?: AudioNode;
}

const cordas = new Map<string, AudioBuffer>();

/** Corda dedilhada pelo algoritmo de Karplus-Strong (uma linha de atraso com filtro), com afinação fina por interpolação. */
function bufferDeCorda(ctx: AudioContext, frequencia: number, brilho: number, sustentacao: number, segundos: number): AudioBuffer {
  const chave = `${frequencia.toFixed(1)}|${brilho}|${sustentacao}|${segundos}`;
  const guardado = cordas.get(chave);
  if (guardado) return guardado;
  const taxa = ctx.sampleRate;
  const total = Math.ceil(taxa * segundos);
  const saida = new Float32Array(total);
  // O filtro de média atrasa meia amostra: a linha de atraso é menor que o período por isso.
  const atraso = taxa / frequencia - 0.5;
  const inteiro = Math.floor(atraso);
  const fracao = atraso - inteiro;
  // Excitação: ruído (sorteio fixo, para a corda soar sempre igual) passado por um filtro de um polo; menos brilho, mais abafado.
  let semente = Math.round(frequencia * 1000) >>> 0 || 1;
  const sorteio = () => {
    semente ^= semente << 13;
    semente >>>= 0;
    semente ^= semente >>> 17;
    semente ^= semente << 5;
    semente >>>= 0;
    return semente / 4294967296 - 0.5;
  };
  const corte = 0.25 + 0.7 * brilho;
  let anterior = 0;
  for (let i = 0; i < inteiro + 2 && i < total; i++) {
    anterior += corte * (sorteio() * 2 - anterior);
    saida[i] = anterior;
  }
  for (let i = inteiro + 2; i < total; i++) {
    const a = 0.5 * (saida[i - inteiro]! + saida[i - inteiro - 1]!);
    const b = 0.5 * (saida[i - inteiro - 1]! + saida[i - inteiro - 2]!);
    saida[i] = sustentacao * ((1 - fracao) * a + fracao * b);
  }
  let pico = 0;
  for (let i = 0; i < total; i++) pico = Math.max(pico, Math.abs(saida[i]!));
  const ganho = pico > 0 ? 1 / pico : 1;
  // Fecha o fim com uma rampa curta para a corda não estalar quando o buffer acaba.
  const rampa = Math.min(total, Math.floor(taxa * 0.04));
  for (let i = 0; i < total; i++) saida[i] = saida[i]! * ganho * (i >= total - rampa ? (total - i) / rampa : 1);
  const buffer = ctx.createBuffer(1, total, taxa);
  buffer.copyToChannel(saida, 0);
  cordas.set(chave, buffer);
  return buffer;
}

/** Toca uma corda dedilhada em `inicio` (tempo do contexto). */
export function corda(ctx: AudioContext, inicio: number, frequencia: number, duracao: number, op: OpcoesDeCorda = {}): void {
  const destino = op.destino ?? cadeia?.efeitos;
  if (!destino) return;
  const buffer = bufferDeCorda(ctx, frequencia, op.brilho ?? 0.5, op.sustentacao ?? 0.996, 1.6);
  const fonte = ctx.createBufferSource();
  const g = ctx.createGain();
  fonte.buffer = buffer;
  const volume = op.volume ?? 0.2;
  g.gain.setValueAtTime(volume, inicio);
  // A mão abafa a corda quando a nota acaba.
  g.gain.setTargetAtTime(0.0001, inicio + duracao, 0.05);
  fonte.connect(g).connect(destino);
  fonte.start(inicio);
  fonte.stop(inicio + duracao + 0.4);
}
