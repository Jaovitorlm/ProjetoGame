// Som curto gerado com WebAudio e vibração no Android.
// No iPhone o áudio só toca depois de um toque do usuário: destravamos no primeiro toque.
let ctx: AudioContext | null = null;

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
  if (!ctx) return;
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
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    nota(660, 0, 0.18);
    nota(880, 0.14, 0.18);
    nota(1175, 0.28, 0.32);
  } catch { /* ignora */ }
}

export function somCurto(tipo: 'dados' | 'moeda' | 'erro' | 'carta' | 'pulo'): void {
  try {
    if (!ctx) return;
    if (tipo === 'dados') { nota(220, 0, 0.06, 0.12, 'square'); nota(260, 0.08, 0.06, 0.12, 'square'); }
    if (tipo === 'moeda') { nota(988, 0, 0.08, 0.12, 'square'); nota(1319, 0.07, 0.2, 0.12, 'square'); }
    if (tipo === 'erro') nota(180, 0, 0.25, 0.15, 'sawtooth');
    if (tipo === 'pulo') nota(330, 0, 0.07, 0.1, 'sine');
    if (tipo === 'carta') { nota(523, 0, 0.12); nota(784, 0.1, 0.2); }
  } catch { /* ignora */ }
}

export function vibrar(padrao: number | number[]): void {
  try {
    if ('vibrate' in navigator) navigator.vibrate(padrao);
  } catch { /* iPhone não vibra pelo navegador */ }
}

export function movimentoReduzido(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}
