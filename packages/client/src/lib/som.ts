// Som curto gerado com WebAudio e vibração no Android.
// No iPhone o áudio só toca depois de um toque do usuário: destravamos no primeiro toque.
let ctx: AudioContext | null = null;
const CHAVE_MUDO = 'bi.mudo';
let mudo = lerMudo();

function lerMudo(): boolean {
  try {
    return localStorage.getItem(CHAVE_MUDO) === 'sim';
  } catch {
    return false;
  }
}

export function estaMudo(): boolean {
  return mudo;
}

/** Liga ou desliga todos os sons do jogo (lembrado neste aparelho). */
export function definirMudo(valor: boolean): void {
  mudo = valor;
  if (valor) pararChuva();
  try {
    localStorage.setItem(CHAVE_MUDO, valor ? 'sim' : 'nao');
  } catch {
    /* armazenamento bloqueado: vale só nesta sessão */
  }
}

export function destravarAudio(): void {
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    // Buffer silencioso: necessário no Safari para liberar o áudio.
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    /* sem áudio, tudo bem */
  }
}

function nota(freq: number, inicio: number, duracao: number, volume = 0.18, tipo: OscillatorType = 'triangle') {
  if (!ctx || mudo) return;
  const t0 = ctx.currentTime + inicio;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duracao + 0.05);
}

export function somSuaVez(): void {
  try {
    if (!ctx || mudo) return;
    if (ctx.state === 'suspended') void ctx.resume();
    nota(660, 0, 0.18);
    nota(880, 0.14, 0.18);
    nota(1175, 0.28, 0.32);
  } catch { /* ignora */ }
}

export function somCurto(tipo: 'dados' | 'moeda' | 'erro' | 'carta' | 'pulo'): void {
  try {
    if (!ctx || mudo) return;
    if (tipo === 'dados') { nota(220, 0, 0.06, 0.12, 'square'); nota(260, 0.08, 0.06, 0.12, 'square'); }
    if (tipo === 'moeda') { nota(988, 0, 0.08, 0.12, 'square'); nota(1319, 0.07, 0.2, 0.12, 'square'); }
    if (tipo === 'erro') nota(180, 0, 0.25, 0.15, 'sawtooth');
    if (tipo === 'pulo') nota(330, 0, 0.07, 0.1, 'sine');
    if (tipo === 'carta') { nota(523, 0, 0.12); nota(784, 0.1, 0.2); }
  } catch { /* ignora */ }
}

export function vibrar(padrao: number | number[]): void {
  try {
    // O navegador recusa vibrar antes do primeiro toque do usuário (e registra erro no console).
    if ('vibrate' in navigator && (navigator.userActivation?.hasBeenActive ?? true)) navigator.vibrate(padrao);
  } catch { /* iPhone não vibra pelo navegador */ }
}

export function movimentoReduzido(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

// Clima: tudo gerado por código (Web Audio), sem arquivos.

let ruido: AudioBuffer | null = null;

function bufferDeRuido(): AudioBuffer | null {
  if (!ctx) return null;
  if (!ruido) {
    ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const dados = ruido.getChannelData(0);
    for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
  }
  return ruido;
}

/** Rajada de ruído filtrado que some rápido (trovão grave, estouro de fogos agudo). */
function rajada(frequenciaDoFiltro: number, duracao: number, volume: number, inicio = 0): void {
  const buffer = bufferDeRuido();
  if (!ctx || !buffer) return;
  const t0 = ctx.currentTime + inicio;
  const fonte = ctx.createBufferSource();
  const filtro = ctx.createBiquadFilter();
  const ganho = ctx.createGain();
  fonte.buffer = buffer;
  filtro.type = 'lowpass';
  filtro.frequency.value = frequenciaDoFiltro;
  ganho.gain.setValueAtTime(volume, t0);
  ganho.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
  fonte.connect(filtro).connect(ganho).connect(ctx.destination);
  fonte.start(t0);
  fonte.stop(t0 + duracao + 0.05);
}

export function somClima(tipo: 'roleta_tique' | 'roleta_fim' | 'estacao' | 'trovao' | 'fogos'): void {
  try {
    if (!ctx || mudo) return;
    if (ctx.state === 'suspended') void ctx.resume();
    if (tipo === 'roleta_tique') nota(900, 0, 0.03, 0.08, 'square');
    if (tipo === 'roleta_fim') { nota(523, 0, 0.15); nota(659, 0.12, 0.15); nota(784, 0.24, 0.3); }
    if (tipo === 'estacao') { nota(392, 0, 0.2, 0.12); nota(587, 0.15, 0.2, 0.12); nota(880, 0.3, 0.4, 0.12); }
    if (tipo === 'trovao') rajada(260, 1.4, 0.5);
    if (tipo === 'fogos') { rajada(2400, 0.35, 0.18); nota(420, 0, 0.3, 0.05, 'sine'); }
  } catch { /* ignora */ }
}

let chuva: { fonte: AudioBufferSourceNode; ganho: GainNode } | null = null;

/** Chuva leve e contínua (ruído suave). Chamar de novo não duplica. */
export function iniciarChuva(): void {
  try {
    const buffer = bufferDeRuido();
    if (!ctx || !buffer || mudo || chuva) return;
    const fonte = ctx.createBufferSource();
    const filtro = ctx.createBiquadFilter();
    const ganho = ctx.createGain();
    fonte.buffer = buffer;
    fonte.loop = true;
    filtro.type = 'bandpass';
    filtro.frequency.value = 1800;
    // Começa sem som: o volume sobe com a intensidade do efeito (`volumeDaChuva`).
    ganho.gain.value = 0;
    fonte.connect(filtro).connect(ganho).connect(ctx.destination);
    fonte.start();
    chuva = { fonte, ganho };
  } catch { /* ignora */ }
}

const VOLUME_DA_CHUVA = 0.05;

/** Volume da chuva de 0 (mudo) a 1 (cheio), com uma suavização curta para não dar estalo. */
export function volumeDaChuva(intensidade: number): void {
  try {
    if (!ctx || !chuva) return;
    chuva.ganho.gain.setTargetAtTime(VOLUME_DA_CHUVA * Math.min(1, Math.max(0, intensidade)), ctx.currentTime, 0.12);
  } catch { /* ignora */ }
}

export function pararChuva(): void {
  try {
    chuva?.fonte.stop();
  } catch { /* já parada */ }
  chuva = null;
}
