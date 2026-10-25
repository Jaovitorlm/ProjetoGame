// Os montes de cartas sobre o tabuleiro (Sorte ou Revés e Previsão do Tempo) e a animação da carta saindo do monte
// e vindo para a tela, antes de a carta grande abrir na interface. A carta sai do monte de costas (o verso é igual
// para todas, então não dá para saber o que é) e só vira, perto da tela, para mostrar se é de sorte ou de revés.
import {
  BoxGeometry, CanvasTexture, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, PlaneGeometry, Quaternion,
  SRGBColorSpace, TextureLoader, Vector3, type Camera,
} from 'three';
import { TEMPOS_DA_MESA } from '@bi/shared';
import type { Animador } from './animador';
import { MONTES, TOPO } from './geometria';
import type { Recursos } from './objetos';
import { elasticoSaida, suavizar } from './trajetoria';
import { retanguloArredondado } from './canvas';

export type Monte = keyof typeof MONTES;
/** Qual carta sai do monte de Sorte ou Revés: a arte da carta de sorte ou a de revés. */
export type TipoDeCarta = 'sorte' | 'reves';

const LARGURA_DA_CARTA = 0.8;
const ALTURA_DA_CARTA = 1.12;
const ESPESSURA = 0.016;
const CARTAS_NO_MONTE = 9;
/** Tamanho da carta ao chegar na tela, em relação ao tamanho sobre a mesa. */
const ESCALA_NA_TELA = 1.5;
/** A que distância da câmera a carta para. */
const DISTANCIA_DA_TELA = 4;
const SEGUNDOS_DO_VOO = TEMPOS_DA_MESA.vooDaCarta;
/** A carta vira para mostrar a frente entre estes dois momentos do voo (de 0 a 1). */
const INICIO_DA_VIRADA = 0.5;
const FIM_DA_VIRADA = 0.85;
const EIXO_Y = new Vector3(0, 1, 0);

const ARTE = { sorte: '/arte/cartas/sorte.webp', reves: '/arte/cartas/reves.webp' } as const;

