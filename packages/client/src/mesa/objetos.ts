// Objetos 3D provisórios feitos com formas do Three.js (a arte final dos peões e casinhas virá do Tripo).
import {
  BoxGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshLambertMaterial, SphereGeometry, TorusGeometry,
  type BufferGeometry, type Material, type Texture,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Peao } from '@bi/shared';
import { aplicarArteDosDados } from './arteMesa';
import { texturaDaFace } from './texturas';

/** Guarda tudo que usa memória da placa de vídeo para liberar de uma vez ao sair da partida. */
export class Recursos {
  private itens: { dispose(): void }[] = [];
  private descartado = false;

  /** Verdadeiro depois do `dispose`: quem carrega coisas de forma assíncrona não deve mais usá-las. */
  get liberado(): boolean {
    return this.descartado;
  }

  seguir<T extends { dispose(): void }>(item: T): T {
    this.itens.push(item);
    return item;
  }

  geo<T extends BufferGeometry>(g: T): T {
    return this.seguir(g);
  }

  material(cor: number): MeshLambertMaterial {
    return this.seguir(new MeshLambertMaterial({ color: cor }));
  }

  textura<T extends Texture>(t: T): T {
    return this.seguir(t);
  }

  dispose(): void {
    this.descartado = true;
    for (const item of this.itens) item.dispose();
    this.itens = [];
  }
}

type Posicionar = (m: Mesh) => void;

function malha(geo: BufferGeometry, mat: Material, ajustar?: Posicionar): Mesh {
  const m = new Mesh(geo, mat);
  m.castShadow = true;
  ajustar?.(m);
  return m;
}

/** Atalho: cria a malha, posiciona e adiciona ao grupo. */
function parte(grupo: Group, geo: BufferGeometry, mat: Material, x: number, y: number, z: number, ajustar?: Posicionar): Mesh {
  const m = malha(geo, mat, ajustar);
  m.position.set(x, y, z);
  grupo.add(m);
  return m;
}

function olhos(rec: Recursos, grupo: Group, y: number, z: number, afastar: number, raio = 0.028): void {
  const g = rec.geo(new SphereGeometry(raio, 8, 6));
  const m = rec.material(0x1b1b1b);
  parte(grupo, g, m, -afastar, y, z);
  parte(grupo, g, m, afastar, y, z);
}

function base(rec: Recursos, grupo: Group, cor: number): void {
  parte(grupo, rec.geo(new CylinderGeometry(0.3, 0.33, 0.09, 24)), rec.material(cor), 0, 0.045, 0);
  parte(grupo, rec.geo(new TorusGeometry(0.3, 0.03, 8, 24)), rec.material(0xffffff), 0, 0.09, 0, (m) => (m.rotation.x = Math.PI / 2));
}

/** Corpo de boneco simples (cone arredondado + cabeça). */
function boneco(rec: Recursos, grupo: Group, roupa: number, pele: number, x = 0, escala = 1): Group {
  const g = new Group();
  parte(g, rec.geo(new CylinderGeometry(0.09, 0.2, 0.46, 20)), rec.material(roupa), 0, 0.34, 0);
  parte(g, rec.geo(new SphereGeometry(0.15, 20, 14)), rec.material(pele), 0, 0.68, 0);
  olhos(rec, g, 0.7, 0.135, 0.06);
  g.position.set(x, 0.09, 0);
  g.scale.setScalar(escala);
  grupo.add(g);
  return g;
}

