// Muitas chuvas: chuva, água subindo sobre o tabuleiro, Rondon Pacheco mais funda, CEMIG no escuro e relâmpagos.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, PlaneGeometry,
} from 'three';
import { iniciarChuva, pararChuva, somClima } from '../../lib/som';
import { CANTO, LARGURA_CASA, TOPO, poseDaCasa } from '../geometria';
import { Recursos } from '../objetos';
import { misturar, suavizar } from '../trajetoria';
import type { ContextoDoClima, EfeitoDeClima } from './tipos';

const POS_RONDON = 34;
const POS_CEMIG = 12;
const ALCANCE = 13;
const ALTURA = 14;
const VELOCIDADE_DA_GOTA = 16;
const SEGUNDOS_PARA_ENCHER = 6;
const NIVEL_BAIXO = -0.6;
const NIVEL_ALTO = TOPO + 0.03;

export function criarChuvas(ctx: ContextoDoClima): EfeitoDeClima {
  const rec = new Recursos();
  const grupo = new Group();

  const n = ctx.orcamento.gotas;
  const gotas = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const x = (Math.random() - 0.5) * ALCANCE * 2;
    const z = (Math.random() - 0.5) * ALCANCE * 2;
    const y = Math.random() * ALTURA;
    gotas.set([x, y, z, x + 0.06, y - 0.4, z], i * 6);
  }
  const geometria = rec.geo(new BufferGeometry());
  const atributo = new BufferAttribute(gotas, 3);
  geometria.setAttribute('position', atributo);
  grupo.add(new LineSegments(geometria, rec.seguir(new LineBasicMaterial({ color: 0xbcd6ff, transparent: true, opacity: 0.55 }))));

  const agua = new Mesh(
    rec.geo(new PlaneGeometry(60, 60)),
    rec.seguir(new MeshLambertMaterial({ color: 0x3f78b0, transparent: true, opacity: 0.38, depthWrite: false })),
  );
  agua.rotation.x = -Math.PI / 2;
  agua.position.y = NIVEL_BAIXO;
  grupo.add(agua);

  const rondon = poseDaCasa(POS_RONDON);
  const rondonFundo = new Mesh(
    rec.geo(new BoxGeometry(LARGURA_CASA, 0.16, CANTO)),
    rec.seguir(new MeshBasicMaterial({ color: 0x1d5a9a, transparent: true, opacity: 0.6, depthWrite: false })),
  );
  rondonFundo.position.set(rondon.x, TOPO + 0.08, rondon.z);
  rondonFundo.rotation.y = rondon.giro;
  const cemig = poseDaCasa(POS_CEMIG);
  const apagao = new Mesh(
    rec.geo(new PlaneGeometry(LARGURA_CASA, CANTO)),
    rec.seguir(new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.6, depthWrite: false })),
  );
  apagao.position.set(cemig.x, TOPO + 0.02, cemig.z);
  apagao.rotation.set(-Math.PI / 2, 0, 0);
  apagao.rotation.order = 'YXZ';
  apagao.rotation.y = cemig.giro;
  grupo.add(rondonFundo, apagao);

  let local = 0;
  let proximoRelampago = 3 + Math.random() * 3;
  let trovaoEm = -1;
  iniciarChuva();

  return {
    grupo,
    atualizar(dt) {
      local += dt;
      const queda = VELOCIDADE_DA_GOTA * dt;
      for (let i = 0; i < n; i++) {
        const k = i * 6;
        gotas[k + 1] -= queda;
        gotas[k + 4] -= queda;
        if (gotas[k + 4] < -0.3) {
          gotas[k + 1] += ALTURA;
          gotas[k + 4] += ALTURA;
        }
      }
      atributo.needsUpdate = true;
      agua.position.y = misturar(NIVEL_BAIXO, NIVEL_ALTO, suavizar(local / SEGUNDOS_PARA_ENCHER));
      if (local >= proximoRelampago) {
        proximoRelampago = local + 5 + Math.random() * 5;
        if (ctx.orcamento.flashEClarao) {
          ctx.piscar(1);
          ctx.tremer(0.16);
        }
        trovaoEm = local + 0.3;
      }
      if (trovaoEm >= 0 && local >= trovaoEm) {
        trovaoEm = -1;
        somClima('trovao');
      }
    },
    dispose() {
      pararChuva();
      rec.dispose();
    },
  };
}
