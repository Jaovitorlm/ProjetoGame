// Roleta das estações em 3D: uma roda deitada no centro da mesa que gira, desacelera e para no setor sorteado pelo servidor.
import {
  CanvasTexture, CircleGeometry, ConeGeometry, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, SRGBColorSpace, TorusGeometry,
  type Scene,
} from 'three';
import { ESTACOES, LISTA_ESTACOES, type Estacao } from '@bi/shared';
import { somClima } from '../lib/som';
import type { Animador } from './animador';
import { EXTRAS_DA_ESTACAO } from './estacoes';
import { TOPO } from './geometria';
import type { Recursos } from './objetos';
import { ARCO_DO_SETOR, divisasCruzadas, planoDaRoleta, progressoDaRoleta } from './roleta';
import { elasticoSaida, misturar } from './trajetoria';

const RAIO = 2.7;
const VOLTAS = 3;
const SEGUNDOS_GIRANDO = 3;
const SEGUNDOS_PARADA = 1;

function texturaDaRoleta(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível para desenhar a roleta.');
  const c = 256;
  LISTA_ESTACOES.forEach((estacao, i) => {
    const centro = -Math.PI / 2 + i * ARCO_DO_SETOR;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, c - 6, centro - ARCO_DO_SETOR / 2, centro + ARCO_DO_SETOR / 2);
    ctx.closePath();
    ctx.fillStyle = `#${EXTRAS_DA_ESTACAO[estacao].onda.toString(16).padStart(6, '0')}`;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(centro + Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = '84px sans-serif';
    ctx.fillText(ESTACOES[estacao].emoji, 0, -c + 120);
    ctx.font = '800 34px "Baloo 2", sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,.55)';
    ctx.lineWidth = 6;
    const nome = ESTACOES[estacao].nome.replace('Volta às aulas da UFU', 'Aulas da UFU');
    ctx.strokeText(nome, 0, -c + 168);
    ctx.fillText(nome, 0, -c + 168);
    ctx.restore();
  });
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export class Roleta3D {
  private readonly raiz = new Group();
  private readonly roda = new Group();

  constructor(scene: Scene, rec: Recursos, private readonly animador: Animador) {
    const disco = new Mesh(
      rec.geo(new CircleGeometry(RAIO, 64)),
      rec.seguir(new MeshBasicMaterial({ map: rec.textura(texturaDaRoleta()) })),
    );
    disco.rotation.x = -Math.PI / 2;
    const aro = new Mesh(rec.geo(new TorusGeometry(RAIO, 0.09, 10, 64)), rec.material(0x2a2620));
    aro.rotation.x = Math.PI / 2;
    this.roda.add(disco, aro);
    const ponteiro = new Mesh(rec.geo(new ConeGeometry(0.2, 0.5, 4)), rec.seguir(new MeshLambertMaterial({ color: 0xe5484d })));
    ponteiro.position.set(0, 0.1, -RAIO - 0.25);
    ponteiro.rotation.x = Math.PI / 2;
    this.raiz.add(this.roda, ponteiro);
    this.raiz.position.set(0, TOPO + 0.9, 0.2);
    this.raiz.visible = false;
    scene.add(this.raiz);
  }

  /** Mostra a roda, gira até o resultado (já decidido) e esconde. Toca um tique a cada divisa que passa pelo ponteiro. */
  async girar(anterior: Estacao, resultado: Estacao, velocidade: number): Promise<void> {
    const plano = planoDaRoleta(anterior, resultado, VOLTAS, (Math.random() - 0.5) * 0.7);
    this.roda.rotation.y = plano.anguloInicial;
    this.raiz.visible = true;
    await this.animador.tween(0.35 / velocidade, (t) => this.raiz.scale.setScalar(Math.max(elasticoSaida(t), 0.01)));
    let anteriorAngulo = plano.anguloInicial;
    await this.animador.tween(SEGUNDOS_GIRANDO / velocidade, (t) => {
      const angulo = misturar(plano.anguloInicial, plano.anguloFinal, progressoDaRoleta(t));
      this.roda.rotation.y = angulo;
      if (divisasCruzadas(anteriorAngulo, angulo) > 0) somClima('roleta_tique');
      anteriorAngulo = angulo;
    });
    somClima('roleta_fim');
    await this.animador.espera(SEGUNDOS_PARADA / velocidade);
    await this.animador.tween(0.25 / velocidade, (t) => this.raiz.scale.setScalar(Math.max(1 - t, 0.01)));
    this.raiz.visible = false;
  }
}
