// Bonequinhos de brinquedo para as cenas das estações (provisórios, feitos de formas simples).
import { BoxGeometry, CylinderGeometry, Group, Mesh, SphereGeometry, type BufferGeometry, type Material } from 'three';
import type { Recursos } from '../objetos';

export interface KitDeFiguras {
  corpo: BufferGeometry;
  cabeca: BufferGeometry;
  aba: BufferGeometry;
  copa: BufferGeometry;
  mochila: BufferGeometry;
}

export function criarKitDeFiguras(rec: Recursos): KitDeFiguras {
  return {
    corpo: rec.geo(new CylinderGeometry(0.12, 0.15, 0.42, 12)),
    cabeca: rec.geo(new SphereGeometry(0.11, 14, 10)),
    aba: rec.geo(new CylinderGeometry(0.2, 0.2, 0.025, 16)),
    copa: rec.geo(new CylinderGeometry(0.09, 0.11, 0.11, 12)),
    mochila: rec.geo(new BoxGeometry(0.18, 0.22, 0.1)),
  };
}

function malha(geometria: BufferGeometry, material: Material, y: number, z = 0): Mesh {
  const m = new Mesh(geometria, material);
  m.position.set(0, y, z);
  m.castShadow = true;
  return m;
}

/** Boneco de pé na origem, de frente para +z. Chapéu e mochila são opcionais. */
export function criarBoneco(kit: KitDeFiguras, camisa: Material, pele: Material, extra?: { chapeu?: Material; mochila?: Material }): Group {
  const g = new Group();
  g.add(malha(kit.corpo, camisa, 0.21), malha(kit.cabeca, pele, 0.53));
  if (extra?.chapeu) g.add(malha(kit.aba, extra.chapeu, 0.6), malha(kit.copa, extra.chapeu, 0.67));
  if (extra?.mochila) g.add(malha(kit.mochila, extra.mochila, 0.3, -0.15));
  return g;
}