const CONSTRUTORES: Record<Peao, (rec: Recursos, g: Group) => void> = {
  periquito(rec, g) {
    const verde = rec.material(0x3fae49);
    parte(g, rec.geo(new SphereGeometry(0.22, 20, 16)), verde, 0, 0.36, 0, (m) => m.scale.set(1, 1.2, 0.95));
    parte(g, rec.geo(new SphereGeometry(0.15, 20, 14)), rec.material(0xf6d743), 0, 0.72, 0.02);
    parte(g, rec.geo(new ConeGeometry(0.045, 0.12, 10)), rec.material(0xe5484d), 0, 0.7, 0.17, (m) => (m.rotation.x = Math.PI / 2));
    olhos(rec, g, 0.76, 0.12, 0.07);
    const asa = rec.geo(new SphereGeometry(0.1, 12, 10));
    const asaMat = rec.material(0x2b8a37);
    parte(g, asa, asaMat, -0.21, 0.38, 0, (m) => m.scale.set(0.5, 1.2, 0.8));
    parte(g, asa, asaMat, 0.21, 0.38, 0, (m) => m.scale.set(0.5, 1.2, 0.8));
    parte(g, rec.geo(new ConeGeometry(0.07, 0.3, 8)), rec.material(0x1f7d2c), 0, 0.2, -0.2, (m) => (m.rotation.x = -2.2));
  },
  alexandre_pires(rec, g) {
    parte(g, rec.geo(new CylinderGeometry(0.045, 0.06, 0.46, 12)), rec.material(0x8c949e), 0, 0.32, 0);
    parte(g, rec.geo(new SphereGeometry(0.17, 20, 14)), rec.material(0xc9ced6), 0, 0.68, 0);
    parte(g, rec.geo(new TorusGeometry(0.17, 0.025, 8, 20)), rec.material(0x2b2f36), 0, 0.68, 0, (m) => (m.rotation.x = Math.PI / 2));
    parte(g, rec.geo(new SphereGeometry(0.1, 14, 10)), rec.material(0xe4572e), 0, 0.1, 0.18, (m) => m.scale.set(1.4, 0.7, 1));
  },
  grande_otelo(rec, g) {
    boneco(rec, g, 0x3a3f4a, 0x6b4630);
    const chapeu = rec.material(0x16161a);
    parte(g, rec.geo(new CylinderGeometry(0.2, 0.2, 0.035, 20)), chapeu, 0, 0.84, 0);
    parte(g, rec.geo(new CylinderGeometry(0.12, 0.13, 0.2, 20)), chapeu, 0, 0.95, 0);
    parte(g, rec.geo(new CylinderGeometry(0.133, 0.133, 0.04, 20)), rec.material(0xe5484d), 0, 0.89, 0);
  },
  pabllo_vittar(rec, g) {
    boneco(rec, g, 0xb04bd8, 0xe8b48f);
    parte(g, rec.geo(new SphereGeometry(0.19, 18, 14)), rec.material(0xff5fb0), 0, 0.72, -0.05, (m) => m.scale.set(1, 1.15, 0.9));
    const ouro = rec.material(0xf5c542);
    const aro = rec.seguir(new MeshLambertMaterial({ color: 0xf5c542, side: DoubleSide }));
    parte(g, rec.geo(new CylinderGeometry(0.14, 0.15, 0.06, 20, 1, true)), aro, 0, 0.88, 0);
    const ponta = rec.geo(new ConeGeometry(0.03, 0.09, 6));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      parte(g, ponta, ouro, Math.cos(a) * 0.14, 0.95, Math.sin(a) * 0.14);
    }
  },
  victor_leo(rec, g) {
    boneco(rec, g, 0x2e86de, 0xd9a47a, -0.14, 0.78);
    boneco(rec, g, 0xf08a24, 0xc08a62, 0.14, 0.78);
  },
  viola(rec, g) {
    const madeira = rec.material(0xb5651d);
    const escura = rec.material(0x3b2412);
    parte(g, rec.geo(new SphereGeometry(0.18, 18, 14)), madeira, 0, 0.25, 0, (m) => m.scale.set(1, 1, 0.45));
    parte(g, rec.geo(new SphereGeometry(0.14, 18, 14)), madeira, 0, 0.5, 0, (m) => m.scale.set(1, 1, 0.45));
    parte(g, rec.geo(new CylinderGeometry(0.05, 0.05, 0.02, 14)), escura, 0, 0.3, 0.085, (m) => (m.rotation.x = Math.PI / 2));
    parte(g, rec.geo(new BoxGeometry(0.06, 0.4, 0.05)), escura, 0, 0.88, 0);
    parte(g, rec.geo(new BoxGeometry(0.11, 0.12, 0.05)), escura, 0, 1.13, 0);
  },
  sabia(rec, g) {
    const marrom = rec.material(0x8a5a2b);
    parte(g, rec.geo(new SphereGeometry(0.24, 20, 16)), marrom, 0, 0.36, 0, (m) => m.scale.set(1, 1.05, 1.15));
    parte(g, rec.geo(new SphereGeometry(0.2, 18, 12)), rec.material(0xe8863a), 0, 0.3, 0.07, (m) => m.scale.set(0.9, 0.9, 0.9));
    parte(g, rec.geo(new SphereGeometry(0.14, 18, 14)), marrom, 0, 0.72, 0.1);
    parte(g, rec.geo(new ConeGeometry(0.04, 0.12, 8)), rec.material(0xf2c53d), 0, 0.71, 0.26, (m) => (m.rotation.x = Math.PI / 2));
    olhos(rec, g, 0.76, 0.2, 0.065, 0.025);
    parte(g, rec.geo(new BoxGeometry(0.12, 0.04, 0.34)), rec.material(0x6d4520), 0, 0.28, -0.3, (m) => (m.rotation.x = 0.4));
  },
};

