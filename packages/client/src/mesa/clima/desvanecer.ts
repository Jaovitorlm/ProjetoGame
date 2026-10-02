// Faz um efeito de clima (um grupo de objetos) aparecer ou sumir aos poucos, sem que os efeitos precisem saber disso:
// a opacidade de cada material (e a intensidade de cada luz) passa a ser a que o efeito definiu vezes um fator de 0 a 1.
import type { Light, Material, Object3D } from 'three';

/** Instala em `objeto[chave]` um valor que o efeito continua escrevendo e lendo, mas que sai multiplicado pelo fator. */
function escalar(objeto: object, chave: 'opacity' | 'intensity', fator: () => number): void {
  const alvo = objeto as Record<string, number>;
  let base = alvo[chave];
  Object.defineProperty(objeto, chave, {
    get: () => base * fator(),
    set: (valor: number) => {
      base = valor;
    },
    configurable: true,
  });
}

export class Desvanecedor {
  private fatorAtual = 1;
  private readonly materiais = new Map<Material, boolean>();

  constructor(raiz: Object3D) {
    raiz.traverse((o) => {
      const material = (o as { material?: Material | Material[] }).material;
      for (const m of Array.isArray(material) ? material : material ? [material] : []) {
        if (this.materiais.has(m)) continue;
        // Guarda se o material era transparente: só durante o desvanecer ele precisa ser.
        this.materiais.set(m, m.transparent);
        escalar(m, 'opacity', () => this.fatorAtual);
      }
      if ((o as Light).isLight) escalar(o, 'intensity', () => this.fatorAtual);
    });
  }

  get fator(): number {
    return this.fatorAtual;
  }

  /** 0 some por completo, 1 é o efeito como foi feito. */
  definir(fator: number): void {
    const novo = Math.min(1, Math.max(0, fator));
    const mudouDeEstado = (novo < 1) !== (this.fatorAtual < 1);
    this.fatorAtual = novo;
    if (!mudouDeEstado) return;
    for (const [material, eraTransparente] of this.materiais) {
      material.transparent = novo < 1 ? true : eraTransparente;
      material.needsUpdate = true;
    }
  }
}
