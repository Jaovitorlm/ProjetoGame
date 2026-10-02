// Av. Rondon Pacheco alagada: lâmina de água viva, anéis de ondulação, boias, faixa "ALAGOU!" e selo em pé.
import {
  BoxGeometry, BufferAttribute, ConeGeometry, CylinderGeometry, DoubleSide, Group, LineSegments, Mesh, MeshBasicMaterial,
  MeshPhongMaterial, PlaneGeometry, RingGeometry, Sprite, SpriteMaterial, TorusGeometry, BufferGeometry, LineBasicMaterial,
} from 'three';
import { CANTO, LARGURA_CASA, TOPO, poseDaCasa } from '../geometria';
import { Recursos } from '../objetos';
import { alturaDaOnda, opacidadeDoAnel, PoolDeAneis, raioDoAnel } from './alagamento';
import { texturaDaFaixa, texturaDoSeloDeClima } from './texturasClima';
import type { ContextoDoClima } from './tipos';

const POS_RONDON = 34;
const NIVEL_BAIXO = TOPO + 0.045;
const NIVEL_ALTO = TOPO + 0.12;
const META_X = LARGURA_CASA / 2 - 0.05;
const META_Z = CANTO / 2 - 0.05;
const RAIO_DO_ANEL = 0.2;
const DURACAO_DO_ANEL = 0.9;
const ALTURA_DA_CHUVA = 4;
const QUEDA = 14;

export interface CenaLocal {
  readonly grupo: Group;
  /** `enchente` vai de 0 (seco) a 1 (água no nível máximo). */
  atualizar(dt: number, t: number, enchente: number): void;
}

interface Boia {
  objeto: Group;
  x: number;
  z: number;
  fase: number;
}

