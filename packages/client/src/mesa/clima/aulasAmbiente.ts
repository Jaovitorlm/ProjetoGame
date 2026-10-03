// A vida do dia da UFU: sol e nuvens passando, folhas de caderno voando, aviõezinhos de papel, sabiás, ícones escolares
// subindo das casas afetadas e halos nelas. Tudo leve (pontos, sprites e uns poucos objetos), no mesmo espírito do Camaru.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D,
  PlaneGeometry,
  Points, PointsMaterial, SRGBColorSpace, Sprite, SpriteMaterial, type Texture,
} from 'three';
import { CANTO, LARGURA_CASA, TOPO, poseDaCasa } from '../geometria';
import { fabricaDePapelao } from '../modelos';
import type { Recursos } from '../objetos';
import { avancarFlutuantes, canaisDaCor, sortearFlutuante, type ConfigDeFlutuantes } from './festa';
import { texturaDoContornoDaCasa } from './texturasFesta';
import type { ContextoDoClima } from './tipos';

export interface ParteDaAula {
  atualizar(dt: number, t: number): void;
}

/** Casas que o dia da UFU muda: o grupo amarelo (Umuarama, Santa Mônica, UFU) e o Transporte Coletivo. */
export const CASAS_DA_AULA = [26, 27, 29, 5];
const CORES_DOS_PAPEIS = [0xffffff, 0xfff3b0, 0xcfe8ff, 0xffd9e0, 0xd9ffd9];
/** Cores das faíscas que sobem das casas afetadas: dourado, branco e azul-claro. */
const CORES_DAS_FAISCAS = [0xffd84a, 0xffffff, 0x9fd4ff];
const SEGUNDOS_DO_ICONE = 3.4;

// Lógica pura (testada, sem WebGL)

export interface PosicaoDoAviao {
  x: number;
  y: number;
  z: number;
  /** Giro em Y: o nariz do avião aponta para onde ele vai. */
  giro: number;
  /** Inclinação lateral nas curvas. */
  rolagem: number;
}

/** Aviãozinho `i` de `n` voando em volta da mesa numa elipse, subindo e descendo; cada um com raio e velocidade diferentes. */
export function posicaoDoAviao(i: number, t: number, saida: PosicaoDoAviao = { x: 0, y: 0, z: 0, giro: 0, rolagem: 0 }): PosicaoDoAviao {
  const fase = i * 2.4;
  const velocidade = (0.16 + 0.03 * (i % 3)) * (i % 2 ? -1 : 1);
  const a = t * velocidade + fase;
  const rx = 5.2 + 0.7 * (i % 3);
  const rz = 4.4 + 0.5 * (i % 2);
  saida.x = rx * Math.cos(a);
  saida.z = rz * Math.sin(a);
  saida.y = 2.3 + 0.7 * Math.sin(t * 0.7 + fase) + 0.3 * (i % 3);
  // O nariz segue a tangente da elipse, no sentido em que o avião anda.
  const sinal = velocidade < 0 ? -1 : 1;
  saida.giro = Math.atan2(-rx * Math.sin(a) * sinal, rz * Math.cos(a) * sinal);
  saida.rolagem = 0.45 * Math.sin(t * 0.9 + fase) * sinal;
  return saida;
}

/** Onde e quando o ícone `k` aparece: a casa de origem muda a cada ciclo. Devolve o progresso do ciclo, de 0 a 1. */
export function cicloDoIcone(k: number, t: number): { progresso: number; ciclo: number; casa: number; icone: number } {
  const bruto = t / SEGUNDOS_DO_ICONE + k / 3.1;
  const ciclo = Math.floor(bruto);
  const sorteio = (ciclo * 7 + k * 13) >>> 0;
  return {
    progresso: bruto - ciclo,
    ciclo,
    casa: CASAS_DA_AULA[sorteio % CASAS_DA_AULA.length],
    icone: (sorteio >> 2) % CORES_DAS_FAISCAS.length,
  };
}

// Pedaços da cena

/** Estrelinha de quatro pontas com um brilho suave no meio, em branco (a cor vem do material). */
function texturaDaEstrela(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const brilho = ctx.createRadialGradient(32, 32, 0, 32, 32, 22);
  brilho.addColorStop(0, 'rgba(255, 255, 255, .9)');
  brilho.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = brilho;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(32, 2);
  ctx.quadraticCurveTo(35, 29, 62, 32);
  ctx.quadraticCurveTo(35, 35, 32, 62);
  ctx.quadraticCurveTo(29, 35, 2, 32);
  ctx.quadraticCurveTo(29, 29, 32, 2);
  ctx.fill();
  const textura = new CanvasTexture(canvas);
  textura.colorSpace = SRGBColorSpace;
  return textura;
}

