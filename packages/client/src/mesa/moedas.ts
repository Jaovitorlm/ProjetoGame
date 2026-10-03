// Moedas voando ao pagar e receber: um jorro de moedas grandes que sai de quem paga e chega em quem recebe, com o valor
// em letras grandes subindo nos dois pontos ("-R$ 60" em vermelho e "+R$ 60" em verde), para dar para ver de longe.
import {
  CanvasTexture, CylinderGeometry, Mesh, MeshLambertMaterial, Sprite, SpriteMaterial, SRGBColorSpace, Vector3, type Camera, type Object3D,
} from 'three';
import { formatarReais } from '@bi/shared';
import type { Animador } from './animador';
import type { Recursos } from './objetos';
import { arcoDoPulo, elasticoSaida, misturar, suavizar } from './trajetoria';

export const MAXIMO_MOEDAS = 18;
const RAIO_DA_MOEDA = 0.2;
const SEGUNDOS_DO_VOO = 0.8;
const SEGUNDOS_DO_VALOR = 1.1;
/** O jorro inteiro de moedas sai em, no máximo, este tempo. */
const SEGUNDOS_DO_JORRO = 0.5;
const ALTURA_DO_ARCO = 1.8;
const LARGURA_DO_VALOR = 3.3;
const ALTURA_DO_VALOR = 1.03;
const SOBE_O_VALOR = 1.2;
/** Distância da câmera em que o valor tem o tamanho cheio; mais perto (o chip na tela) ele encolhe junto, para não tomar a tela. */
const DISTANCIA_DE_REFERENCIA = 11;

/** Quantas moedas representam o valor: pouco dinheiro, poucas moedas; muito dinheiro, chuva de moedas. */
export function moedasDoValor(valor: number): number {
  return Math.min(MAXIMO_MOEDAS, Math.max(4, Math.round(valor / 25)));
}

export interface VooDeMoedas {
  origem: Vector3;
  destino: Vector3;
  valor: number;
  /** Quem paga é uma pessoa (o banco não mostra "-R$"). */
  pagador: boolean;
  /** Quem recebe é uma pessoa (o banco não mostra "+R$"). */
  recebedor: boolean;
  /** Quando o ponto é o chip de dinheiro no alto da tela, o valor aparece embaixo dele e não em cima (senão sai da tela). */
  valorAbaixo?: { origem?: boolean; destino?: boolean };
}

interface Valor {
  sprite: Sprite;
  textura: CanvasTexture;
  canvas: HTMLCanvasElement;
}

function criarValor(rec: Recursos, scene: Object3D): Valor {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const textura = rec.textura(new CanvasTexture(canvas));
  textura.colorSpace = SRGBColorSpace;
  const sprite = new Sprite(rec.seguir(new SpriteMaterial({ map: textura, depthTest: false, transparent: true })));
  sprite.scale.set(LARGURA_DO_VALOR, ALTURA_DO_VALOR, 1);
  sprite.renderOrder = 30;
  sprite.visible = false;
  scene.add(sprite);
  return { sprite, textura, canvas };
}

function escreverValor(v: Valor, texto: string, cor: string): void {
  const ctx = v.canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 160);
  ctx.font = '800 112px "Baloo 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 22;
  ctx.strokeStyle = 'rgba(12, 10, 8, .92)';
  ctx.strokeText(texto, 256, 86);
  ctx.fillStyle = cor;
  ctx.fillText(texto, 256, 86);
  v.textura.needsUpdate = true;
}

export class Moedas {
  private readonly moedas: Mesh[] = [];
  private readonly valores: [Valor, Valor];
  private proxima = 0;
  private proximoValor = 0;

  constructor(
    scene: Object3D,
    rec: Recursos,
    private readonly animador: Animador,
    private readonly camera: Camera,
    private readonly velocidade: () => number,
  ) {
    const geometria = rec.geo(new CylinderGeometry(RAIO_DA_MOEDA, RAIO_DA_MOEDA, 0.05, 24));
    const material = rec.seguir(new MeshLambertMaterial({ color: 0xffc933, emissive: 0xb27400, emissiveIntensity: 0.9 }));
    for (let i = 0; i < MAXIMO_MOEDAS; i++) {
      const moeda = new Mesh(geometria, material);
      moeda.visible = false;
      moeda.renderOrder = 25;
      scene.add(moeda);
      this.moedas.push(moeda);
    }
    this.valores = [criarValor(rec, scene), criarValor(rec, scene)];
  }

