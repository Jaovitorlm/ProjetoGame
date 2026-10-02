// Boi de rodeio com peão (ilustração em papelão), dando a volta na mesa e pulando, com um brilho de festa embaixo.
import { AdditiveBlending, Group, Sprite, SpriteMaterial } from 'three';
import { PISO } from '../geometria';
import { criarPapelao } from '../modelos';
import { CORES_NEON, modulo, type KitDaFesta, type ParteDaFesta } from './festa';
import { pontoNoPercurso, type PontoDoPercurso } from './percurso';

const AFASTAMENTO_DO_BOI = 1;
const VOLTAS_POR_SEGUNDO_DO_BOI = 0.035;
const ALTURA_DO_BOI = 1.3;

export function criarBoi(kit: KitDaFesta, grupo: Group): ParteDaFesta {
  const { rec, lento, camera } = kit;
  const boi = new Group();
  const papelao = kit.cenario.boi ? criarPapelao(rec, kit.cenario.boi, ALTURA_DO_BOI) : null;
  if (papelao) boi.add(papelao);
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
      if (papelao) {
        // Fica de frente para a câmera e balança no ritmo dos pulos.
        papelao.rotation.y = Math.atan2(camera.position.x - ponto.x, camera.position.z - ponto.z);
        papelao.rotation.z = Math.sin(t * 4) * 0.08;
      }
      brilho.material.color.setHex(CORES_NEON[modulo(Math.floor(t * (lento ? 0.5 : 1.5)), CORES_NEON.length)]);
    },
  };
}
