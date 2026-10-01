// Aparência de cada estação na mesa: céu, luz e cor da mesa (os efeitos de clima ficam em ./clima).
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

/** Cor da onda que atravessa a mesa na troca de estação e o alerta que aparece na tela. */
export const EXTRAS_DA_ESTACAO: Record<Estacao, { onda: number; alerta: string }> = {
  seco: { onda: 0xe8893c, alerta: 'Alerta: umidade do ar em 18%' },
  chuvas: { onda: 0x3d6fa8, alerta: 'Alerta: chuva forte e risco de enchente' },
  camaru: { onda: 0xc4462e, alerta: 'Show sertanejo hoje à noite, no Camaru!' },
  aulas: { onda: 0xf2c94c, alerta: 'Ônibus lotado no Terminal: voltaram as aulas' },
};
