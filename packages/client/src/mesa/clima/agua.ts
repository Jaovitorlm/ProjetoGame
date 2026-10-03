// Água da enchente em volta do tabuleiro: ondas na superfície, peixinhos nadando e o balanço de quem está boiando.
// As contas são puras (testáveis); a parte com WebGL só aplica o resultado.
import {
  BufferGeometry, ConeGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, Path, PlaneGeometry, Shape, ShapeGeometry,
  SphereGeometry, type Material,
} from 'three';
import { suavizar } from '../trajetoria';
import type { Recursos } from '../objetos';

/** Lado da área de ondas (o resto da mesa é uma lâmina plana, sem ondas, que emenda sem emenda visível). */
export const LADO_DA_AREA_ONDULADA = 40;
const RAIO_DAS_ONDAS = LADO_DA_AREA_ONDULADA / 2;
/** Tamanho, em unidades da mesa, de uma repetição da textura de brilho. */
export const TAMANHO_DA_TEXTURA = 8.5;

/**
 * Altura da superfície em (x, z): ondas largas que se cruzam mais anéis que se abrem a partir do tabuleiro, como se
 * ele estivesse marolando a água. Vai a zero na borda da área ondulada, para emendar com a lâmina plana.
 */
export function alturaDaAgua(x: number, z: number, t: number, amplitude: number): number {
  const r = Math.hypot(x, z);
  const soma =
    Math.sin(x * 1.1 + t * 1.3) + 0.7 * Math.sin(z * 0.9 - t * 1.1) + 0.5 * Math.sin((x + z) * 1.7 + t * 1.9) + 0.9 * Math.sin(r * 1.6 - t * 2.2);
  const borda = suavizar(Math.min(1, Math.max(0, (RAIO_DAS_ONDAS * 0.95 - r) / 4)));
  return (amplitude * soma * borda) / 3.1;
}

/** Quanto o tabuleiro boia (0 a 1) conforme a água sobe: só começa a se mexer quando a água já chegou nele. */
export function fatorDeBoia(enchente: number): number {
  return suavizar(Math.min(1, Math.max(0, (enchente - 0.35) / 0.65)));
}

export interface Balanco {
  y: number;
  inclinacaoX: number;
  inclinacaoZ: number;
}

/** Subida e descida lentas e uma inclinação de leve, como um barco parado. */
export function balancoDaMesa(t: number, fator: number, saida: Balanco = { y: 0, inclinacaoX: 0, inclinacaoZ: 0 }): Balanco {
  saida.y = fator * (0.045 + 0.03 * Math.sin(t * 0.9));
  saida.inclinacaoX = fator * 0.005 * Math.sin(t * 0.7 + 1);
  saida.inclinacaoZ = fator * 0.006 * Math.sin(t * 0.55);
  return saida;
}

export interface PosicaoDoPeixe {
  x: number;
  z: number;
  /** Giro em Y: o nariz do peixe (eixo +x) aponta para onde ele vai. */
  giro: number;
}

function ponto(i: number, t: number): [number, number] {
  const sentido = i % 2 ? -1 : 1;
  const angulo = t * (0.16 + 0.05 * (i % 4)) * sentido + i * 2.4;
  const raio = 7 + 1.4 * (i % 3) + 0.7 * Math.sin(t * 0.37 + i * 1.3);
  return [Math.cos(angulo) * raio, Math.sin(angulo) * raio];
}

/** Peixe `i` nadando em voltas largas e irregulares em torno do tabuleiro. */
export function posicaoDoPeixe(i: number, t: number, saida: PosicaoDoPeixe = { x: 0, z: 0, giro: 0 }): PosicaoDoPeixe {
  const [x, z] = ponto(i, t);
  const [x2, z2] = ponto(i, t + 0.05);
  saida.x = x;
  saida.z = z;
  saida.giro = Math.atan2(-(z2 - z), x2 - x);
  return saida;
}

/** Velocidade (unidades da mesa por segundo) com que a frente da enchente anda a partir da Rondon. */
export const VELOCIDADE_DA_ENCHENTE = 3.4;
/** Largura da frente: a água vai subindo ao longo desta distância, sem degrau. */
export const LARGURA_DA_FRENTE = 6;

/** A frente da enchente: nasce na origem e se abre em círculo. */
export interface Frente {
  origemX: number;
  origemZ: number;
  raio: number;
}

/** Quanto da água já chegou numa distância da origem: 0 (seco) a 1 (nível cheio), com subida suave. */
export function cobertura(distancia: number, raio: number): number {
  return suavizar(Math.min(1, Math.max(0, (raio - distancia) / LARGURA_DA_FRENTE)));
}

export function coberturaNoPonto(frente: Frente, x: number, z: number): number {
  return cobertura(Math.hypot(x - frente.origemX, z - frente.origemZ), frente.raio);
}

