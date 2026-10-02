// Os montes de cartas sobre o tabuleiro (Sorte ou Revés e Previsão do Tempo) e a animação da carta saindo do monte
// e vindo para a tela, antes de a carta grande abrir na interface.
import {
  BoxGeometry, CanvasTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, Quaternion,
  SRGBColorSpace, TextureLoader, Vector3, type Camera, type Scene,
} from 'three';
import type { Animador } from './animador';
import { MONTES, TOPO } from './geometria';
import type { Recursos } from './objetos';
import { elasticoSaida } from './trajetoria';
import { retanguloArredondado } from './canvas';

export type Monte = keyof typeof MONTES;
/** Qual carta sai do monte de Sorte ou Revés: a arte da carta de sorte ou a de revés. */
export type TipoDeCarta = 'sorte' | 'reves';
type Arte = Monte | TipoDeCarta;

const LARGURA_DA_CARTA = 0.8;
const ALTURA_DA_CARTA = 1.12;
const ESPESSURA = 0.016;
const CARTAS_NO_MONTE = 9;
/** Tamanho da carta ao chegar na tela, em relação ao tamanho sobre a mesa. */
const ESCALA_NA_TELA = 1.5;
/** A que distância da câmera a carta para. */
const DISTANCIA_DA_TELA = 4;
const SEGUNDOS_DO_VOO = 0.95;
const EIXO_Y = new Vector3(0, 1, 0);

const ARTE = { sorte: '/arte/cartas/sorte.webp', reves: '/arte/cartas/reves.webp' } as const;

/** Carta da Previsão do Tempo: o céu do jogo, num fundo azul com o título. */
function texturaDaPrevisao(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 300;
  canvas.height = 420;
  const ctx = canvas.getContext('2d')!;
  const fundo = ctx.createLinearGradient(0, 0, 0, 420);
  fundo.addColorStop(0, '#5aa9ee');
  fundo.addColorStop(1, '#1d4f9c');
  ctx.fillStyle = fundo;
  ctx.beginPath();
  retanguloArredondado(ctx, 0, 0, 300, 420, 26);
  ctx.fill();
  ctx.strokeStyle = '#f5d98a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  retanguloArredondado(ctx, 10, 10, 280, 400, 20);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '120px sans-serif';
  ctx.fillText('🌦️', 150, 160);
  ctx.fillStyle = '#fff';
  ctx.font = '800 44px "Baloo 2", sans-serif';
  ctx.fillText('PREVISÃO', 150, 285);
  ctx.fillText('DO TEMPO', 150, 335);
  const textura = new CanvasTexture(canvas);
  textura.colorSpace = SRGBColorSpace;
  return textura;
}

export class Baralhos {
  private readonly voadora: Mesh;
  private readonly materiais: Record<Arte, MeshBasicMaterial>;
  private readonly ajudante = new Object3D();
  private readonly origem = new Vector3();
  private readonly destino = new Vector3();
  private readonly frente = new Vector3();
  private readonly giroInicial = new Quaternion();
  private readonly giroFinal = new Quaternion();