function criarTextura(desenhar: (ctx: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 300;
  canvas.height = 420;
  desenhar(canvas.getContext('2d')!);
  const textura = new CanvasTexture(canvas);
  textura.colorSpace = SRGBColorSpace;
  return textura;
}

/** Cartão com fundo em degradê, fio dourado e um desenho central; o verso de cada monte. */
function cartaDeCosta(topo: string, base: string, desenho: (ctx: CanvasRenderingContext2D) => void): CanvasTexture {
  return criarTextura((ctx) => {
    const fundo = ctx.createLinearGradient(0, 0, 0, 420);
    fundo.addColorStop(0, topo);
    fundo.addColorStop(1, base);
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
    desenho(ctx);
  });
}

/** Verso do monte de Sorte ou Revés: igual para todas as cartas, para não entregar o que vem. */
function texturaDoVersoDeSorteOuReves(): CanvasTexture {
  return cartaDeCosta('#3d2b6b', '#1d1238', (ctx) => {
    ctx.fillStyle = '#f5d98a';
    ctx.font = '800 190px "Baloo 2", sans-serif';
    ctx.fillText('?', 150, 165);
    ctx.fillStyle = '#fff';
    ctx.font = '800 40px "Baloo 2", sans-serif';
    ctx.fillText('SORTE', 150, 292);
    ctx.fillText('OU REVÉS', 150, 340);
  });
}

/** Carta da Previsão do Tempo: o céu do jogo, num fundo azul com o título. */
function texturaDaPrevisao(): CanvasTexture {
  return cartaDeCosta('#5aa9ee', '#1d4f9c', (ctx) => {
    ctx.font = '120px sans-serif';
    ctx.fillText('🌦️', 150, 160);
    ctx.fillStyle = '#fff';
    ctx.font = '800 44px "Baloo 2", sans-serif';
    ctx.fillText('PREVISÃO', 150, 285);
    ctx.fillText('DO TEMPO', 150, 335);
  });
}

export class Baralhos {
  private readonly voadora = new Group();
  private readonly costas: Mesh;
  private readonly frente: Mesh;
  private readonly versos: Record<Monte, MeshBasicMaterial>;
  private readonly frentes: Record<TipoDeCarta, MeshBasicMaterial>;
  private readonly ajudante = new Object3D();
  private readonly origem = new Vector3();
  private readonly destino = new Vector3();
  private readonly olhando = new Vector3();
  private readonly giroInicial = new Quaternion();
  private readonly giroFinal = new Quaternion();

  constructor(
    scene: Object3D,
    private readonly rec: Recursos,
    private readonly animador: Animador,
    private readonly camera: Camera,
    private readonly velocidade: () => number,
  ) {
    const material = (): MeshBasicMaterial => rec.seguir(new MeshBasicMaterial({ color: 0xf1e6c8, transparent: true }));
    this.versos = { sorte_reves: material(), previsao: material() };
    this.frentes = { sorte: material(), reves: material() };
    this.versos.sorte_reves.map = rec.textura(texturaDoVersoDeSorteOuReves());
    this.versos.previsao.map = rec.textura(texturaDaPrevisao());
    for (const verso of Object.values(this.versos)) verso.color.set(0xffffff);
    // A arte da frente vem do arquivo; até chegar, a carta é só um retângulo cor de papel.
    for (const tipo of ['sorte', 'reves'] as const) this.carregarFrente(tipo);

    const geoCarta = rec.geo(new BoxGeometry(LARGURA_DA_CARTA, ESPESSURA, ALTURA_DA_CARTA));
    const lado = rec.seguir(new MeshLambertMaterial({ color: 0xe6d9b8 }));
    for (const nome of Object.keys(MONTES) as Monte[]) {
      const { x, z, giro } = MONTES[nome];
      const monte = new Group();
      const topo = this.versos[nome];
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

    // A carta que voa tem duas faces de lados opostos: as costas (que saem do monte) e a frente (que aparece ao virar).
    const geoPlano = rec.geo(new PlaneGeometry(LARGURA_DA_CARTA, ALTURA_DA_CARTA));
    this.costas = new Mesh(geoPlano, this.versos.sorte_reves);
    this.costas.position.z = 0.002;
    this.frente = new Mesh(geoPlano, this.frentes.sorte);
    this.frente.rotation.y = Math.PI;
    this.frente.position.z = -0.002;
    this.voadora.add(this.costas, this.frente);
    this.voadora.visible = false;
    this.voadora.renderOrder = 20;
    this.costas.renderOrder = 20;
    this.frente.renderOrder = 20;
    scene.add(this.voadora);
  }

  private carregarFrente(tipo: TipoDeCarta): void {
    new TextureLoader().load(ARTE[tipo], (textura) => {
      textura.colorSpace = SRGBColorSpace;
      textura.anisotropy = 4;
      if (this.rec.liberado) {
        textura.dispose();
        return;
      }
      this.rec.textura(textura);
      const alvo = this.frentes[tipo];
      alvo.map = textura;
      alvo.color.set(0xffffff);
      alvo.needsUpdate = true;
    });
  }

  /** A carta sai do monte de costas, vem de pé para a câmera e, perto da tela, vira para mostrar o que é; some ao chegar. */
  async sacar(monte: Monte, carta: TipoDeCarta | null): Promise<void> {
    const { x, z, giro } = MONTES[monte];
    this.costas.material = this.versos[monte];
    // A Previsão do Tempo não tem frente: o monte mostra a mesma carta o tempo todo.
    this.frente.visible = carta !== null;
    if (carta) this.frente.material = this.frentes[carta];
    this.opacidade(carta, monte, 1);
    this.origem.set(x, TOPO + ESPESSURA * CARTAS_NO_MONTE + 0.02, z);
    // Deitada, de costas para cima, na mesma orientação do monte.
    this.voadora.rotation.set(-Math.PI / 2, 0, 0);
    this.voadora.rotateOnWorldAxis(EIXO_Y, giro);
    this.giroInicial.copy(this.voadora.quaternion);
    this.voadora.position.copy(this.origem);
    this.voadora.scale.setScalar(1);
    this.voadora.visible = true;
    try {
      await this.animador.tween(SEGUNDOS_DO_VOO / this.velocidade(), (t) => this.passo(t, monte, carta));
    } finally {
      this.voadora.visible = false;
      this.opacidade(carta, monte, 1);
    }
  }

  private opacidade(carta: TipoDeCarta | null, monte: Monte, valor: number): void {
    this.versos[monte].opacity = valor;
    if (carta) this.frentes[carta].opacity = valor;
  }

  private passo(t: number, monte: Monte, carta: TipoDeCarta | null): void {
    // Sobe devagar, acelera para a tela e some nos últimos instantes (a carta da interface abre logo em seguida).
    const subida = suavizar(t);
    this.camera.getWorldDirection(this.olhando);
    this.destino.copy(this.camera.position).addScaledVector(this.olhando, DISTANCIA_DA_TELA);
    this.voadora.position.lerpVectors(this.origem, this.destino, subida);
    this.voadora.position.y += Math.sin(Math.PI * subida) * 0.9;
    this.voadora.scale.setScalar(1 + (ESCALA_NA_TELA - 1) * elasticoSaida(Math.min(t * 1.1, 1)));
    this.ajudante.position.copy(this.voadora.position);
    this.ajudante.lookAt(this.camera.position);
    this.giroFinal.copy(this.ajudante.quaternion);
    this.voadora.quaternion.slerpQuaternions(this.giroInicial, this.giroFinal, subida);
    // Perto da tela a carta gira de costas para a frente: só aí aparece se é sorte ou revés.
    if (carta) {
      const virada = suavizar((t - INICIO_DA_VIRADA) / (FIM_DA_VIRADA - INICIO_DA_VIRADA));
      this.voadora.rotateY(Math.PI * virada);
    }
    this.opacidade(carta, monte, t < 0.9 ? 1 : Math.max(0, (1 - t) / 0.1));
  }
}