/** O sol no alto, ao fundo, com um brilho que respira. */
export function criarSol(rec: Recursos, halo: Texture, grupo: Group): ParteDaAula {
  const sol = new Sprite(rec.seguir(new SpriteMaterial({ map: halo, color: 0xfff0a0, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false })));
  sol.position.set(-7, 5.5, -10);
  sol.scale.set(9, 9, 1);
  grupo.add(sol);
  return {
    atualizar(_dt, t) {
      sol.material.opacity = 0.62 + 0.1 * Math.sin(t * 0.8);
    },
  };
}

/** Nuvens fofas (três bolas brancas cada) passando devagar atrás e dos lados da mesa. */
export function criarNuvens(rec: Recursos, halo: Texture, grupo: Group, quantas: number): ParteDaAula {
  const nuvens: { grupo: Group; velocidade: number }[] = [];
  const material = rec.seguir(new SpriteMaterial({ map: halo, color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
  for (let i = 0; i < quantas; i++) {
    const nuvem = new Group();
    for (const [dx, dy, esc] of [[-1.5, 0, 3.2], [0, 0.35, 4], [1.6, -0.05, 3]] as const) {
      const bola = new Sprite(material);
      bola.position.set(dx, dy, 0);
      bola.scale.set(esc * 1.6, esc * 0.9, 1);
      nuvem.add(bola);
    }
    nuvem.position.set(-16 + (i * 32) / quantas, 2.6 + (i % 3) * 0.8, -8 - (i % 2) * 2.5);
    grupo.add(nuvem);
    nuvens.push({ grupo: nuvem, velocidade: 0.25 + 0.08 * (i % 3) });
  }
  return {
    atualizar(dt) {
      for (const n of nuvens) {
        n.grupo.position.x += n.velocidade * dt;
        if (n.grupo.position.x > 17) n.grupo.position.x = -17;
      }
    },
  };
}

/** Folhas de caderno flutuando pelo ar, de várias cores claras. */
export function criarPapeis(rec: Recursos, grupo: Group, quantas: number, lento: boolean): ParteDaAula {
  const config: ConfigDeFlutuantes = { alcance: 7, yMin: 0.2, yMax: 6.5, velocidade: lento ? -0.3 : -0.5, deriva: 0.9 };
  const rng = Math.random;
  const pos = new Float32Array(quantas * 3);
  const cores = new Float32Array(quantas * 3);
  const fase = new Float32Array(quantas);
  const paleta = CORES_DOS_PAPEIS.map(canaisDaCor);
  for (let i = 0; i < quantas; i++) {
    sortearFlutuante(pos, fase, i, config, rng, true);
    cores.set(paleta[i % paleta.length], i * 3);
  }
  const geometria = rec.geo(new BufferGeometry());
  const atributo = new BufferAttribute(pos, 3);
  geometria.setAttribute('position', atributo);
  geometria.setAttribute('color', new BufferAttribute(cores, 3));
  const pontos = new Points(geometria, rec.seguir(new PointsMaterial({ size: 0.36, vertexColors: true, depthWrite: false, fog: false })));
  pontos.frustumCulled = false;
  pontos.renderOrder = 7;
  grupo.add(pontos);
  return {
    atualizar(dt, t) {
      avancarFlutuantes(pos, fase, quantas, dt, t, config, rng);
      atributo.needsUpdate = true;
    },
  };
}

/** Aviõezinhos de papel dando voltas em volta da mesa. */
export function criarAvioes(rec: Recursos, grupo: Group, quantos: number): ParteDaAula {
  // Dois triângulos de asa e uma dobra no meio, com o nariz em +z.
  const geometria = rec.geo(new BufferGeometry());
  geometria.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([0, 0, 0.45, -0.3, 0.04, -0.25, 0, -0.08, -0.2, 0, 0, 0.45, 0, -0.08, -0.2, 0.3, 0.04, -0.25]), 3),
  );
  geometria.computeVertexNormals();
  const material = rec.seguir(new MeshLambertMaterial({ color: 0xffffff, emissive: 0x555566, side: DoubleSide }));
  const avioes: Mesh[] = [];
  for (let i = 0; i < quantos; i++) {
    const aviao = new Mesh(geometria, material);
    aviao.scale.setScalar(2.2);
    aviao.castShadow = true;
    grupo.add(aviao);
    avioes.push(aviao);
  }
  const p: PosicaoDoAviao = { x: 0, y: 0, z: 0, giro: 0, rolagem: 0 };
  return {
    atualizar(_dt, t) {
      avioes.forEach((aviao, i) => {
        posicaoDoAviao(i, t, p);
        aviao.position.set(p.x, p.y, p.z);
        aviao.rotation.set(0, p.giro, p.rolagem, 'YXZ');
      });
    },
  };
}

/** Sabiás voando em círculos sobre a mesa, batendo asa (ilustração do sabiá em papelão, de frente para a câmera). */
export function criarPassaros(rec: Recursos, ctx: ContextoDoClima, grupo: Group, quantos: number): ParteDaAula {
  const figura = ctx.cenario.passaro;
  if (!figura) return { atualizar() {} };
  const novo = fabricaDePapelao(rec, figura, 0.85);
  const passaros: Object3D[] = [];
  for (let i = 0; i < quantos; i++) {
    const passaro = novo();
    grupo.add(passaro);
    passaros.push(passaro);
  }
  return {
    atualizar(_dt, t) {
      passaros.forEach((passaro, i) => {
        const a = t * (0.22 + 0.04 * i) * (i % 2 ? -1 : 1) + i * 3.1;
        const x = 4.2 * Math.cos(a);
        const z = 3.6 * Math.sin(a);
        passaro.position.set(x, 3 + 0.5 * Math.sin(t * 1.3 + i), z);
        passaro.rotation.y = Math.atan2(ctx.camera.position.x - x, ctx.camera.position.z - z);
        // Bater de asas: estica e achata no ritmo.
        const asa = Math.sin(t * 13 + i);
        passaro.scale.set(1 - 0.1 * asa, 1 + 0.14 * asa, 1);
      });
    },
  };
}

/** Faíscas pequenas que sobem devagar das casas que o dia da UFU muda, piscando de leve (no lugar dos emojis, que enjoavam). */
export function criarIcones(rec: Recursos, grupo: Group, quantos: number): ParteDaAula {
  const estrela = rec.textura(texturaDaEstrela());
  const materiais = CORES_DAS_FAISCAS.map((cor) =>
    rec.seguir(new SpriteMaterial({ map: estrela, color: cor, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false })),
  );
  const sprites: Sprite[] = [];
  for (let k = 0; k < quantos; k++) {
    // Material próprio por faísca: cada uma tem a sua opacidade.
    const sprite = new Sprite(materiais[k % materiais.length]!.clone());
    rec.seguir(sprite.material);
    sprite.renderOrder = 9;
    grupo.add(sprite);
    sprites.push(sprite);
  }
  const ciclos = new Array<number>(quantos).fill(-1);
  return {
    atualizar(_dt, t) {
      sprites.forEach((sprite, k) => {
        const c = cicloDoIcone(k, t);
        if (c.ciclo !== ciclos[k]) {
          ciclos[k] = c.ciclo;
          (sprite.material as SpriteMaterial).color.setHex(CORES_DAS_FAISCAS[c.icone]!);
          const pose = poseDaCasa(c.casa);
          // Sai do meio da casa, um pouco para o lado.
          sprite.userData.x = pose.x + Math.sin(c.ciclo * 1.7 + k) * LARGURA_CASA * 0.3;
          sprite.userData.z = pose.z + Math.cos(c.ciclo * 2.3 + k) * 0.25;
        }
        const p = c.progresso;
        sprite.position.set(sprite.userData.x + Math.sin(p * 6 + k) * 0.12, TOPO + 0.35 + 1.5 * p, sprite.userData.z);
        // Pequenas (um quinto do tamanho dos emojis) e piscando.
        const tamanho = 0.3 * (0.6 + 0.4 * Math.min(1, p * 5)) * (0.85 + 0.15 * Math.sin(t * 9 + k * 2));
        sprite.scale.set(tamanho, tamanho, 1);
        sprite.material.opacity = 0.85 * Math.sin(Math.PI * Math.min(1, p * 1.05));
      });
    },
  };
}

/** Contorno luminoso pulsando nas casas que o dia da UFU muda: amarelo no grupo da UFU e azul no ônibus. */
export function criarHalos(rec: Recursos, grupo: Group): ParteDaAula {
  const contorno = rec.textura(texturaDoContornoDaCasa());
  const geometria = rec.geo(new PlaneGeometry(LARGURA_CASA + 0.12, CANTO + 0.12));
  const halos = CASAS_DA_AULA.map((pos, i) => {
    const pose = poseDaCasa(pos);
    const material = rec.seguir(
      new MeshBasicMaterial({ map: contorno, color: pos === 5 ? 0x2f8fff : 0xffb800, transparent: true, depthWrite: false, blending: AdditiveBlending }),
    );
    const pivo = new Group();
    pivo.position.set(pose.x, TOPO + 0.025, pose.z);
    pivo.rotation.y = pose.giro;
    const placa = new Mesh(geometria, material);
    placa.rotation.x = -Math.PI / 2;
    placa.renderOrder = 4;
    pivo.add(placa);
    grupo.add(pivo);
    return { pivo, material, fase: i * 0.9 };
  });
  return {
    atualizar(_dt, t) {
      for (const h of halos) {
        const pulso = 0.5 + 0.5 * Math.sin(t * 2.2 + h.fase);
        h.material.opacity = 0.6 + 0.4 * pulso;
        h.pivo.scale.setScalar(1 + 0.07 * pulso);
      }
    },
  };
}
