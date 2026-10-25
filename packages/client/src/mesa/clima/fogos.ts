// Fogos de artifício: o foguete sobe deixando rastro, estoura numa nuvem de partículas coloridas e o brilho decai.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Group, Points, PointsMaterial, Sprite, SpriteMaterial } from 'three';
import { agoraNoServidor } from '../../lib/relogio';
import { tocarEfeito } from '../../lib/som';
import { calendarioDeFogos } from './calendario';
import {
  DURACAO_DA_EXPLOSAO, DURACAO_DA_SUBIDA, avancarExplosao, brilhoDoFogo, canaisDaCor, gravidadeDoFogo,
  progressoDaSubida, sortearFogo, sortearVelocidades, type KitDaFesta, type ParteDaFesta, type PlanoDeFogo,
} from './festa';

const TAMANHO_DO_RASTRO = 8;
const ALTURA_DE_PARTIDA = -0.2;

interface Fogo {
  pontos: Points;
  pos: Float32Array;
  vel: Float32Array;
  cores: Float32Array;
  posAttr: BufferAttribute;
  corAttr: BufferAttribute;
  brilho: Sprite;
  plano: PlanoDeFogo;
  corA: [number, number, number];
  corB: [number, number, number];
  idade: number;
  ativo: boolean;
  estourou: boolean;
}

export function criarFogos(kit: KitDaFesta, grupo: Group): ParteDaFesta {
  const { rec, orcamento, rng, lento } = kit;
  const n = orcamento.fogos;
  const total = n + TAMANHO_DO_RASTRO;
  const material = rec.seguir(
    new PointsMaterial({ size: 0.5, map: kit.halo, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }),
  );
  const fogos: Fogo[] = [];
  for (let i = 0; i < orcamento.fogosSimultaneos; i++) {
    const pos = new Float32Array(total * 3);
    const cores = new Float32Array(total * 3);
    const geo = rec.geo(new BufferGeometry());
    const posAttr = new BufferAttribute(pos, 3);
    const corAttr = new BufferAttribute(cores, 3);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('color', corAttr);
    const pontos = new Points(geo, material);
    pontos.visible = false;
    pontos.frustumCulled = false;
    pontos.renderOrder = 8;
    const brilho = new Sprite(rec.seguir(new SpriteMaterial({ map: kit.halo, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false })));
    brilho.visible = false;
    brilho.renderOrder = 8;
    grupo.add(pontos, brilho);
    fogos.push({
      pontos, pos, vel: new Float32Array(total * 3), cores, posAttr, corAttr, brilho,
      plano: { x: 0, y: 0, z: 0, tipo: 'esfera', cor: 0, corB: 0 }, corA: [1, 1, 1], corB: [1, 1, 1], idade: 0, ativo: false, estourou: false,
    });
  }
  // Os fogos sobem na hora do servidor: o estouro soa junto em todos os celulares da sala.
  const agenda = calendarioDeFogos(lento);

  function soltar(f: Fogo): void {
    sortearFogo(rng, f.plano);
    f.corA = canaisDaCor(f.plano.cor);
    f.corB = canaisDaCor(f.plano.corB);
    f.idade = 0;
    f.ativo = true;
    f.estourou = false;
    f.cores.fill(0);
    f.pontos.visible = true;
  }

  function estourar(f: Fogo): void {
    const { x, y, z, tipo } = f.plano;
    for (let i = 0; i < n; i++) {
      const k = (TAMANHO_DO_RASTRO + i) * 3;
      f.pos[k] = x;
      f.pos[k + 1] = y;
      f.pos[k + 2] = z;
    }
    sortearVelocidades(tipo, f.vel, TAMANHO_DO_RASTRO, n, rng);
    f.estourou = true;
    f.brilho.position.set(x, y, z);
    f.brilho.visible = true;
    f.brilho.material.color.setHex(f.plano.cor);
  }

  function subir(f: Fogo, p: number): void {
    const { x, y, z } = f.plano;
    const altura = ALTURA_DE_PARTIDA + (y - ALTURA_DE_PARTIDA) * progressoDaSubida(p);
    for (let i = 0; i < TAMANHO_DO_RASTRO; i++) {
      const k = i * 3;
      const forca = 1 - i / TAMANHO_DO_RASTRO;
      f.pos[k] = x;
      f.pos[k + 1] = altura - i * 0.14;
      f.pos[k + 2] = z;
      f.cores[k] = forca;
      f.cores[k + 1] = 0.75 * forca;
      f.cores[k + 2] = 0.35 * forca;
    }
  }

  return {
    atualizar(dt) {
      const agora = agoraNoServidor() / 1000;
      const lancamento = agenda.chegou(agora);
      if (lancamento !== null) {
        // O estouro soa no instante do calendário, não no quadro em que o foguete explode (e mesmo sem foguete livre).
        tocarEfeito('fogos', lancamento + DURACAO_DA_SUBIDA - agora);
        const livre = fogos.find((f) => !f.ativo);
        if (livre) soltar(livre);
      }
      for (const f of fogos) {
        if (!f.ativo) continue;
        f.idade += dt;
        if (f.idade < DURACAO_DA_SUBIDA) {
          subir(f, f.idade / DURACAO_DA_SUBIDA);
        } else {
          if (!f.estourou) {
            estourar(f);
            f.cores.fill(0, 0, TAMANHO_DO_RASTRO * 3);
          }
          const p = (f.idade - DURACAO_DA_SUBIDA) / DURACAO_DA_EXPLOSAO;
          if (p >= 1) {
            f.ativo = false;
            f.pontos.visible = false;
            f.brilho.visible = false;
            continue;
          }
          const b = brilhoDoFogo(p);
          avancarExplosao(f.pos, f.vel, TAMANHO_DO_RASTRO, n, dt, gravidadeDoFogo(f.plano.tipo));
          for (let i = 0; i < n; i++) {
            const cor = i % 2 ? f.corB : f.corA;
            const k = (TAMANHO_DO_RASTRO + i) * 3;
            const cintila = lento ? 1 : 0.75 + 0.25 * Math.sin(f.idade * 22 + i * 1.9);
            const forca = b * cintila * 1.4;
            f.cores[k] = cor[0] * forca;
            f.cores[k + 1] = cor[1] * forca;
            f.cores[k + 2] = cor[2] * forca;
          }
          const flash = Math.exp(-p * 9);
          f.brilho.scale.setScalar(1.5 + 4 * flash);
          f.brilho.material.opacity = flash * (lento ? 0.4 : 0.85);
        }
        f.posAttr.needsUpdate = true;
        f.corAttr.needsUpdate = true;
      }
    },
  };
}
