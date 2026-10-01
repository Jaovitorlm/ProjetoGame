// Tempo do Camaru: noite de festa com bandeirinhas, palco com dupla sertaneja, boi de rodeio e fogos.
import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh,
  MeshLambertMaterial, Points, PointsMaterial,
} from 'three';
import { somClima } from '../../lib/som';
import { LADO, PISO, TOPO } from '../geometria';
import { Recursos } from '../objetos';
import { criarBoneco, criarKitDeFiguras } from './figuras';
import { pontoNoPercurso, type PontoDoPercurso } from './percurso';
import type { ContextoDoClima, EfeitoDeClima } from './tipos';

const CORES_DE_FESTA = [0xe53935, 0xfdd835, 0x1e88e5, 0x43a047, 0xfb8c00, 0x8e24aa];
const METADE = LADO / 2;
const AFASTAMENTO_DO_BOI = 1;
const VOLTAS_POR_SEGUNDO_DO_BOI = 0.035;
const DURACAO_DO_FOGO = 1.7;
const GRAVIDADE = 2.5;
const QUANTOS_FOGOS = 3;

interface Fogo {
  pontos: Points;
  material: PointsMaterial;
  posicoes: Float32Array;
  velocidades: Float32Array;
  atributo: BufferAttribute;
  idade: number;
  ativo: boolean;
}

