// Lógica pura do alagamento (anéis de ondulação, ondas da lâmina e nível da água). Sem WebGL, para testar o tempo.
import { misturar, suavizar } from '../trajetoria';

/** Altura da lâmina de água em `local` segundos de estação: sobe devagar e para no nível alto. */
export function nivelDaLamina(local: number, segundosParaEncher: number, baixo: number, alto: number): number {
  return misturar(baixo, alto, suavizar(local / segundosParaEncher));
}

/** Ondas suaves que se cruzam: soma de três senos, sempre dentro de [-amplitude, amplitude]. */
export function alturaDaOnda(x: number, z: number, t: number, amplitude: number): number {
  const soma = Math.sin(x * 7 + t * 2.1) + 0.8 * Math.sin(z * 5.3 - t * 1.7) + 0.4 * Math.sin((x + z) * 9 + t * 2.9);
  return (amplitude * soma) / 2.2;
}

/** O anel abre rápido e desacelera (como uma gota na água). `p` vai de 0 a 1. */
export function raioDoAnel(p: number, raioMaximo: number): number {
  const q = 1 - p;
  return raioMaximo * (1 - q * q);
}

export function opacidadeDoAnel(p: number, forca: number): number {
  const q = Math.max(0, 1 - p);
  return forca * q * Math.sqrt(q);
}

/** Vaga de anéis reutilizáveis: nenhum objeto novo por quadro, quem passa da vida só volta a ficar livre. */
export class PoolDeAneis {
  readonly x: Float32Array;
  readonly z: Float32Array;
  private readonly idade: Float32Array;
  private readonly duracao: Float32Array;
  private proximo = 0;
  private acumulado = 0;

  constructor(readonly capacidade: number) {
    this.x = new Float32Array(capacidade);
    this.z = new Float32Array(capacidade);
    this.idade = new Float32Array(capacidade);
    this.duracao = new Float32Array(capacidade);
  }

  /** Quando todas as vagas estão ocupadas, o anel mais antigo (o próximo da fila) é reaproveitado. */
  nascer(x: number, z: number, duracao: number): void {
    const i = this.proximo;
    this.proximo = (this.proximo + 1) % this.capacidade;
    this.x[i] = x;
    this.z[i] = z;
    this.idade[i] = 0;
    this.duracao[i] = duracao;
  }

  avancar(dt: number): void {
    for (let i = 0; i < this.capacidade; i++) {
      if (this.duracao[i] <= 0) continue;
      this.idade[i] += dt;
      if (this.idade[i] >= this.duracao[i]) this.duracao[i] = 0;
    }
  }

  /** 0 a 1 enquanto o anel vive, ou -1 se a vaga está livre. */
  progresso(i: number): number {
    return this.duracao[i] > 0 ? this.idade[i] / this.duracao[i] : -1;
  }

  /** Quantos anéis devem nascer neste quadro para manter `taxa` por segundo (sobra fica para o próximo). */
  quantosNascem(dt: number, taxa: number): number {
    this.acumulado += dt * taxa;
    const n = Math.floor(this.acumulado);
    this.acumulado -= n;
    return n;
  }
}
