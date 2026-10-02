// CEMIG sem energia: casa escura que pisca, poste com lâmpada apagada, fio solto soltando faíscas e luz de emergência.
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, Color, Group, Line, LineBasicMaterial,
  Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial, QuadraticBezierCurve3, SphereGeometry, Sprite,
  SpriteMaterial, Vector3,
} from 'three';
import { CANTO, LARGURA_CASA, TOPO, poseDaCasa } from '../geometria';
import { Recursos } from '../objetos';
import { Estalo, Faiscas, luzDaCemig, pulsoDaEmergencia } from './apagao';
import { texturaDoHalo, texturaDoSeloDeClima } from './texturasClima';
import type { ContextoDoClima } from './tipos';

const POS_CEMIG = 12;
const ALTURA_DO_POSTE = 0.95;
const DURACAO_DO_ESTALO = 0.28;
const GRAVIDADE = -3.2;
/** Fim do fio solto, no chão da casa. */
const PONTA_X = -0.26;
const PONTA_Z = 0.4;
const POSTE_X = 0.3;
const POSTE_Z = -0.3;

export interface CenaCemig {
  readonly grupo: Group;
  atualizar(dt: number, t: number): void;
  /** Cai um relâmpago: a casa acende por um instante e estala em faíscas. */
  relampago(): void;
}