  /** Solta o jorro de moedas de `origem` até `destino` e mostra o valor nos dois lados. Resolve quando tudo termina. */
  voar(voo: VooDeMoedas): Promise<void> {
    const v = this.velocidade();
    const quantas = moedasDoValor(voo.valor);
    const intervalo = Math.min(0.06, SEGUNDOS_DO_JORRO / quantas);
    const texto = formatarReais(voo.valor);
    const trabalhos: Promise<void>[] = [];
    if (voo.pagador) trabalhos.push(this.mostrarValor(`-${texto}`, '#ff6b5e', voo.origem, 0, v, voo.valorAbaixo?.origem));
    const inicio = voo.pagador ? 0.18 : 0;
    for (let i = 0; i < quantas; i++) {
      trabalhos.push(this.voarMoeda(voo, i, (inicio + i * intervalo) / v, v));
    }
    const chegada = inicio + (quantas - 1) * intervalo + SEGUNDOS_DO_VOO * 0.8;
    if (voo.recebedor) trabalhos.push(this.mostrarValor(`+${texto}`, '#5dff8e', voo.destino, chegada / v, v, voo.valorAbaixo?.destino));
    return Promise.all(trabalhos).then(() => undefined);
  }

  private voarMoeda(voo: VooDeMoedas, indice: number, atraso: number, v: number): Promise<void> {
    const moeda = this.moedas[this.proxima++ % this.moedas.length];
    // Cada moeda sai um pouco para o lado e sobe mais ou menos alto, para formar um jorro e não uma fila.
    const lado = Math.sin(indice * 2.1) * 0.35;
    const alto = ALTURA_DO_ARCO * (0.7 + 0.5 * ((indice * 7) % 5) / 4);
    return this.animador.tween(
      SEGUNDOS_DO_VOO / v,
      (t) => {
        moeda.visible = t < 1;
        const e = suavizar(t);
        moeda.position.set(
          misturar(voo.origem.x, voo.destino.x, e) + lado * Math.sin(Math.PI * t),
          misturar(voo.origem.y, voo.destino.y, e) + arcoDoPulo(t, alto),
          misturar(voo.origem.z, voo.destino.z, e),
        );
        moeda.rotation.set(t * 16 + indice, t * 7, 0);
        // Cresce ao sair, brilha no ar e desaparece com um estalo ao chegar.
        const entrada = elasticoSaida(Math.min(1, t * 6));
        const saida = t > 0.9 ? 1 + (1 - (1 - t) / 0.1) * 0.5 : 1;
        moeda.scale.setScalar(Math.max(0.01, entrada * saida * (t > 0.97 ? 0.01 : 1)));
      },
      atraso,
    );
  }

  /** O valor aparece com um pulo elástico, sobe e some. */
  private mostrarValor(texto: string, cor: string, ponto: Vector3, atraso: number, v: number, abaixo = false): Promise<void> {
    const sentido = abaixo ? -1 : 1;
    const valor = this.valores[this.proximoValor++ % this.valores.length];
    // O chip de dinheiro fica encostado na esquerda da tela: o valor sai para a direita dele, para não ser cortado.
    valor.sprite.center.set(abaixo ? 0 : 0.5, 0.5);
    escreverValor(valor, texto, cor);
    return this.animador.tween(
      SEGUNDOS_DO_VALOR / v,
      (t) => {
        valor.sprite.visible = t < 1;
        const escala = Math.min(1.5, Math.max(0.2, this.camera.position.distanceTo(ponto) / DISTANCIA_DE_REFERENCIA));
        valor.sprite.position.set(ponto.x, ponto.y + sentido * escala * (0.7 + SOBE_O_VALOR * suavizar(t)), ponto.z);
        const pulo = elasticoSaida(Math.min(1, t * 4)) * escala;
        valor.sprite.scale.set(LARGURA_DO_VALOR * pulo, ALTURA_DO_VALOR * pulo, 1);
        valor.sprite.material.opacity = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);
      },
      atraso,
    );
  }
}
