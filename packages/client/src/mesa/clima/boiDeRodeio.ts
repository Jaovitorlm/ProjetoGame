// Boi de rodeio com peão, dando a volta na mesa e pulando, com um brilho de festa embaixo.
import {
  AdditiveBlending, BoxGeometry, ConeGeometry, Group, Mesh, MeshLambertMaterial, Sprite, SpriteMaterial,
} from 'three';
import { PISO } from '../geometria';
import { criarBoneco, criarKitDeFiguras } from './figuras';
import { CORES_NEON, modulo, type KitDaFesta, type ParteDaFesta } from './festa';
import { pontoNoPercurso, type PontoDoPercurso } from './percurso';

const AFASTAMENTO_DO_BOI = 1;
const VOLTAS_POR_SEGUNDO_DO_BOI = 0.035;

export function criarBoi(kit: KitDaFesta, grupo: Group): ParteDaFesta {
  const { rec, lento } = kit;
  const figuras = criarKitDeFiguras(rec);
  const boi = new Group();
  const branco = rec.material(0xeeeae0);
  const parte = (g: BoxGeometry | ConeGeometry, m: MeshLambertMaterial, x: number, y: number, z: number): Mesh => {
    const mesh = new Mesh(rec.geo(g), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    boi.add(mesh);
    return mesh;
  };
  parte(new BoxGeometry(1, 0.5, 0.45), branco, 0, 0.62, 0);
  parte(new BoxGeometry(0.25, 0.2, 0.3), branco, 0.25, 0.92, 0);
  parte(new BoxGeometry(0.32, 0.3, 0.3), rec.material(0xd8d2c4), 0.62, 0.74, 0);
  const chifre = rec.material(0x3b2f22);
  parte(new ConeGeometry(0.04, 0.2, 8), chifre, 0.62, 0.95, 0.14).rotation.x = -0.6;
  parte(new ConeGeometry(0.04, 0.2, 8), chifre, 0.62, 0.95, -0.14).rotation.x = 0.6;
  const perna = rec.geo(new BoxGeometry(0.11, 0.42, 0.11));
  const pernas = [[0.35, 0.16], [0.35, -0.16], [-0.35, 0.16], [-0.35, -0.16]].map(([x, z]) => {
    const p = new Mesh(perna, rec.material(0xcfc8b8));
    p.position.set(x, 0.3, z);
    boi.add(p);
    return p;
  });
  const peao = criarBoneco(figuras, rec.material(0xff9f0a), rec.material(0xc08a62), { chapeu: rec.material(0xd8c08a) });
  peao.position.set(-0.05, 0.85, 0);
  peao.scale.setScalar(0.85);
  boi.add(peao);
  grupo.add(boi);

  const brilho = new Sprite(rec.seguir(new SpriteMaterial({ map: kit.halo, color: 0xffb02e, transparent: true, opacity: 0.6, depthWrite: false, blending: AdditiveBlending })));
  brilho.scale.set(2.2, 2.2, 1);
  brilho.position.y = 0.2;
  boi.add(brilho);

  const ponto: PontoDoPercurso = { x: 0, z: 0, giro: 0 };
  return {
    atualizar(_dt, t) {
      pontoNoPercurso(t * VOLTAS_POR_SEGUNDO_DO_BOI, AFASTAMENTO_DO_BOI, ponto);
      const pulo = Math.abs(Math.sin(t * 4));
      boi.position.set(ponto.x, PISO + pulo * 0.3, ponto.z);
      boi.rotation.y = ponto.giro;
      boi.rotation.z = Math.sin(t * 4) * 0.08;
      pernas.forEach((p, i) => (p.rotation.z = Math.sin(t * 8 + i * Math.PI) * 0.5));
      peao.rotation.z = Math.sin(t * 4 + 1) * 0.25;
      brilho.material.color.setHex(CORES_NEON[modulo(Math.floor(t * (lento ? 0.5 : 1.5)), CORES_NEON.length)]);
    },
  };
}
