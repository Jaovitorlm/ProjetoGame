// Onda colorida que atravessa a mesa quando a estação muda (a "cortina" da transição).
import { DoubleSide, Mesh, MeshBasicMaterial, RingGeometry, type Scene } from 'three';
import type { Animador } from '../animador';
import { TOPO } from '../geometria';
import type { Recursos } from '../objetos';

const RAIO_FINAL = 17;

export class Onda {
  private readonly anel: Mesh;
  private readonly material: MeshBasicMaterial;

  constructor(scene: Scene, rec: Recursos, private readonly animador: Animador) {
    this.material = rec.seguir(new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: DoubleSide }));
    this.anel = new Mesh(rec.geo(new RingGeometry(0.82, 1, 64)), this.material);
    this.anel.rotation.x = -Math.PI / 2;
    this.anel.position.y = TOPO + 0.5;
    this.anel.visible = false;
    scene.add(this.anel);
  }

  /** Expande do centro até além das bordas da mesa em `duracao` segundos. */
  async passar(cor: number, duracao: number): Promise<void> {
    this.material.color.setHex(cor);
    this.anel.visible = true;
    await this.animador.tween(duracao, (t) => {
      this.anel.scale.setScalar(Math.max(t * RAIO_FINAL, 0.01));
      this.material.opacity = 0.75 * (1 - t);
    });
    this.anel.visible = false;
  }
}
