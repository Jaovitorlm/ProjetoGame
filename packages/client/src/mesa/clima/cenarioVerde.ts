// Cenário verde em volta da mesa (dia normal e volta às aulas): árvores de copa redonda, arbustos, canteiros de flores e,
// no campus, postes de luz e bancos. Cada tipo é uma malha só com cor por vértice (poucas chamadas de desenho) e é
// repetido pela mesa com as posições de `espalhar`.
import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, Matrix4, Mesh, MeshLambertMaterial,
  SphereGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { criarSorteio } from '../../lib/sorteio';
import { LADO, PISO } from '../geometria';
import type { Recursos } from '../objetos';
import { espalhar } from './espalhar';

const TRONCO = 0x77573a;
const VERDES = [0x3f9a3a, 0x58ad45, 0x2e8040, 0x6bb84a];
const CORES_DAS_FLORES = [0xff5d73, 0xffd23d, 0xffffff, 0xff9ad5, 0xb48cff, 0xff9a3c];

/** Pinta a geometria inteira de uma cor (atributo por vértice) e a devolve sem índice, pronta para mesclar. */
function colorida(g: BufferGeometry, cor: number): BufferGeometry {
  const sem = g.index ? g.toNonIndexed() : g;
  if (sem !== g) g.dispose();
  const c = new Color(cor);
  const n = sem.getAttribute('position').count;
  const cores = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) cores.set([c.r, c.g, c.b], i * 3);
  sem.setAttribute('color', new Float32BufferAttribute(cores, 3));
  return sem;
}

function mover<T extends BufferGeometry>(g: T, x: number, y: number, z: number): T {
  g.applyMatrix4(new Matrix4().makeTranslation(x, y, z));
  return g;
}

function arvore(semente: number, verde: number): BufferGeometry {
  const sorteio = criarSorteio(semente);
  const partes: BufferGeometry[] = [];
  const altura = 1.1 + sorteio() * 0.4;
  partes.push(mover(colorida(new CylinderGeometry(0.1, 0.17, altura, 7), TRONCO), 0, altura / 2, 0));
  for (let i = 0; i < 5; i++) {
    const r = 0.55 + sorteio() * 0.3;
    const g = new IcosahedronGeometry(r, 1);
    g.scale(1, 0.85, 1);
    const variacao = i % 2 ? verde : VERDES[(VERDES.indexOf(verde) + 1) % VERDES.length]!;
    partes.push(mover(colorida(g, variacao), (sorteio() - 0.5) * 0.9, altura + 0.35 + sorteio() * 0.55, (sorteio() - 0.5) * 0.9));
  }
  return mergeGeometries(partes)!;
}

function arbusto(semente: number): BufferGeometry {
  const sorteio = criarSorteio(semente);
  const partes: BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) {
    const g = new IcosahedronGeometry(0.28 + sorteio() * 0.14, 1);
    g.scale(1, 0.8, 1);
    partes.push(mover(colorida(g, VERDES[Math.floor(sorteio() * VERDES.length)]!), (sorteio() - 0.5) * 0.7, 0.2, (sorteio() - 0.5) * 0.7));
  }
  return mergeGeometries(partes)!;
}

/** Um canteiro: muda de capim com 7 a 10 flores de cores variadas em hastes finas. */
function canteiro(semente: number): BufferGeometry {
  const sorteio = criarSorteio(semente);
  const partes: BufferGeometry[] = [];
  const flores = 7 + Math.floor(sorteio() * 4);
  for (let i = 0; i < flores; i++) {
    const x = (sorteio() - 0.5) * 0.9;
    const z = (sorteio() - 0.5) * 0.9;
    const alto = 0.18 + sorteio() * 0.2;
    partes.push(mover(colorida(new CylinderGeometry(0.012, 0.012, alto, 4), 0x3d8f3a), x, alto / 2, z));
    partes.push(mover(colorida(new SphereGeometry(0.06 + sorteio() * 0.03, 6, 5), CORES_DAS_FLORES[Math.floor(sorteio() * CORES_DAS_FLORES.length)]!), x, alto + 0.03, z));
  }
  return mergeGeometries(partes)!;
}

function poste(): BufferGeometry {
  return mergeGeometries([
    mover(colorida(new CylinderGeometry(0.04, 0.06, 1.7, 6), 0x3a3f4a), 0, 0.85, 0),
    mover(colorida(new CylinderGeometry(0.2, 0.2, 0.06, 8), 0x3a3f4a), 0, 1.72, 0),
    mover(colorida(new SphereGeometry(0.17, 8, 6), 0xfff0b0), 0, 1.86, 0),
  ])!;
}

function banco(): BufferGeometry {
  return mergeGeometries([
    mover(colorida(new BoxGeometry(1.1, 0.07, 0.38), 0x9a6b3f), 0, 0.42, 0),
    mover(colorida(new BoxGeometry(1.1, 0.34, 0.06), 0x9a6b3f), 0, 0.66, -0.17),
    mover(colorida(new BoxGeometry(0.07, 0.42, 0.34), 0x3a3f4a), -0.48, 0.21, 0),
    mover(colorida(new BoxGeometry(0.07, 0.42, 0.34), 0x3a3f4a), 0.48, 0.21, 0),
  ])!;
}

export interface OpcoesDoCenarioVerde {
  arvores: number;
  arbustos: number;
  canteiros: number;
  /** Só no campus. */
  postes?: number;
  bancos?: number;
  semente: number;
}

/** Coroa de cenário em volta do tabuleiro. As árvores ficam mais longe; arbustos, flores e bancos, mais perto. */
export function criarCenarioVerde(rec: Recursos, opcoes: OpcoesDoCenarioVerde): Group {
  const grupo = new Group();
  const material = rec.seguir(new MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  const vazio = LADO / 2 + 0.9;

  const colocar = (geometria: BufferGeometry, posicoes: { x: number; z: number; tamanho: number; giro: number }[], escalaMin: number, escalaMax: number, sombra = false) => {
    rec.geo(geometria);
    for (const p of posicoes) {
      const malha = new Mesh(geometria, material);
      malha.position.set(p.x, PISO, p.z);
      malha.scale.setScalar(escalaMin + p.tamanho * (escalaMax - escalaMin));
      malha.rotation.y = p.giro;
      malha.castShadow = sombra;
      grupo.add(malha);
    }
  };

  // Cada variante de árvore recebe uma parte das posições.
  const pontosDasArvores = espalhar(opcoes.arvores, 7.5, 15, 2.6, opcoes.semente, vazio + 0.6);
  VERDES.slice(0, 3).forEach((verde, i) => {
    colocar(arvore(opcoes.semente + i * 11, verde), pontosDasArvores.filter((_, k) => k % 3 === i), 0.9, 1.45, true);
  });
  colocar(arbusto(opcoes.semente + 5), espalhar(opcoes.arbustos, 6.3, 14, 1.6, opcoes.semente + 1, vazio), 0.8, 1.5);
  colocar(canteiro(opcoes.semente + 9), espalhar(opcoes.canteiros, 6.2, 13, 1.8, opcoes.semente + 2, vazio), 0.9, 1.5);
  if (opcoes.postes) colocar(poste(), espalhar(opcoes.postes, 6.5, 12, 4, opcoes.semente + 3, vazio), 1, 1.1);
  if (opcoes.bancos) colocar(banco(), espalhar(opcoes.bancos, 6.5, 11, 3.5, opcoes.semente + 4, vazio), 1, 1.2);
  return grupo;
}
