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
  /** Quanto o gramado aparece sobre o chão (dia normal e volta às aulas). */
  gramado: number;
}

export const AMBIENTES: Record<Estacao, AmbienteDaEstacao> = {
  normal: { ceu: 0x9fd0ee, mesa: 0x5b8a52, luzAmbiente: 0xffffff, intensidadeAmbiente: 1.8, sol: 0xfff4dc, intensidadeSol: 3.2, rachaduras: 0, gramado: 1 },
  seco: { ceu: 0xd98a4e, mesa: 0x8a5f38, luzAmbiente: 0xffe6c8, intensidadeAmbiente: 1.7, sol: 0xffd9a8, intensidadeSol: 3.3, rachaduras: 0.9, gramado: 0 },
  chuvas: { ceu: 0x26364a, mesa: 0x2b4440, luzAmbiente: 0x9fb8d8, intensidadeAmbiente: 1.5, sol: 0xb8cce8, intensidadeSol: 1.8, rachaduras: 0, gramado: 0 },
  // Noite azul-violeta com luar frio: sem marrom nem laranja, para as luzes coloridas da festa se destacarem.
  camaru: { ceu: 0x0b0a2e, mesa: 0x1f2468, luzAmbiente: 0x8f95ff, intensidadeAmbiente: 1.3, sol: 0x9db4ff, intensidadeSol: 1.5, rachaduras: 0, gramado: 0 },
  aulas: { ceu: 0x8ec5e8, mesa: 0x4f7a4a, luzAmbiente: 0xffffff, intensidadeAmbiente: 1.8, sol: 0xfff4dc, intensidadeSol: 3.4, rachaduras: 0, gramado: 1 },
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
  normal: { onda: 0xdff0fb, alerta: 'Tudo calmo: um dia como outro qualquer' },
  seco: { onda: 0xe8893c, alerta: 'Alerta: umidade do ar em 18%' },
  chuvas: { onda: 0x3d6fa8, alerta: 'Alerta: chuva forte e risco de enchente' },
  camaru: { onda: 0xb03cff, alerta: 'Show sertanejo hoje à noite, no Camaru!' },
  aulas: { onda: 0xf2c94c, alerta: 'Ônibus lotado no Terminal: voltaram as aulas' },
};
