// Partículas flutuantes da festa: confete colorido caindo, lanternas subindo e faíscas da placa do Camaru.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Group, Points, PointsMaterial } from 'three';
import {
  CORES_DAS_BANDEIRAS, avancarFlutuantes, canaisDaCor, sortearFlutuante, type ConfigDeFlutuantes, type KitDaFesta, type ParteDaFesta,
  type Ponto3,
} from './festa';

interface OpcoesDoBando {
  quantas: number;
  config: ConfigDeFlutuantes;
  cores: readonly number[];
  tamanho: number;
  /** Aditivo com halo (brilha) ou pedaço opaco e quadrado (confete). */
  brilha: boolean;
  origem?: Ponto3;
}

function criarBando(kit: KitDaFesta, grupo: Group, o: OpcoesDoBando): ParteDaFesta {
  const { rec, rng } = kit;
  const pos = new Float32Array(o.quantas * 3);
  const cores = new Float32Array(o.quantas * 3);
  const fase = new Float32Array(o.quantas);
  const paleta = o.cores.map(canaisDaCor);
  for (let i = 0; i < o.quantas; i++) {
    sortearFlutuante(pos, fase, i, o.config, rng, true);
    cores.set(paleta[i % paleta.length], i * 3);
  }
  const geo = rec.geo(new BufferGeometry());
  const posAttr = new BufferAttribute(pos, 3);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('color', new BufferAttribute(cores, 3));
  const material = rec.seguir(
    new PointsMaterial({
      size: o.tamanho, vertexColors: true, transparent: o.brilha, depthWrite: false, fog: false,
      ...(o.brilha ? { map: kit.halo, blending: AdditiveBlending } : {}),
    }),
  );
  const pontos = new Points(geo, material);
  pontos.frustumCulled = false;
  pontos.renderOrder = 7;
  if (o.origem) pontos.position.set(o.origem.x, o.origem.y, o.origem.z);
  grupo.add(pontos);
  return {
    atualizar(dt, t) {
      avancarFlutuantes(pos, fase, o.quantas, dt, t, o.config, rng);
      posAttr.needsUpdate = true;
    },
  };
}

/** Confete em muitas cores caindo sobre a mesa. */
export function criarConfete(kit: KitDaFesta, grupo: Group): ParteDaFesta {
  return criarBando(kit, grupo, {
    quantas: kit.orcamento.confete,
    config: { alcance: 7, yMin: 0.1, yMax: 7.5, velocidade: kit.lento ? -0.5 : -0.9, deriva: 0.6 },
    cores: [...CORES_DAS_BANDEIRAS, 0xffffff],
    tamanho: 0.13,
    brilha: false,
  });
}

/** Lanternas flutuantes âmbar subindo devagar pelo céu. */
export function criarLanternas(kit: KitDaFesta, grupo: Group): ParteDaFesta {
  return criarBando(kit, grupo, {
    quantas: kit.orcamento.lanternas,
    config: { alcance: 9, yMin: 1, yMax: 10, velocidade: 0.35, deriva: 0.35 },
    cores: [0xffb02e, 0xff8a3d, 0xffd27a],
    tamanho: 0.75,
    brilha: true,
  });
}

/** Faíscas subindo de um ponto (a placa do Camaru). `origem` é a base da nuvem. */
export function criarFaiscas(kit: KitDaFesta, grupo: Group, origem: Ponto3): ParteDaFesta {
  return criarBando(kit, grupo, {
    quantas: kit.orcamento.faiscasDeFesta,
    config: { alcance: 0.55, yMin: 0, yMax: 1.9, velocidade: 0.9, deriva: 0.5 },
    cores: [0xfff3a0, 0xffd60a, 0xff7ac8, 0x2ee6ff],
    tamanho: 0.17,
    brilha: true,
    origem,
  });
}
