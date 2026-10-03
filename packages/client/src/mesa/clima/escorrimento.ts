// Água descendo da Rondon Pacheco: o tabuleiro está mais alto que a mesa, então a enchente começa como uma cachoeirinha
// que cai da borda da avenida, com gotas soltando e respingo embaixo. De lá a água se espalha pela mesa (ver agua.ts).
import {
  BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, RingGeometry,
} from 'three';
import { CANTO, LARGURA_CASA, PISO, TOPO, poseDaCasa } from '../geometria';
import type { Recursos } from '../objetos';
import { texturaDeEscorrimento, texturaDoHalo } from './texturasClima';

/** A casa da Av. Rondon Pacheco: de onde a enchente nasce. */
export const CASA_DA_ENCHENTE = 34;
const GOTAS = 22;
const ALTURA_DA_QUEDA = TOPO - PISO;

export interface OrigemDaEnchente {
  /** Ponto da borda do tabuleiro em frente à Rondon, onde a água cai. */
  x: number;
  z: number;
  /** Direção de fora do tabuleiro nesse ponto. */
  saidaX: number;
  saidaZ: number;
  giro: number;
}

export function origemDaEnchente(): OrigemDaEnchente {
  const pose = poseDaCasa(CASA_DA_ENCHENTE);
  // O eixo local +z da casa aponta para fora do tabuleiro; a casa tem CANTO de comprimento e o centro dela fica a CANTO/2 da borda.
  const saidaX = Math.sin(pose.giro);
  const saidaZ = Math.cos(pose.giro);
  const afastar = CANTO / 2 + 0.05;
  return { x: pose.x + saidaX * afastar, z: pose.z + saidaZ * afastar, saidaX, saidaZ, giro: pose.giro };
}

/** Posição da gota `i` da cachoeira em `t`: cai com aceleração e abre um pouco para fora. */
export function posicaoDaGota(i: number, t: number): { altura: number; afastamento: number; lado: number } {
  const ciclo = (t * 0.9 + (i / GOTAS)) % 1;
  return {
    altura: TOPO - ciclo * ciclo * ALTURA_DA_QUEDA,
    afastamento: 0.03 + ciclo * 0.22,
    lado: ((i * 0.6180339) % 1 - 0.5) * LARGURA_CASA * 0.85,
  };
}

export interface Cachoeira {
  grupo: Group;
  /** `intensidade` de 0 a 1: quanto a água corre (sobe ao começar a chuva). */
  atualizar(dt: number, t: number, intensidade: number): void;
}

export function criarCachoeiraDaRondon(rec: Recursos): Cachoeira {
  const origem = origemDaEnchente();
  const grupo = new Group();
  grupo.position.set(origem.x, 0, origem.z);
  grupo.rotation.y = origem.giro;

  const mapa = rec.textura(texturaDeEscorrimento());
  mapa.repeat.set(2, 1.2);
  const material = rec.seguir(new MeshBasicMaterial({ map: mapa, color: 0xb6dcff, transparent: true, opacity: 0.6, side: DoubleSide, depthWrite: false }));
  const lencol = new Mesh(rec.geo(new PlaneGeometry(LARGURA_CASA * 0.9, ALTURA_DA_QUEDA)), material);
  lencol.position.set(0, (TOPO + PISO) / 2, 0.02);
  grupo.add(lencol);

  // Gotas soltas caindo ao lado do lençol.
  const pos = new Float32Array(GOTAS * 3);
  const geoGotas = rec.geo(new BufferGeometry());
  const atributo = new BufferAttribute(pos, 3);
  geoGotas.setAttribute('position', atributo);
  const gotas = new Points(
    geoGotas,
    rec.seguir(new PointsMaterial({ color: 0xe6f3ff, size: 0.1, map: rec.textura(texturaDoHalo()), transparent: true, opacity: 0.9, depthWrite: false })),
  );
  gotas.frustumCulled = false;
  grupo.add(gotas);

  // Marolas no pé da queda: três anéis que se abrem e somem, defasados.
  const geoAnel = rec.geo(new RingGeometry(0.6, 1, 20));
  const aneis = [0, 1, 2].map(() => {
    const mat = rec.seguir(new MeshBasicMaterial({ color: 0xeaf5ff, transparent: true, opacity: 0, depthWrite: false }));
    const anel = new Mesh(geoAnel, mat);
    anel.rotation.x = -Math.PI / 2;
    anel.position.set(0, PISO + 0.02, 0.3);
    grupo.add(anel);
    return { anel, mat };
  });

  return {
    grupo,
    atualizar(dt, t, intensidade) {
      mapa.offset.y -= dt * 1.4;
      material.opacity = 0.6 * intensidade;
      for (let i = 0; i < GOTAS; i++) {
        const g = posicaoDaGota(i, t);
        pos[i * 3] = g.lado;
        pos[i * 3 + 1] = g.altura;
        pos[i * 3 + 2] = g.afastamento;
      }
      atributo.needsUpdate = true;
      aneis.forEach(({ anel, mat }, k) => {
        const fase = (t * 0.8 + k / 3) % 1;
        const raio = 0.15 + fase * 0.9;
        anel.scale.set(raio * 1.4, raio, 1);
        mat.opacity = 0.7 * (1 - fase) * intensidade;
      });
    },
  };
}