/** Peão provisório: base na cor do jogador e um personagem de brinquedo diferente para cada um dos 7. */
export function criarPeao(rec: Recursos, tipo: Peao, cor: number): Group {
  const g = new Group();
  base(rec, g, cor);
  CONSTRUTORES[tipo](rec, g);
  return g;
}

/** Geometrias e materiais das construções e das moedas: criados uma vez e só referenciados a cada uso. */
export interface Kit {
  casa: BufferGeometry;
  telhado: BufferGeometry;
  predio: BufferGeometry;
  topo: BufferGeometry;
  janela: BufferGeometry;
  moeda: BufferGeometry;
  parede: Material;
  telhadoMat: Material;
  predioMat: Material;
  janelaMat: Material;
  moedaMat: Material;
}

export function criarKit(rec: Recursos): Kit {
  return {
    casa: rec.geo(new BoxGeometry(0.17, 0.13, 0.17)),
    telhado: rec.geo(new ConeGeometry(0.15, 0.11, 4)),
    predio: rec.geo(new BoxGeometry(0.5, 0.46, 0.2)),
    topo: rec.geo(new BoxGeometry(0.54, 0.05, 0.24)),
    janela: rec.geo(new BoxGeometry(0.06, 0.07, 0.02)),
    moeda: rec.geo(new CylinderGeometry(0.11, 0.11, 0.035, 16)),
    parede: rec.material(0xfff1d0),
    telhadoMat: rec.material(0xd64035),
    predioMat: rec.material(0x9fb4d6),
    janelaMat: rec.material(0xfff3b0),
    moedaMat: rec.seguir(new MeshLambertMaterial({ color: 0xf5c542, emissive: 0x6b4a00 })),
  };
}

/** Casinha de brinquedo: paredes claras e telhado vermelho. */
export function criarCasinha(kit: Kit): Group {
  const g = new Group();
  parte(g, kit.casa, kit.parede, 0, 0.065, 0);
  parte(g, kit.telhado, kit.telhadoMat, 0, 0.185, 0, (m) => (m.rotation.y = Math.PI / 4));
  return g;
}

/** Condomínio: prédio azul com janelinhas e topo vermelho. */
export function criarCondominio(kit: Kit): Group {
  const g = new Group();
  parte(g, kit.predio, kit.predioMat, 0, 0.23, 0);
  parte(g, kit.topo, kit.telhadoMat, 0, 0.485, 0);
  for (const x of [-0.16, 0, 0.16]) {
    for (const y of [0.14, 0.32]) parte(g, kit.janela, kit.janelaMat, x, y, 0.105);
  }
  return g;
}

export function criarMoeda(kit: Kit): Mesh {
  return malha(kit.moeda, kit.moedaMat);
}

/** Grande de propósito: na tela do celular o tabuleiro inteiro cabe em ~390 px, e o dado precisa ser visto rolando. */
export const LADO_DADO = 1.05;

/** Materiais das seis faces do dado, na ordem de `FACES_DO_CUBO`; os dois dados dividem os mesmos. */
export function materiaisDoDado(rec: Recursos, faces: readonly number[]): Material[] {
  const materiais = faces.map((v) => rec.seguir(new MeshLambertMaterial({ map: rec.textura(texturaDaFace(v)) })));
  aplicarArteDosDados(rec, materiais, faces);
  return materiais;
}

/** Dado de brinquedo (cantos arredondados). */
export function criarDado(geometria: BufferGeometry, materiais: Material[]): Group {
  const cubo = new Mesh(geometria, materiais);
  cubo.castShadow = true;
  const g = new Group();
  g.add(cubo);
  return g;
}

export function geometriaDoDado(rec: Recursos): BufferGeometry {
  return rec.geo(new RoundedBoxGeometry(LADO_DADO, LADO_DADO, LADO_DADO, 3, 0.14));
}