export function criarCamaru(ctx: ContextoDoClima): EfeitoDeClima {
  const rec = new Recursos();
  const grupo = new Group();
  const figuras = criarKitDeFiguras(rec);

  // Bandeirinhas ligando postes nos quatro cantos.
  const postes = [[METADE, METADE], [-METADE, METADE], [-METADE, -METADE], [METADE, -METADE]];
  const poste = rec.geo(new CylinderGeometry(0.04, 0.05, 2.2, 8));
  const madeira = rec.material(0x6d4c2f);
  for (const [x, z] of postes) {
    const m = new Mesh(poste, madeira);
    m.position.set(x, 1.1, z);
    m.castShadow = true;
    grupo.add(m);
  }
  const triangulo = rec.geo(new BufferGeometry());
  triangulo.setAttribute('position', new BufferAttribute(new Float32Array([-0.13, 0, 0, 0.13, 0, 0, 0, -0.28, 0]), 3));
  triangulo.computeVertexNormals();
  const cores = CORES_DE_FESTA.map((c) => rec.seguir(new MeshLambertMaterial({ color: c, side: DoubleSide })));
  const bandeiras: Mesh[] = [];
  const porLado = ctx.orcamento.bandeirinhas;
  for (let lado = 0; lado < 4; lado++) {
    const [x1, z1] = postes[lado];
    const [x2, z2] = postes[(lado + 1) % 4];
    for (let k = 1; k <= porLado; k++) {
      const t = k / (porLado + 1);
      const y = 2.15 - Math.sin(Math.PI * t) * 0.55;
      const b = new Mesh(triangulo, cores[k % cores.length]);
      b.position.set(x1 + (x2 - x1) * t, y, z1 + (z2 - z1) * t);
      b.lookAt(0, y, 0);
      b.userData.y = y;
      grupo.add(b);
      bandeiras.push(b);
    }
  }

  // Palco com a dupla sertaneja, no centro do tabuleiro.
  const palco = new Group();
  const tablado = new Mesh(rec.geo(new BoxGeometry(2.4, 0.22, 1.1)), rec.material(0x7a4b28));
  tablado.position.y = 0.11;
  tablado.castShadow = true;
  const fundo = new Mesh(rec.geo(new BoxGeometry(2.4, 1.1, 0.08)), rec.material(0x3a2a55));
  fundo.position.set(0, 0.7, -0.5);
  palco.add(tablado, fundo);
  const pele = [rec.material(0xd9a47a), rec.material(0xb57a55)];
  const camisas = [rec.material(0x1e5aa8), rec.material(0xc62828)];
  const chapeus = [rec.material(0x5a3a1a), rec.material(0xefe6d0)];
  const cantores = [0, 1].map((i) => {
    const c = criarBoneco(figuras, camisas[i], pele[i], { chapeu: chapeus[i] });
    c.position.set(i ? 0.4 : -0.4, 0.22, 0);
    palco.add(c);
    return c;
  });
  palco.position.set(0, TOPO, -2.4);
  grupo.add(palco);

  // Boi de rodeio com peão, pulando em volta da mesa.
  const boi = new Group();
  const branco = rec.material(0xeeeae0);
  const parte = (g: BoxGeometry | ConeGeometry, m: MeshLambertMaterial, x: number, y: number, z: number): Mesh => {
    const mesh = new Mesh(rec.geo(g), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    boi.add(mesh);
    return mesh;
  };
  parte(new BoxGeometry(1, 0.5, 0.45), branco, 0, 0.62, 0);
  parte(new BoxGeometry(0.25, 0.2, 0.3), branco, 0.25, 0.92, 0);
  parte(new BoxGeometry(0.32, 0.3, 0.3), rec.material(0xd8d2c4), 0.62, 0.74, 0);
  const chifre = rec.material(0x3b2f22);
  parte(new ConeGeometry(0.04, 0.2, 8), chifre, 0.62, 0.95, 0.14).rotation.x = -0.6;
  parte(new ConeGeometry(0.04, 0.2, 8), chifre, 0.62, 0.95, -0.14).rotation.x = 0.6;
  const perna = rec.geo(new BoxGeometry(0.11, 0.42, 0.11));
  const pernas = [[0.35, 0.16], [0.35, -0.16], [-0.35, 0.16], [-0.35, -0.16]].map(([x, z]) => {
    const p = new Mesh(perna, rec.material(0xcfc8b8));
    p.position.set(x, 0.3, z);
    boi.add(p);
    return p;
  });
  const peao = criarBoneco(figuras, rec.material(0x6a4bc4), rec.material(0xc08a62), { chapeu: rec.material(0xd8c08a) });
  peao.position.set(-0.05, 0.85, 0);
  peao.scale.setScalar(0.85);
  boi.add(peao);
  grupo.add(boi);
  const ponto: PontoDoPercurso = { x: 0, z: 0, giro: 0 };

  // Fogos de artifício: poucas explosões reaproveitadas.
  const fogos: Fogo[] = [];
  const n = ctx.orcamento.fogos;
  for (let i = 0; i < QUANTOS_FOGOS; i++) {
    const posicoes = new Float32Array(n * 3);
    const geometria = rec.geo(new BufferGeometry());
    const atributo = new BufferAttribute(posicoes, 3);
    geometria.setAttribute('position', atributo);
    const material = rec.seguir(new PointsMaterial({ size: 0.16, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    const pontos = new Points(geometria, material);
    pontos.visible = false;
    pontos.frustumCulled = false;
    grupo.add(pontos);
    fogos.push({ pontos, material, posicoes, velocidades: new Float32Array(n * 3), atributo, idade: 0, ativo: false });
  }
  let proximoFogo = 0.8;

  function soltarFogo(f: Fogo): void {
    const cx = (Math.random() - 0.5) * 10;
    const cy = 4.5 + Math.random() * 2.5;
    const cz = (Math.random() - 0.5) * 10;
    for (let i = 0; i < n; i++) {
      f.posicoes[i * 3] = cx;
      f.posicoes[i * 3 + 1] = cy;
      f.posicoes[i * 3 + 2] = cz;
      const u = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      const v = 2.2 + Math.random() * 0.8;
      f.velocidades[i * 3] = r * Math.cos(a) * v;
      f.velocidades[i * 3 + 1] = u * v;
      f.velocidades[i * 3 + 2] = r * Math.sin(a) * v;
    }
    f.material.color.setHex(CORES_DE_FESTA[Math.floor(Math.random() * CORES_DE_FESTA.length)]);
    f.material.opacity = 1;
    f.idade = 0;
    f.ativo = true;
    f.pontos.visible = true;
    somClima('fogos');
  }

  return {
    grupo,
    atualizar(dt, t) {
      for (let i = 0; i < bandeiras.length; i++) {
        bandeiras[i].position.y = (bandeiras[i].userData.y as number) + Math.sin(t * 2 + i) * 0.02;
      }
      cantores.forEach((c, i) => {
        c.rotation.z = Math.sin(t * 3 + i * 2) * 0.12;
        c.position.y = 0.22 + Math.abs(Math.sin(t * 3 + i)) * 0.04;
      });
      pontoNoPercurso(t * VOLTAS_POR_SEGUNDO_DO_BOI, AFASTAMENTO_DO_BOI, ponto);
      const pulo = Math.abs(Math.sin(t * 4));
      boi.position.set(ponto.x, PISO + pulo * 0.3, ponto.z);
      boi.rotation.y = ponto.giro;
      boi.rotation.z = Math.sin(t * 4) * 0.08;
      pernas.forEach((p, i) => (p.rotation.z = Math.sin(t * 8 + i * Math.PI) * 0.5));

      proximoFogo -= dt;
      if (proximoFogo <= 0) {
        proximoFogo = 1.5 + Math.random() * 2;
        const livre = fogos.find((f) => !f.ativo);
        if (livre) soltarFogo(livre);
      }
      for (const f of fogos) {
        if (!f.ativo) continue;
        f.idade += dt;
        if (f.idade >= DURACAO_DO_FOGO) {
          f.ativo = false;
          f.pontos.visible = false;
          continue;
        }
        for (let i = 0; i < n; i++) {
          const k = i * 3;
          f.velocidades[k + 1] -= GRAVIDADE * dt;
          f.posicoes[k] += f.velocidades[k] * dt;
          f.posicoes[k + 1] += f.velocidades[k + 1] * dt;
          f.posicoes[k + 2] += f.velocidades[k + 2] * dt;
        }
        f.atributo.needsUpdate = true;
        f.material.opacity = 1 - f.idade / DURACAO_DO_FOGO;
      }
    },
    dispose() {
      rec.dispose();
    },
  };
}
