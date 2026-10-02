// Casas afetadas pela festa: contorno luminoso pulsando em cada uma e a placa "FESTA! R$ 400" no Camaru.
import {
  AdditiveBlending, BoxGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Sprite, SpriteMaterial,
} from 'three';
import { CANTO, LARGURA_CASA, TOPO, poseDaCasa } from '../geometria';
import { criarFaiscas } from './confete';
import { CORES_NEON, modulo, pulsoDoHalo, type KitDaFesta, type ParteDaFesta } from './festa';
import { texturaDaPlacaDeFesta, texturaDoContornoDaCasa } from './texturasFesta';

export const CASA_DO_CAMARU = 38;
/** Camaru, Rodoviária, Aeroporto e os dois Distritos: as casas cujo aluguel a festa muda. */
const CASAS_AFETADAS = [CASA_DO_CAMARU, 35, 15, 1, 3];

export function criarCasasDaFesta(kit: KitDaFesta, grupo: Group): ParteDaFesta {
  const { rec, lento } = kit;
  const contorno = rec.textura(texturaDoContornoDaCasa());
  const geo = rec.geo(new PlaneGeometry(LARGURA_CASA + 0.12, CANTO + 0.12));
  const halos = CASAS_AFETADAS.map((pos, i) => {
    const pose = poseDaCasa(pos);
    const material = rec.seguir(
      new MeshBasicMaterial({ map: contorno, color: CORES_NEON[i], transparent: true, depthWrite: false, blending: AdditiveBlending }),
    );
    const pivo = new Group();
    pivo.position.set(pose.x, TOPO + 0.025, pose.z);
    pivo.rotation.y = pose.giro;
    const placa = new Mesh(geo, material);
    placa.rotation.x = -Math.PI / 2;
    placa.renderOrder = 4;
    pivo.add(placa);
    grupo.add(pivo);
    return { pivo, material, indice: i };
  });

  // Placa em pé sobre o Camaru, virada para a câmera padrão (como a faixa da Rondon).
  const pose = poseDaCasa(CASA_DO_CAMARU);
  const placaPivo = new Group();
  placaPivo.position.set(pose.x, 0, pose.z);
  const frente = rec.seguir(new MeshBasicMaterial({ map: rec.textura(texturaDaPlacaDeFesta('FESTA!', 'R$ 400')), side: DoubleSide }));
  const lado = rec.material(0x1a0b3a);
  const placa = new Mesh(rec.geo(new BoxGeometry(1.15, 0.58, 0.04)), [lado, lado, lado, lado, frente, frente]);
  placa.position.y = TOPO + 1.05;
  const poste = rec.geo(new CylinderGeometry(0.02, 0.02, 0.8, 6));
  const madeira = rec.material(0x2a2a3a);
  for (const x of [-0.45, 0.45]) {
    const p = new Mesh(poste, madeira);
    p.position.set(x, TOPO + 0.4, 0);
    placaPivo.add(p);
  }
  const brilho = new Sprite(rec.seguir(new SpriteMaterial({ map: kit.halo, color: 0xff4fd0, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false })));
  brilho.position.set(0, TOPO + 1.05, -0.05);
  brilho.scale.set(2.4, 1.6, 1);
  placaPivo.add(placa, brilho);
  grupo.add(placaPivo);
  const faiscas = criarFaiscas(kit, grupo, { x: pose.x, y: TOPO + 0.3, z: pose.z });

  return {
    atualizar(dt, t) {
      for (const h of halos) {
        const p = pulsoDoHalo(t, h.indice, lento);
        h.material.opacity = 0.45 + 0.55 * p;
        h.pivo.scale.setScalar(1 + 0.05 * p);
        h.material.color.setHex(CORES_NEON[modulo(h.indice + Math.floor(t * (lento ? 0.4 : 1)), CORES_NEON.length)]);
      }
      const p = pulsoDoHalo(t, 0, lento);
      placa.scale.setScalar(1 + 0.04 * p);
      brilho.material.opacity = 0.35 + 0.4 * p;
      faiscas.atualizar(dt, t);
    },
  };
}
