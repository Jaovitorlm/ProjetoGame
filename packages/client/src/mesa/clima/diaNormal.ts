// Dia normal: um descanso, mas com vida de leve (nada que mude regra): nuvens devagar, borboletas passeando, sabiás voando e pólen no ar.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial,
} from 'three';
import { Recursos } from '../objetos';
import { criarNuvens, criarPassaros, type ParteDaAula } from './aulasAmbiente';
import { criarCenarioVerde } from './cenarioVerde';
import { avancarFlutuantes, sortearFlutuante, type ConfigDeFlutuantes } from './festa';
import { texturaDoHalo } from './texturasClima';
import type { ContextoDoClima, EfeitoDeClima } from './tipos';

const CORES_DAS_BORBOLETAS = [0xffb800, 0x6ec6ff, 0xff7aa8, 0xffffff, 0xb9f26b, 0xc79bff];

export interface PosicaoDaBorboleta {
  x: number;
  y: number;
  z: number;
  /** Giro em Y: a frente da borboleta aponta para onde ela vai. */
  giro: number;
}

function ponto(i: number, t: number): [number, number, number] {
  const a = t * (0.3 + 0.04 * (i % 4)) + i * 1.9;
  const raio = 3.3 + 1.5 * Math.sin(t * 0.21 + i);
  return [raio * Math.cos(a) + 0.5 * Math.sin(t * 1.7 + i), 1.3 + 0.6 * Math.sin(t * 0.9 + i * 2) + 0.15 * Math.sin(t * 5 + i), raio * 0.8 * Math.sin(a)];
}

/** Borboleta `i` passeando sobre a mesa em curvas lentas, subindo e descendo um pouco. */
export function posicaoDaBorboleta(i: number, t: number, saida: PosicaoDaBorboleta = { x: 0, y: 0, z: 0, giro: 0 }): PosicaoDaBorboleta {
  const [x, y, z] = ponto(i, t);
  const [x2, , z2] = ponto(i, t + 0.05);
  saida.x = x;
  saida.y = y;
  saida.z = z;
  saida.giro = Math.atan2(x2 - x, z2 - z);
  return saida;
}

/** Quanto cada asa abre, de 0 (fechada) a cerca de 1 radiano; bate rápido. */
export function aberturaDaAsa(i: number, t: number): number {
  return 0.15 + 0.95 * Math.abs(Math.sin(t * 15 + i * 1.7));
}

function criarBorboletas(rec: Recursos, grupo: Group, quantas: number): ParteDaAula {
  const asa = rec.geo(new PlaneGeometry(0.55, 0.45));
  // A asa se prende pela borda de dentro (x = 0): vira para cima e para baixo em volta dela.
  asa.translate(0.275, 0, 0);
  const borboletas: { raiz: Group; esquerda: Group; direita: Group }[] = [];
  for (let i = 0; i < quantas; i++) {
    const material = rec.seguir(new MeshBasicMaterial({ color: CORES_DAS_BORBOLETAS[i % CORES_DAS_BORBOLETAS.length], side: DoubleSide }));
    const raiz = new Group();
    const esquerda = new Group();
    const direita = new Group();
    const asaEsquerda = new Mesh(asa, material);
    asaEsquerda.rotation.x = -Math.PI / 2;
    asaEsquerda.scale.x = -1;
    const asaDireita = new Mesh(asa, material);
    asaDireita.rotation.x = -Math.PI / 2;
    esquerda.add(asaEsquerda);
    direita.add(asaDireita);
    raiz.add(esquerda, direita);
    grupo.add(raiz);
    borboletas.push({ raiz, esquerda, direita });
  }
  const p: PosicaoDaBorboleta = { x: 0, y: 0, z: 0, giro: 0 };
  return {
    atualizar(_dt, t) {
      borboletas.forEach((b, i) => {
        posicaoDaBorboleta(i, t, p);
        b.raiz.position.set(p.x, p.y, p.z);
        b.raiz.rotation.y = p.giro;
        const abertura = aberturaDaAsa(i, t);
        b.esquerda.rotation.z = abertura;
        b.direita.rotation.z = -abertura;
      });
    },
  };
}

/** Pólen e sementinhas boiando devagar. */
function criarPolen(rec: Recursos, ctx: ContextoDoClima, grupo: Group, quantas: number): ParteDaAula {
  const config: ConfigDeFlutuantes = { alcance: 6.5, yMin: 0.3, yMax: 3.8, velocidade: 0.1, deriva: 0.5 };
  const rng = Math.random;
  const pos = new Float32Array(quantas * 3);
  const fase = new Float32Array(quantas);
  for (let i = 0; i < quantas; i++) sortearFlutuante(pos, fase, i, config, rng, true);
  const geometria = rec.geo(new BufferGeometry());
  const atributo = new BufferAttribute(pos, 3);
  geometria.setAttribute('position', atributo);
  const pontos = new Points(
    geometria,
    rec.seguir(
      new PointsMaterial({
        color: 0xfff6c8, size: 0.42, map: rec.textura(texturaDoHalo()), transparent: true, opacity: 0.9, depthWrite: false,
        blending: AdditiveBlending, fog: false,
      }),
    ),
  );
  pontos.frustumCulled = false;
  pontos.renderOrder = 7;
  grupo.add(pontos);
  void ctx;
  return {
    atualizar(dt, t) {
      avancarFlutuantes(pos, fase, quantas, dt, t, config, rng);
      atributo.needsUpdate = true;
    },
  };
}

export function criarDiaNormal(ctx: ContextoDoClima): EfeitoDeClima {
  const rec = new Recursos();
  const grupo = new Group();
  const halo = rec.textura(texturaDoHalo());
  const { orcamento } = ctx;
  // A mesa deixa de ser lisa: gramado (no chão), árvores, arbustos e canteiros de flores em volta do tabuleiro.
  grupo.add(
    criarCenarioVerde(rec, {
      arvores: orcamento.arvores,
      arbustos: Math.max(4, Math.round(orcamento.matinhos * 0.45)),
      canteiros: Math.max(4, Math.round(orcamento.matinhos * 0.5)),
      semente: 31,
    }),
  );
  const partes: ParteDaAula[] = [
    criarNuvens(rec, halo, grupo, Math.max(2, Math.round(orcamento.nuvens * 0.6))),
    criarBorboletas(rec, grupo, orcamento.borboletas),
    criarPassaros(rec, ctx, grupo, orcamento.passaros),
    criarPolen(rec, ctx, grupo, orcamento.polen),
  ];
  return {
    grupo,
    atualizar(dt, t) {
      for (const p of partes) p.atualizar(dt, t);
    },
    dispose() {
      rec.dispose();
    },
  };
}