export function criarCemigApagada(ctx: ContextoDoClima, rec: Recursos): CenaCemig {
  const reduzido = !ctx.orcamento.flashEClarao;
  const pose = poseDaCasa(POS_CEMIG);
  const pivo = new Group();
  pivo.position.set(pose.x, 0, pose.z);
  pivo.rotation.y = pose.giro;

  const escuro = new Mesh(
    rec.geo(new PlaneGeometry(LARGURA_CASA, CANTO)),
    rec.seguir(new MeshBasicMaterial({ color: 0x03050a, transparent: true, opacity: 0.8, depthWrite: false })),
  );
  escuro.rotation.x = -Math.PI / 2;
  escuro.position.y = TOPO + 0.02;
  escuro.renderOrder = 2;
  pivo.add(escuro);
  const matEscuro = escuro.material as MeshBasicMaterial;

  // Poste com braço e lâmpada; o fio sai do topo e termina solto no chão.
  const matMadeira = rec.material(0x4a3b2c);
  const poste = new Mesh(rec.geo(new CylinderGeometry(0.03, 0.04, ALTURA_DO_POSTE, 8)), matMadeira);
  poste.position.set(POSTE_X, TOPO + ALTURA_DO_POSTE / 2, POSTE_Z);
  poste.castShadow = true;
  const braco = new Mesh(rec.geo(new BoxGeometry(0.26, 0.025, 0.025)), matMadeira);
  braco.position.set(POSTE_X - 0.12, TOPO + ALTURA_DO_POSTE - 0.03, POSTE_Z);
  const matLampada = rec.seguir(new MeshBasicMaterial({ color: 0x2a2a2a }));
  const lampada = new Mesh(rec.geo(new SphereGeometry(0.06, 12, 8)), matLampada);
  lampada.position.set(POSTE_X - 0.25, TOPO + ALTURA_DO_POSTE - 0.09, POSTE_Z);
  pivo.add(poste, braco, lampada);

  const topo = new Vector3(POSTE_X, TOPO + ALTURA_DO_POSTE - 0.04, POSTE_Z);
  const ponta = new Vector3(PONTA_X, TOPO + 0.025, PONTA_Z);
  const meio = new Vector3((topo.x + ponta.x) / 2, TOPO + 0.2, (topo.z + ponta.z) / 2);
  const fio = new Line(
    rec.geo(new BufferGeometry().setFromPoints(new QuadraticBezierCurve3(topo, meio, ponta).getPoints(14))),
    rec.seguir(new LineBasicMaterial({ color: 0x0b0b0b })),
  );
  pivo.add(fio);

  // Luz de emergência vermelha no topo do poste: esfera acesa e halo.
  const halo = rec.textura(texturaDoHalo());
  const matVermelha = rec.seguir(new MeshBasicMaterial({ color: 0x4a0a0a }));
  const sirene = new Mesh(rec.geo(new SphereGeometry(0.05, 12, 8)), matVermelha);
  sirene.position.set(POSTE_X, TOPO + ALTURA_DO_POSTE + 0.04, POSTE_Z);
  const matHaloVermelho = rec.seguir(
    new SpriteMaterial({ map: halo, color: 0xff2a2a, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }),
  );
  const haloVermelho = new Sprite(matHaloVermelho);
  haloVermelho.position.copy(sirene.position);
  const matHaloLampada = rec.seguir(
    new SpriteMaterial({ map: halo, color: 0xffe08a, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }),
  );
  const haloLampada = new Sprite(matHaloLampada);
  haloLampada.position.copy(lampada.position);
  haloLampada.scale.setScalar(0.5);
  pivo.add(sirene, haloVermelho, haloLampada);

  // Faíscas do fio solto (um só Points, posições reaproveitadas).
  const faiscas = new Faiscas(ctx.orcamento.faiscas);
  const geoFaiscas = rec.geo(new BufferGeometry());
  const atributo = new BufferAttribute(faiscas.posicoes, 3);
  geoFaiscas.setAttribute('position', atributo);
  const pontos = new Points(
    geoFaiscas,
    rec.seguir(new PointsMaterial({ color: 0xffd23a, size: 0.07, transparent: true, blending: AdditiveBlending, depthWrite: false })),
  );
  pontos.frustumCulled = false;
  pivo.add(pontos);

  const selo = new Sprite(
    rec.seguir(new SpriteMaterial({ map: rec.textura(texturaDoSeloDeClima('SEM ENERGIA', '#2d3140', 'raio')), depthTest: false })),
  );
  selo.scale.set(1.25, 0.5, 1);
  selo.position.set(0, 1.8, 0.5);
  selo.renderOrder = 11;
  pivo.add(selo);

  const grupo = new Group();
  grupo.add(pivo);

  const estalo = new Estalo();
  const apagada = new Color(0x2a2a2a);
  const acesa = new Color(0xffe9a0);
  const sireneApagada = new Color(0x4a0a0a);
  const sireneAcesa = new Color(0xff3030);
  let proximaFaisca = 0.6;
  const sortear = Math.random;

  return {
    grupo,
    relampago() {
      if (!ctx.orcamento.flashEClarao) return;
      estalo.acender(DURACAO_DO_ESTALO);
      faiscas.emitir(Math.min(10, faiscas.capacidade), PONTA_X, TOPO + 0.05, PONTA_Z, sortear);
    },
    atualizar(dt, t) {
      estalo.avancar(dt);
      const luz = Math.max(luzDaCemig(t, reduzido), estalo.valor);
      matEscuro.opacity = 0.84 - 0.72 * luz;
      matLampada.color.lerpColors(apagada, acesa, luz);
      matHaloLampada.opacity = luz * 0.9;

      const emergencia = pulsoDaEmergencia(t, reduzido);
      matVermelha.color.lerpColors(sireneApagada, sireneAcesa, emergencia);
      matHaloVermelho.opacity = emergencia * 0.8;
      haloVermelho.scale.setScalar(0.28 + 0.26 * emergencia);

      proximaFaisca -= dt;
      if (proximaFaisca <= 0) {
        proximaFaisca = (reduzido ? 1.6 : 0.5) + sortear() * (reduzido ? 2 : 1.4);
        faiscas.emitir(reduzido ? 2 : 4, PONTA_X, TOPO + 0.05, PONTA_Z, sortear);
      }
      faiscas.avancar(dt, GRAVIDADE);
      atributo.needsUpdate = true;

      const respiro = 1 + 0.03 * Math.sin(t * 2);
      selo.scale.set(1.25 * respiro, 0.5 * respiro, 1);
    },
  };
}
