// Muitas chuvas: chuva, água subindo e ondulando, respingos, poças, Rondon alagada, CEMIG sem energia e relâmpagos.
import {
  BufferAttribute, BufferGeometry, CircleGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, PlaneGeometry, RingGeometry,
} from 'three';
import { iniciarChuva, pararChuva, somClima, volumeDaChuva } from '../../lib/som';
import { LADO, TOPO, poseDaCasa } from '../geometria';
import { Recursos } from '../objetos';
import { nivelDaLamina, opacidadeDoAnel, PoolDeAneis, raioDoAnel } from './alagamento';
import { criarCemigApagada } from './cemigApagada';
import { criarRondonAlagada } from './rondonAlagada';
import { texturaDeOndas } from './texturasClima';
import type { ContextoDoClima, EfeitoDeClima } from './tipos';

const ALCANCE = 13;
const ALTURA = 14;
const VELOCIDADE_DA_GOTA = 16;
const SEGUNDOS_PARA_ENCHER = 6;
const NIVEL_BAIXO = -0.6;
const NIVEL_ALTO = TOPO + 0.03;
const DURACAO_DO_RESPINGO = 0.7;
const RAIO_DO_RESPINGO = 0.14;
/** Respingos e poças só caem dentro do tabuleiro. */
const META = LADO / 2 - 0.3;

export function criarChuvas(ctx: ContextoDoClima): EfeitoDeClima {
  const rec = new Recursos();
  const grupo = new Group();
  const reduzido = !ctx.orcamento.flashEClarao;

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

  // Lâmina geral: ondas de luz deslizando devagar na textura (sem mexer em vértices).
  const mapaOndas = rec.textura(texturaDeOndas());
  const agua = new Mesh(
    rec.geo(new PlaneGeometry(60, 60)),
    rec.seguir(new MeshLambertMaterial({ color: 0x5f93c4, map: mapaOndas, transparent: true, opacity: 0.38, depthWrite: false })),
  );
  agua.rotation.x = -Math.PI / 2;
  agua.position.y = NIVEL_BAIXO;
  grupo.add(agua);

  // Respingos: anéis curtos que nascem espalhados pelo tabuleiro quando as gotas "tocam" a água.
  const respingos = new PoolDeAneis(ctx.orcamento.respingos);
  const geoAnel = rec.geo(new RingGeometry(0.7, 1, 16));
  const aneis: Mesh[] = [];
  const matsAnel: MeshBasicMaterial[] = [];
  for (let i = 0; i < respingos.capacidade; i++) {
    const mat = rec.seguir(new MeshBasicMaterial({ color: 0xe8f3ff, transparent: true, opacity: 0, depthWrite: false }));
    const anel = new Mesh(geoAnel, mat);
    anel.rotation.x = -Math.PI / 2;
    anel.visible = false;
    aneis.push(anel);
    matsAnel.push(mat);
    grupo.add(anel);
  }

  // Poças: elipses claras em casas sorteadas, com brilho que oscila de leve.
  const matPoca = rec.seguir(new MeshBasicMaterial({ color: 0xb9dcff, transparent: true, opacity: 0.3, depthWrite: false }));
  const geoPoca = rec.geo(new CircleGeometry(1, 18));
  for (let i = 0; i < ctx.orcamento.pocas; i++) {
    const casa = poseDaCasa(1 + ((i * 7 + 3) % 39));
    const poca = new Mesh(geoPoca, matPoca);
    poca.rotation.x = -Math.PI / 2;
    poca.scale.set(0.16 + (i % 3) * 0.05, 0.1 + (i % 2) * 0.04, 1);
    poca.rotation.z = i * 1.3;
    poca.position.set(casa.x + ((i % 3) - 1) * 0.12, TOPO + 0.055, casa.z + ((i % 2) - 0.5) * 0.4);
    poca.renderOrder = 3;
    grupo.add(poca);
  }

  const rondon = criarRondonAlagada(ctx, rec);
  const cemig = criarCemigApagada(ctx, rec);
  grupo.add(rondon.grupo, cemig.grupo);

  let local = 0;
  let proximoRelampago = 3 + Math.random() * 3;
  let trovaoEm = -1;
  iniciarChuva();

  return {
    grupo,
    atualizar(dt, t) {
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
      const enchente = Math.min(1, local / SEGUNDOS_PARA_ENCHER);
      const nivel = nivelDaLamina(local, SEGUNDOS_PARA_ENCHER, NIVEL_BAIXO, NIVEL_ALTO);
      agua.position.y = nivel;
      mapaOndas.offset.x += dt * (reduzido ? 0.01 : 0.025);
      mapaOndas.offset.y += dt * (reduzido ? 0.006 : 0.016);

      respingos.avancar(dt);
      const taxa = (respingos.capacidade / DURACAO_DO_RESPINGO) * 0.8 * (nivel > TOPO - 0.1 ? 1 : 0);
      for (let q = respingos.quantosNascem(dt, taxa); q > 0; q--) {
        respingos.nascer((Math.random() * 2 - 1) * META, (Math.random() * 2 - 1) * META, DURACAO_DO_RESPINGO * (0.7 + Math.random() * 0.6));
      }
      const alturaDosAneis = Math.max(nivel, TOPO) + 0.012;
      for (let i = 0; i < respingos.capacidade; i++) {
        const p = respingos.progresso(i);
        aneis[i].visible = p >= 0;
        if (p < 0) continue;
        const r = Math.max(0.001, raioDoAnel(p, RAIO_DO_RESPINGO));
        aneis[i].scale.set(r, r, 1);
        aneis[i].position.set(respingos.x[i], alturaDosAneis, respingos.z[i]);
        matsAnel[i].opacity = opacidadeDoAnel(p, 0.65);
      }
      matPoca.opacity = 0.28 + 0.1 * Math.sin(t * (reduzido ? 0.8 : 1.7));

      rondon.atualizar(dt, t, enchente);
      cemig.atualizar(dt, t);

      if (local >= proximoRelampago) {
        proximoRelampago = local + 5 + Math.random() * 5;
        if (ctx.orcamento.flashEClarao) {
          ctx.piscar(1);
          ctx.tremer(0.16);
        }
        cemig.relampago();
        trovaoEm = local + 0.3;
      }
      if (trovaoEm >= 0 && local >= trovaoEm) {
        trovaoEm = -1;
        somClima('trovao');
      }
    },
    definirIntensidade(intensidade) {
      volumeDaChuva(intensidade);
    },
    dispose() {
      pararChuva();
      rec.dispose();
    },
  };
}
