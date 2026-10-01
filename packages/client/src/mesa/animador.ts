// Motor de tweens por tempo, sem WebGL: a cena chama `atualizar(dt)` a cada quadro.
// Cada tween devolve uma Promise que resolve quando termina (ou quando é completado de uma vez).

interface Tween {
  duracao: number;
  decorrido: number;
  atraso: number;
  aoAtualizar: (t: number) => void;
  resolver: () => void;
}

export class Animador {
  private ativos: Tween[] = [];

  /** `aoAtualizar` recebe o progresso de 0 a 1; o último valor sempre é exatamente 1. */
  tween(duracao: number, aoAtualizar: (t: number) => void, atraso = 0): Promise<void> {
    return new Promise((resolver) => {
      this.ativos.push({ duracao: Math.max(duracao, 0), decorrido: 0, atraso, aoAtualizar, resolver });
    });
  }

  espera(segundos: number): Promise<void> {
    return this.tween(segundos, () => {});
  }

  get ocupado(): boolean {
    return this.ativos.length > 0;
  }

  atualizar(dt: number): void {
    const prontos: Tween[] = [];
    for (const tw of [...this.ativos]) {
      if (tw.atraso > 0) {
        tw.atraso -= dt;
        if (tw.atraso > 0) continue;
        tw.decorrido = -tw.atraso;
      } else {
        tw.decorrido += dt;
      }
      if (tw.decorrido >= tw.duracao) {
        prontos.push(tw);
        continue;
      }
      tw.aoAtualizar(tw.duracao === 0 ? 1 : tw.decorrido / tw.duracao);
    }
    this.terminar(prontos);
  }

  /** Leva todos os tweens ao estado final agora (pular animação). */
  completarTudo(): void {
    this.terminar([...this.ativos]);
  }

  private terminar(tweens: Tween[]): void {
    for (const tw of tweens) {
      this.ativos = this.ativos.filter((x) => x !== tw);
      tw.aoAtualizar(1);
      tw.resolver();
    }
  }
}