/** A grade de ondas: um plano horizontal com vértices suficientes para a ondulação aparecer. */
export function criarGradeDeOndas(
  rec: Recursos,
  segmentos: number,
): { geometria: BufferGeometry; atualizar: (t: number, amplitude: number, frente: Frente, nivelBaixo: number, nivelAlto: number) => void } {
  const geometria = rec.geo(new PlaneGeometry(LADO_DA_AREA_ONDULADA, LADO_DA_AREA_ONDULADA, segmentos, segmentos));
  geometria.rotateX(-Math.PI / 2);
  const posicoes = geometria.getAttribute('position');
  const uv = new Float32Array(posicoes.count * 2);
  for (let i = 0; i < posicoes.count; i++) {
    // A textura acompanha o mundo, para a lâmina plana em volta ter o mesmo brilho no mesmo lugar.
    uv[i * 2] = posicoes.getX(i) / TAMANHO_DA_TEXTURA;
    uv[i * 2 + 1] = posicoes.getZ(i) / TAMANHO_DA_TEXTURA;
  }
  geometria.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  return {
    geometria,
    atualizar(t, amplitude, frente, nivelBaixo, nivelAlto) {
      for (let i = 0; i < posicoes.count; i++) {
        const x = posicoes.getX(i);
        const z = posicoes.getZ(i);
        const c = coberturaNoPonto(frente, x, z);
        // Onde a água ainda não chegou, a lâmina fica escondida embaixo da mesa; onde chegou, sobe e ondula.
        posicoes.setY(i, nivelBaixo + (nivelAlto - nivelBaixo) * c + alturaDaAgua(x, z, t, amplitude) * c);
      }
      posicoes.needsUpdate = true;
      geometria.computeVertexNormals();
    },
  };
}

/** As quatro faixas de lâmina plana em volta da área ondulada, com a textura alinhada ao mundo. */
export function criarMoldura(rec: Recursos, material: Material, ladoTotal: number): Mesh[] {
  const folga = (ladoTotal - LADO_DA_AREA_ONDULADA) / 2;
  const meio = LADO_DA_AREA_ONDULADA / 2 + folga / 2;
  const faixas: [number, number, number, number][] = [
    [ladoTotal, folga, 0, -meio],
    [ladoTotal, folga, 0, meio],
    [folga, LADO_DA_AREA_ONDULADA, -meio, 0],
    [folga, LADO_DA_AREA_ONDULADA, meio, 0],
  ];
  return faixas.map(([largura, profundidade, cx, cz]) => {
    const g = rec.geo(new PlaneGeometry(largura, profundidade));
    g.rotateX(-Math.PI / 2);
    g.translate(cx, 0, cz);
    const p = g.getAttribute('position');
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      uv[i * 2] = p.getX(i) / TAMANHO_DA_TEXTURA;
      uv[i * 2 + 1] = p.getZ(i) / TAMANHO_DA_TEXTURA;
    }
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    return new Mesh(g, material);
  });
}

const CORES_DOS_PEIXES = [0xff8a3d, 0xd7e6f2, 0xffd23d, 0xff6f91];

/** Peixinhos de formas simples: corpo oval, rabo em cone e nada mais. Cada um é um grupo com o rabo separado para abanar. */
export function criarPeixes(rec: Recursos, quantos: number): { grupo: Group; rabos: Group[]; peixes: Group[] } {
  const corpo = rec.geo(new SphereGeometry(1, 8, 6));
  corpo.scale(0.26, 0.1, 0.085);
  const rabo = rec.geo(new ConeGeometry(0.1, 0.2, 4));
  // O cone aponta para +y: deita e vira para trás (-x), com a ponta junto do corpo.
  rabo.rotateZ(Math.PI / 2);
  rabo.translate(-0.12, 0, 0);
  const materiais = CORES_DOS_PEIXES.map((cor) => rec.seguir(new MeshLambertMaterial({ color: cor })));
  const grupo = new Group();
  const peixes: Group[] = [];
  const rabos: Group[] = [];
  for (let i = 0; i < quantos; i++) {
    const material = materiais[i % materiais.length]!;
    const peixe = new Group();
    peixe.add(new Mesh(corpo, material));
    const base = new Group();
    base.position.x = -0.24;
    base.add(new Mesh(rabo, material));
    peixe.add(base);
    peixe.scale.setScalar(1.2 + (i % 3) * 0.25);
    grupo.add(peixe);
    peixes.push(peixe);
    rabos.push(base);
  }
  return { grupo, rabos, peixes };
}

/** Faixa de espuma em volta do tabuleiro, na linha d'água: dá a ideia de que a mesa está dentro da água. */
export function criarEspuma(rec: Recursos, lado: number): { malha: Mesh; material: MeshBasicMaterial } {
  const fora = lado / 2 + 0.55;
  const dentro = lado / 2 - 0.02;
  const forma = new Shape();
  forma.moveTo(-fora, -fora);
  forma.lineTo(fora, -fora);
  forma.lineTo(fora, fora);
  forma.lineTo(-fora, fora);
  forma.closePath();
  const buraco = new Path();
  buraco.moveTo(-dentro, -dentro);
  buraco.lineTo(-dentro, dentro);
  buraco.lineTo(dentro, dentro);
  buraco.lineTo(dentro, -dentro);
  buraco.closePath();
  forma.holes.push(buraco);
  const geometria = rec.geo(new ShapeGeometry(forma));
  geometria.rotateX(-Math.PI / 2);
  const material = rec.seguir(new MeshBasicMaterial({ color: 0xf2f9ff, transparent: true, opacity: 0, depthWrite: false }));
  const malha = new Mesh(geometria, material);
  malha.renderOrder = 2;
  return { malha, material };
}
