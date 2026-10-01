// Aparência de cada estação na mesa. A etapa 7 (clima completo) estende `AmbienteDaEstacao`
// com partículas, objetos 3D e som; por ora a mesa só muda céu, luz e cor da mesa.
import type { Estacao, TomSelo } from '@bi/shared';

export interface AmbienteDaEstacao {
  ceu: number;
  mesa: number;
  luzAmbiente: number;
  intensidadeAmbiente: number;
  sol: number;
  intensidadeSol: number;
  /** Quanto as rachaduras do chão aparecem (tempo seco). */
  rachaduras: number;
}

export const AMBIENTES: Record<Estacao, AmbienteDaEstacao> = {
  seco: { ceu: 0xd98a4e, mesa: 0x8a5f38, luzAmbiente: 0xffd2a0, intensidadeAmbiente: 1.7, sol: 0xffbe6e, intensidadeSol: 3.6, rachaduras: 0.9 },
  chuvas: { ceu: 0x26364a, mesa: 0x2b4440, luzAmbiente: 0x9fb8d8, intensidadeAmbiente: 1.5, sol: 0xb8cce8, intensidadeSol: 1.8, rachaduras: 0 },
  camaru: { ceu: 0x2b1f3d, mesa: 0x6b4a2a, luzAmbiente: 0xffc9a0, intensidadeAmbiente: 1.6, sol: 0xffb070, intensidadeSol: 2.6, rachaduras: 0 },
  aulas: { ceu: 0x8ec5e8, mesa: 0x4f7a4a, luzAmbiente: 0xffffff, intensidadeAmbiente: 1.8, sol: 0xfff4dc, intensidadeSol: 3.4, rachaduras: 0 },
};

const COR_DO_TOM: Record<TomSelo, string> = {
  aumenta: '#1f9d55',
  bonus: '#1f9d55',
  reduz: '#c0392b',
  zera: '#c0392b',
};

export function corDoTom(tom: TomSelo): string {
  return COR_DO_TOM[tom];
}