  constructor(
    scene: Scene,
    private readonly rec: Recursos,
    private readonly animador: Animador,
    private readonly camera: Camera,
    private readonly velocidade: () => number,
  ) {
    const material = (): MeshBasicMaterial => rec.seguir(new MeshBasicMaterial({ color: 0xf1e6c8, side: DoubleSide, transparent: true }));
    this.materiais = { sorte_reves: material(), previsao: material(), sorte: material(), reves: material() };
    this.materiais.previsao.map = rec.textura(texturaDaPrevisao());
    this.materiais.previsao.color.set(0xffffff);
    // A arte vem do arquivo; até chegar, a carta é só um retângulo cor de papel.
    for (const tipo of ['sorte', 'reves'] as const) this.carregarArte(tipo);

    const geoCarta = rec.geo(new BoxGeometry(LARGURA_DA_CARTA, ESPESSURA, ALTURA_DA_CARTA));
    const lado = rec.seguir(new MeshLambertMaterial({ color: 0xe6d9b8 }));
    for (const nome of Object.keys(MONTES) as Monte[]) {
      const { x, z, giro } = MONTES[nome];
      const monte = new Group();
      const topo = nome === 'previsao' ? this.materiais.previsao : this.materiais.sorte_reves;
      for (let i = 0; i < CARTAS_NO_MONTE; i++) {
        // Cada carta fica um pouco torta, para parecer um bolinho jogado e não uma pilha de régua.
        const carta = new Mesh(geoCarta, [lado, lado, topo, lado, lado, lado]);
        carta.position.set(Math.sin(i * 3.1) * 0.025, ESPESSURA * (i + 0.5), Math.cos(i * 2.3) * 0.025);
        carta.rotation.y = Math.sin(i * 7.3) * 0.14;
        carta.castShadow = true;
        monte.add(carta);
      }
      monte.position.set(x, TOPO, z);
      monte.rotation.y = giro;
      scene.add(monte);
    }

    this.voadora = new Mesh(rec.geo(new PlaneGeometry(LARGURA_DA_CARTA, ALTURA_DA_CARTA)), this.materiais.sorte);
    this.voadora.visible = false;
    this.voadora.renderOrder = 20;
    scene.add(this.voadora);
  }

  private carregarArte(tipo: TipoDeCarta): void {
    new TextureLoader().load(ARTE[tipo], (textura) => {
      textura.colorSpace = SRGBColorSpace;
      textura.anisotropy = 4;
      if (this.rec.liberado) {
        textura.dispose();
        return;
      }
      this.rec.textura(textura);
      // O monte de Sorte ou Revés mostra a arte da sorte no topo.
      for (const alvo of tipo === 'sorte' ? [this.materiais.sorte, this.materiais.sorte_reves] : [this.materiais.reves]) {
        alvo.map = textura;
        alvo.color.set(0xffffff);
        alvo.needsUpdate = true;
      }
    });
  }

  /** A carta sai do monte, gira de pé de frente para a câmera e vai para o meio da tela; some ao chegar. */
  async sacar(monte: Monte, carta: TipoDeCarta | null): Promise<void> {
    const { x, z, giro } = MONTES[monte];
    const arte: Arte = carta ?? monte;
    this.voadora.material = this.materiais[arte];
    this.materiais[arte].opacity = 1;
    this.origem.set(x, TOPO + ESPESSURA * CARTAS_NO_MONTE + 0.02, z);
    // Deitada, de cara para cima, na mesma orientação do monte.
    this.voadora.rotation.set(-Math.PI / 2, 0, 0);
    this.voadora.rotateOnWorldAxis(EIXO_Y, giro);
    this.giroInicial.copy(this.voadora.quaternion);
    this.voadora.position.copy(this.origem);
    this.voadora.scale.setScalar(1);
    this.voadora.visible = true;
    try {
      await this.animador.tween(SEGUNDOS_DO_VOO / this.velocidade(), (t) => this.passo(t, arte));
    } finally {
      this.voadora.visible = false;
      this.materiais[arte].opacity = 1;
    }
  }

  private passo(t: number, arte: Arte): void {
    // Sobe devagar, acelera para a tela e some nos últimos instantes (a carta da interface abre logo em seguida).
    const subida = t * t * (3 - 2 * t);
    this.camera.getWorldDirection(this.frente);
    this.destino.copy(this.camera.position).addScaledVector(this.frente, DISTANCIA_DA_TELA);
    this.voadora.position.lerpVectors(this.origem, this.destino, subida);
    this.voadora.position.y += Math.sin(Math.PI * subida) * 0.9;
    this.voadora.scale.setScalar(1 + (ESCALA_NA_TELA - 1) * elasticoSaida(Math.min(t * 1.1, 1)));
    this.ajudante.position.copy(this.voadora.position);
    this.ajudante.lookAt(this.camera.position);
    this.giroFinal.copy(this.ajudante.quaternion);
    this.voadora.quaternion.slerpQuaternions(this.giroInicial, this.giroFinal, subida);
    this.materiais[arte].opacity = t < 0.85 ? 1 : Math.max(0, (1 - t) / 0.15);
  }
}
