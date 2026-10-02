// Lógica pura do apagão da CEMIG: luz que falha, luz de emergência, estalo do relâmpago e faíscas. Sem WebGL.

/** Ruído repetível entre 0 e 1 para um número inteiro (não precisa de sorteio por quadro). */
export function ruido(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

const PASSOS_POR_SEGUNDO = 8;
/** Altura onde as faíscas apagadas ficam guardadas, longe da câmera. */
const ESCONDIDA = -100;

/** Brilho da CEMIG de 0 (escuro) a 1 (acesa): quase sempre apagada, com falhas curtas e irregulares. */
export function luzDaCemig(t: number, reduzido: boolean): number {
  if (reduzido) return 0.07 + 0.06 * (0.5 + 0.5 * Math.sin(t * 0.6));
  const r = ruido(Math.floor(t * PASSOS_POR_SEGUNDO));
  if (r > 0.86) return 0.6;
  if (r > 0.78) return 0.28;
  return 0.04;
}

/** Luz vermelha de emergência: sobe e desce devagar (um ciclo a cada 2,4 s). */
export function pulsoDaEmergencia(t: number, reduzido: boolean): number {
  const ciclo = reduzido ? 4.8 : 2.4;
  return 0.5 - 0.5 * Math.cos((t / ciclo) * Math.PI * 2);
}

/** Clarão curto de relâmpago: a CEMIG acende de repente e apaga em seguida. */
export class Estalo {
  private restante = 0;
  private total = 0.0001;

  acender(duracao: number): void {
    this.total = duracao;
    this.restante = duracao;
  }

  avancar(dt: number): void {
    this.restante = Math.max(0, this.restante - dt);
  }

  /** 1 no começo do estalo e 0 no fim. */
  get valor(): number {
    return this.restante / this.total;
  }
}

/** Faíscas amarelas curtas, reaproveitando as mesmas vagas. Posições ficam em coordenadas do grupo da casa. */
export class Faiscas {
  readonly posicoes: Float32Array;
  private readonly velocidades: Float32Array;
  private readonly vida: Float32Array;
  private proxima = 0;

  constructor(readonly capacidade: number) {
    this.posicoes = new Float32Array(capacidade * 3);
    this.velocidades = new Float32Array(capacidade * 3);
    this.vida = new Float32Array(capacidade);
    for (let i = 0; i < capacidade; i++) this.posicoes[i * 3 + 1] = ESCONDIDA;
  }

  emitir(quantas: number, x: number, y: number, z: number, sorteio: () => number): void {
    for (let n = 0; n < quantas; n++) {
      const i = this.proxima;
      this.proxima = (this.proxima + 1) % this.capacidade;
      const k = i * 3;
      this.posicoes[k] = x;
      this.posicoes[k + 1] = y;
      this.posicoes[k + 2] = z;
      this.velocidades[k] = (sorteio() - 0.5) * 1.6;
      this.velocidades[k + 1] = 0.6 + sorteio() * 1.2;
      this.velocidades[k + 2] = (sorteio() - 0.5) * 1.6;
      this.vida[i] = 0.25 + sorteio() * 0.3;
    }
  }

  avancar(dt: number, gravidade: number): void {
    for (let i = 0; i < this.capacidade; i++) {
      if (this.vida[i] <= 0) continue;
      const k = i * 3;
      this.vida[i] -= dt;
      if (this.vida[i] <= 0) {
        this.posicoes[k + 1] = ESCONDIDA;
        continue;
      }
      this.velocidades[k + 1] += gravidade * dt;
      this.posicoes[k] += this.velocidades[k] * dt;
      this.posicoes[k + 1] += this.velocidades[k + 1] * dt;
      this.posicoes[k + 2] += this.velocidades[k + 2] * dt;
    }
  }

  viva(i: number): boolean {
    return this.vida[i] > 0;
  }
}
