// Mato seco do cerrado: touceiras de capim palha (lâminas finas e dobradas, cada uma de uma cor de palha) e arbustinhos
// de galhos retorcidos sem folha. Cada variante é uma malha só (peças mescladas) e todas as da mesa dividem geometria e
// material.
import { BufferAttribute, Color, CylinderGeometry, DoubleSide, Matrix4, Mesh, MeshLambertMaterial, Quaternion, Vector3, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { criarSorteio } from '../../lib/sorteio';
import type { Recursos } from '../objetos';

const VARIANTES_DE_CAPIM = 4;
const VARIANTES_DE_ARBUSTO = 3;
const CORES_DA_PALHA = [0xc9a85a, 0xb8944a, 0xd8bb72, 0xa4823f, 0x8f7a3a].map((c) => new Color(c));
const COR_DO_GALHO = new Color(0x7a5f3c);

/** Pinta a peça inteira de uma cor (atributo `color` por vértice, para a malha mesclada ter várias cores). */
function pintar(g: BufferGeometry, cor: Color): BufferGeometry {
  const n = g.getAttribute('position').count;
  const cores = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) cor.toArray(cores, i * 3);
  g.setAttribute('color', new BufferAttribute(cores, 3));
  return g;
}

/** Um segmento fino e afilado a partir da origem, apontando para `direcao`. */
function segmento(origem: Vector3, direcao: Vector3, comprimento: number, raioBase: number, raioTopo: number, cor: Color): BufferGeometry {
  const g = new CylinderGeometry(raioTopo, raioBase, comprimento, 3, 1, true);
  g.translate(0, comprimento / 2, 0);
  const giro = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direcao.clone().normalize());
  g.applyMatrix4(new Matrix4().compose(origem, giro, new Vector3(1, 1, 1)));
  return pintar(g.toNonIndexed(), cor);
}

function unir(lista: BufferGeometry[]): BufferGeometry {
  const unida = mergeGeometries(lista)!;
  lista.forEach((g) => g.dispose());
  return unida;
}

/** Touceira: lâminas saindo de um miolo, abrindo para os lados e dobrando perto da ponta, como capim seco tombado. */
function construirCapim(semente: number): BufferGeometry {
  const sorteio = criarSorteio(semente);
  const pecas: BufferGeometry[] = [];
  const laminas = 16 + Math.floor(sorteio() * 8);
  for (let i = 0; i < laminas; i++) {
    const angulo = sorteio() * Math.PI * 2;
    const abertura = 0.12 + sorteio() * 0.5;
    const altura = 0.3 + sorteio() * 0.4;
    const cor = CORES_DA_PALHA[Math.floor(sorteio() * CORES_DA_PALHA.length)]!;
    const base = new Vector3((sorteio() - 0.5) * 0.1, 0, (sorteio() - 0.5) * 0.1);
    const subida = new Vector3(Math.cos(angulo) * abertura, 1, Math.sin(angulo) * abertura);
    const baixa = altura * 0.62;
    pecas.push(segmento(base, subida, baixa, 0.022, 0.014, cor));
    const meio = base.clone().addScaledVector(subida.clone().normalize(), baixa);
    // A ponta dobra para fora e para baixo.
    const ponta = new Vector3(Math.cos(angulo) * (abertura + 0.7), 0.7 - sorteio() * 0.4, Math.sin(angulo) * (abertura + 0.7));
    pecas.push(segmento(meio, ponta, altura * 0.5, 0.014, 0.002, cor));
  }
  return unir(pecas);
}

/** Arbustinho: galhos que se bifurcam duas vezes, sem folha, secos e quebradiços. */
function construirArbusto(semente: number): BufferGeometry {
  const sorteio = criarSorteio(semente);
  const pecas: BufferGeometry[] = [];
  const crescer = (origem: Vector3, direcao: Vector3, comprimento: number, raio: number, nivel: number): void => {
    pecas.push(segmento(origem, direcao, comprimento, raio, raio * 0.6, COR_DO_GALHO));
    if (nivel === 0) return;
    const fim = origem.clone().addScaledVector(direcao.clone().normalize(), comprimento);
    for (let i = 0; i < 2 + (nivel === 2 ? 1 : 0); i++) {
      const nova = direcao.clone().normalize();
      nova.x += (sorteio() - 0.5) * 1.3;
      nova.z += (sorteio() - 0.5) * 1.3;
      nova.y = Math.max(0.2, nova.y * 0.85 + (sorteio() - 0.3) * 0.4);
      crescer(fim, nova, comprimento * (0.7 + sorteio() * 0.15), raio * 0.6, nivel - 1);
    }
  };
  const hastes = 4 + Math.floor(sorteio() * 3);
  for (let i = 0; i < hastes; i++) {
    const angulo = (i / hastes) * Math.PI * 2 + sorteio() * 0.6;
    crescer(new Vector3(0, 0, 0), new Vector3(Math.cos(angulo) * 0.45, 1, Math.sin(angulo) * 0.45), 0.2 + sorteio() * 0.08, 0.022, 2);
  }
  return unir(pecas);
}

export type TipoDeMato = 'capim' | 'arbusto';

/** Fábrica de mato seco: cada chamada devolve uma malha nova (geometria e material compartilhados) de uma variante. */
export function fabricaDeMatoSeco(rec: Recursos): (tipo: TipoDeMato, variacao: number) => Mesh {
  const capins = Array.from({ length: VARIANTES_DE_CAPIM }, (_, i) => rec.geo(construirCapim(11 + i * 29)));
  const arbustos = Array.from({ length: VARIANTES_DE_ARBUSTO }, (_, i) => rec.geo(construirArbusto(53 + i * 17)));
  // Lâmina é oca e fina: dos dois lados, para não sumir de certos ângulos.
  const material = rec.seguir(new MeshLambertMaterial({ vertexColors: true, flatShading: true, side: DoubleSide }));
  return (tipo, variacao) => {
    const lista = tipo === 'capim' ? capins : arbustos;
    return new Mesh(lista[variacao % lista.length]!, material);
  };
}