export function criarRondonAlagada(ctx: ContextoDoClima, rec: Recursos): CenaLocal {
  const reduzido = !ctx.orcamento.flashEClarao;
  const ritmo = reduzido ? 0.5 : 1;
  const pose = poseDaCasa(POS_RONDON);
  const pivo = new Group();
  pivo.position.set(pose.x, 0, pose.z);
  pivo.rotation.y = pose.giro;

  // Lâmina: malha pequena cujos vértices sobem e descem com as ondas; transparente para a ilustração aparecer.
  const geoAgua = rec.geo(new PlaneGeometry(LARGURA_CASA, CANTO, 6, 10));
  const posAgua = geoAgua.getAttribute('position') as BufferAttribute;
  const xsAgua = Float32Array.from({ length: posAgua.count }, (_, i) => posAgua.getX(i));
  const ysAgua = Float32Array.from({ length: posAgua.count }, (_, i) => posAgua.getY(i));
  const agua = new Mesh(
    geoAgua,
    rec.seguir(new MeshPhongMaterial({ color: 0x3f8fd6, specular: 0xcfe8ff, shininess: 70, transparent: true, opacity: 0.55, depthWrite: false })),
  );
  agua.rotation.x = -Math.PI / 2;
  agua.renderOrder = 3;

  // Espuma: um pouco maior que a lâmina, aparece como borda branca que pulsa.
  const matEspuma = rec.seguir(new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false }));
  const espuma = new Mesh(rec.geo(new PlaneGeometry(LARGURA_CASA + 0.1, CANTO + 0.1)), matEspuma);
  espuma.rotation.x = -Math.PI / 2;
  espuma.renderOrder = 2;
  pivo.add(espuma, agua);

  // Anéis de ondulação (malha única compartilhada, um material por anel para a opacidade individual).
  const pool = new PoolDeAneis(ctx.orcamento.aneisRondon);
  const geoAnel = rec.geo(new RingGeometry(0.82, 1, 24));
  const aneis: Mesh[] = [];
  const matsAnel: MeshBasicMaterial[] = [];
  for (let i = 0; i < pool.capacidade; i++) {
    const mat = rec.seguir(new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    const anel = new Mesh(geoAnel, mat);
    anel.rotation.x = -Math.PI / 2;
    anel.visible = false;
    anel.renderOrder = 4;
    aneis.push(anel);
    matsAnel.push(mat);
    pivo.add(anel);
  }

  // Chuva mais densa só aqui: gotas curtas que caem até a lâmina.
  const nGotas = ctx.orcamento.gotasRondon;
  const gotas = new Float32Array(nGotas * 6);
  const sortearGota = (i: number, alturaInicial: number) => {
    const x = (Math.random() - 0.5) * LARGURA_CASA;
    const z = (Math.random() - 0.5) * CANTO;
    const k = i * 6;
    gotas[k] = x;
    gotas[k + 1] = alturaInicial;
    gotas[k + 2] = z;
    gotas[k + 3] = x + 0.03;
    gotas[k + 4] = alturaInicial - 0.28;
    gotas[k + 5] = z;
  };
  for (let i = 0; i < nGotas; i++) sortearGota(i, Math.random() * ALTURA_DA_CHUVA);
  const geoGotas = rec.geo(new BufferGeometry());
  const atributoGotas = new BufferAttribute(gotas, 3);
  geoGotas.setAttribute('position', atributoGotas);
  const chuva = new LineSegments(geoGotas, rec.seguir(new LineBasicMaterial({ color: 0xdcecff, transparent: true, opacity: 0.7 })));
  chuva.frustumCulled = false;
  pivo.add(chuva);

  // Coisas boiando: cone de trânsito, lixeira e caixa.
  const boias: Boia[] = [];
  const cone = new Group();
  const corpoCone = new Mesh(rec.geo(new ConeGeometry(0.1, 0.3, 12)), rec.material(0xff7a1a));
  corpoCone.position.y = 0.12;
  const faixaCone = new Mesh(rec.geo(new TorusGeometry(0.058, 0.015, 6, 14)), rec.material(0xffffff));
  faixaCone.rotation.x = Math.PI / 2;
  faixaCone.position.y = 0.14;
  const baseCone = new Mesh(rec.geo(new BoxGeometry(0.22, 0.025, 0.22)), rec.material(0xd45a0c));
  baseCone.position.y = -0.02;
  cone.add(corpoCone, faixaCone, baseCone);
  const lixeira = new Group();
  const corpoLixeira = new Mesh(rec.geo(new CylinderGeometry(0.1, 0.082, 0.22, 14)), rec.material(0x5a7d63));
  corpoLixeira.position.y = 0.09;
  const tampa = new Mesh(rec.geo(new CylinderGeometry(0.11, 0.11, 0.025, 14)), rec.material(0x3f5a46));
  tampa.position.y = 0.21;
  lixeira.add(corpoLixeira, tampa);
  lixeira.rotation.z = 0.5;
  const caixa = new Group();
  const corpoCaixa = new Mesh(rec.geo(new BoxGeometry(0.22, 0.14, 0.16)), rec.material(0xb98a52));
  corpoCaixa.position.y = 0.06;
  const fita = new Mesh(rec.geo(new BoxGeometry(0.05, 0.145, 0.165)), rec.material(0xe8d4a8));
  fita.position.y = 0.06;
  caixa.add(corpoCaixa, fita);
  const posicoesBoias: [Group, number, number][] = [[cone, -0.2, -0.42], [lixeira, 0.2, 0.05], [caixa, -0.12, 0.5]];
  posicoesBoias.forEach(([objeto, x, z], i) => {
    objeto.position.set(x, NIVEL_BAIXO, z);
    pivo.add(objeto);
    boias.push({ objeto, x, z, fase: i * 2.1 });
  });

  // Faixa "ALAGOU!" em duas faces, com dois postes; fica de frente para a câmera padrão, não para a casa.
  const faixa = new Group();
  faixa.rotation.y = -pose.giro;
  const matFrente = rec.seguir(new MeshBasicMaterial({ map: rec.textura(texturaDaFaixa('ALAGOU!')), side: DoubleSide }));
  const matLado = rec.material(0x16140f);
  const placa = new Mesh(rec.geo(new BoxGeometry(0.86, 0.29, 0.03)), [matLado, matLado, matLado, matLado, matFrente, matFrente]);
  placa.position.y = TOPO + 0.52;
  placa.castShadow = true;
  faixa.add(placa);
  const matPoste = rec.material(0x2b2b2b);
  for (const lado of [-1, 1]) {
    const poste = new Mesh(rec.geo(new CylinderGeometry(0.014, 0.014, 0.56, 6)), matPoste);
    poste.position.set(lado * 0.38, TOPO + 0.26, 0);
    faixa.add(poste);
  }
  pivo.add(faixa);

  const selo = new Sprite(
    rec.seguir(new SpriteMaterial({ map: rec.textura(texturaDoSeloDeClima('ALAGADA', '#1769b4', 'onda')), depthTest: false })),
  );
  selo.scale.set(1.1, 0.44, 1);
  selo.position.set(0, 1.8, 0.5);
  selo.renderOrder = 11;
  pivo.add(selo);

  const grupo = new Group();
  grupo.add(pivo);

  return {
    grupo,
    atualizar(dt, t, enchente) {
      const nivel = NIVEL_BAIXO + (NIVEL_ALTO - NIVEL_BAIXO) * enchente;
      const amplitude = 0.014 * ritmo;
      const tOnda = t * ritmo;
      for (let i = 0; i < posAgua.count; i++) posAgua.setZ(i, alturaDaOnda(xsAgua[i], ysAgua[i], tOnda, amplitude));
      posAgua.needsUpdate = true;
      geoAgua.computeVertexNormals();
      agua.position.y = nivel;
      espuma.position.y = nivel - 0.008;
      matEspuma.opacity = 0.3 + 0.12 * Math.sin(t * 2.2 * ritmo);

      pool.avancar(dt);
      for (let n = pool.quantosNascem(dt, (pool.capacidade / DURACAO_DO_ANEL) * 0.85 * enchente); n > 0; n--) {
        pool.nascer((Math.random() * 2 - 1) * META_X, (Math.random() * 2 - 1) * META_Z, DURACAO_DO_ANEL * (0.8 + Math.random() * 0.4));
      }
      for (let i = 0; i < pool.capacidade; i++) {
        const p = pool.progresso(i);
        const anel = aneis[i];
        anel.visible = p >= 0;
        if (p < 0) continue;
        const r = Math.max(0.001, raioDoAnel(p, RAIO_DO_ANEL));
        anel.scale.set(r, r, 1);
        anel.position.set(pool.x[i], nivel + 0.006, pool.z[i]);
        matsAnel[i].opacity = opacidadeDoAnel(p, 0.8);
      }

      const queda = QUEDA * dt;
      for (let i = 0; i < nGotas; i++) {
        const k = i * 6;
        gotas[k + 1] -= queda;
        gotas[k + 4] -= queda;
        if (gotas[k + 4] < nivel) sortearGota(i, ALTURA_DA_CHUVA + Math.random());
      }
      atributoGotas.needsUpdate = true;

      for (const b of boias) {
        const f = t * ritmo + b.fase;
        b.objeto.position.set(b.x + Math.sin(f * 0.4) * 0.05, nivel + 0.01 + Math.sin(f * 1.6) * 0.012, b.z + Math.cos(f * 0.35) * 0.04);
        b.objeto.rotation.x = Math.cos(f * 1.3) * 0.1;
        b.objeto.rotation.z = (b === boias[1] ? 0.5 : 0) + Math.sin(f * 1.1) * 0.14;
      }

      const pulso = 1 + (reduzido ? 0.02 : 0.05) * Math.sin(t * (reduzido ? 1.5 : 3.2));
      faixa.scale.setScalar(pulso * Math.min(1, 0.3 + enchente * 1.4));
      faixa.position.y = nivel - NIVEL_BAIXO;
      selo.scale.set(1.1 * pulso, 0.44 * pulso, 1);
    },
  };
}
