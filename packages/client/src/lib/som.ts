// Entrada única do som do jogo (efeitos, música e ambiente, em `lib/audio/`) e das sensações do aparelho (vibração).
export {
  abafarMusica, audioDestravado, definirMudo, definirVolumeDeEfeitos, definirVolumeDeMusica, destravarAudio, estaMudo, volumeDeEfeitos, volumeDeMusica,
} from './audio/motor';
export { tocarEfeito, type Efeito } from './audio/efeitos';
export { pararMusica, tocarMusicaDaEstacao } from './audio/musica';
export { criarChuva, criarCigarras, criarPlateia, type Textura } from './audio/ambiente';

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
