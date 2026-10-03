// Árvores secas do cerrado: tronco grosso e torto, galhos retorcidos que se abrem baixo e pouquíssima folha amarelada.
// Cada variante é uma malha só (galhos mesclados) e as árvores da mesa compartilham geometria e material.
import { CylinderGeometry, IcosahedronGeometry, Matrix4, Mesh, MeshLambertMaterial, Quaternion, Vector3, type BufferGeometry, type Group } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { criarSorteio } from '../../lib/sorteio';
import type { Recursos } from '../objetos';

const VARIANTES = 3;
const ALTURA_DA_ARVORE = 2.6;
const CASCA = 0x6b5239;
const FOLHA_SECA = 0x8a7436;

function ramo(origem: Vector3, direcao: Vector3, comprimento: number, raioBase: number, raioTopo: number): BufferGeometry {
  const g = new CylinderGeometry(raioTopo, raioBase, comprimento, 5);
  g.translate(0, comprimento / 2, 0);
  const rotacao = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direcao.clone().normalize());
  g.applyMatrix4(new Matrix4().compose(origem, rotacao, new Vector3(1, 1, 1)));
  return g;
}

function folhaSeca(centro: Vector3, tamanho: number): BufferGeometry {
  const g = new IcosahedronGeometry(tamanho, 0);
  g.scale(1, 0.4, 1);
  g.translate(centro.x, centro.y, centro.z);
  return g;
}

interface Variante {
  galhos: BufferGeometry;
  folhas: BufferGeometry;
}

function unir(lista: BufferGeometry[]): BufferGeometry {
  const unida = mergeGeometries(lista.map((g) => (g.index ? g.toNonIndexed() : g)))!;
  lista.forEach((g) => g.dispose());
  return unida;
}

/** Uma árvore: tronco em duas dobras e galhos que se bifurcam três vezes, com poucos tufos secos nas pontas. */
function construirVariante(semente: number): Variante {
  const sorteio = criarSorteio(semente);
  const galhos: BufferGeometry[] = [];
  const folhas: BufferGeometry[] = [];

  const crescer = (origem: Vector3, direcao: Vector3, comprimento: number, raio: number, nivel: number): void => {
    galhos.push(ramo(origem, direcao, comprimento, raio, raio * 0.62));
    const fim = origem.clone().addScaledVector(direcao.clone().normalize(), comprimento);
    if (nivel === 0) {
      if (sorteio() < 0.55) folhas.push(folhaSeca(fim, 0.1 + sorteio() * 0.09));
      return;
    }
    const filhos = nivel === 3 ? 3 : 2;
    for (let i = 0; i < filhos; i++) {
      const nova = direcao.clone().normalize();
      // Galho retorcido: abre para os lados e sobe menos a cada nível.
      nova.x += (sorteio() - 0.5) * 1.5;
      nova.z += (sorteio() - 0.5) * 1.5;
      nova.y = Math.max(0.15, nova.y * 0.8 + (sorteio() - 0.3) * 0.4);
      crescer(fim, nova, comprimento * (0.68 + sorteio() * 0.12), raio * 0.62, nivel - 1);
    }
  };

  // Tronco: duas dobras para ficar torto.
  const base = new Vector3(0, 0, 0);
  const primeira = new Vector3((sorteio() - 0.5) * 0.5, 1, (sorteio() - 0.5) * 0.5);
  galhos.push(ramo(base, primeira, ALTURA_DA_ARVORE * 0.38, 0.13, 0.1));
  const meio = primeira.clone().normalize().multiplyScalar(ALTURA_DA_ARVORE * 0.38);
  const segunda = new Vector3((sorteio() - 0.5) * 0.7, 1, (sorteio() - 0.5) * 0.7);
  galhos.push(ramo(meio, segunda, ALTURA_DA_ARVORE * 0.3, 0.1, 0.075));
  const alto = meio.clone().addScaledVector(segunda.clone().normalize(), ALTURA_DA_ARVORE * 0.3);
  const abertura = 0.9 + sorteio() * 0.5;
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + sorteio();
    crescer(alto, new Vector3(Math.cos(ang) * abertura, 0.9, Math.sin(ang) * abertura), ALTURA_DA_ARVORE * 0.3, 0.075, 3);
  }
  return { galhos: unir(galhos), folhas: folhas.length ? unir(folhas) : new CylinderGeometry(0, 0, 0, 3) };
}

/** Fábrica de árvores secas: cada chamada devolve as malhas de uma árvore (tronco e folhas) de uma das variantes de forma. */
export function fabricaDeArvoresSecas(rec: Recursos): (variacao: number) => Mesh[] {
  const variantes = Array.from({ length: VARIANTES }, (_, i) => {
    const v = construirVariante(101 + i * 37);
    return { galhos: rec.geo(v.galhos), folhas: rec.geo(v.folhas) };
  });
  const casca = rec.seguir(new MeshLambertMaterial({ color: CASCA, flatShading: true }));
  const folha = rec.seguir(new MeshLambertMaterial({ color: FOLHA_SECA, flatShading: true }));
  return (variacao) => {
    const v = variantes[variacao % VARIANTES]!;
    const tronco = new Mesh(v.galhos, casca);
    tronco.castShadow = true;
    return [tronco, new Mesh(v.folhas, folha)];
  };
}

/** Coloca as malhas de uma árvore num grupo, na posição, tamanho e giro dados. */
export function plantar(grupo: Group, malhas: Mesh[], x: number, z: number, escala: number, giro: number): void {
  for (const m of malhas) {
    m.position.set(x, 0, z);
    m.scale.setScalar(escala);
    m.rotation.y = giro;
    grupo.add(m);
  }
}
