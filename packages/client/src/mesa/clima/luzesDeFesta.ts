// Iluminação da festa: varal de lâmpadas piscando, balões presos aos postes, luzes coloridas passeando e refletores varrendo o céu.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, ConeGeometry, DoubleSide, Group, LineBasicMaterial, LineSegments, Mesh,
  MeshBasicMaterial, MeshPhongMaterial, Points, PointLight, PointsMaterial, SphereGeometry,
} from 'three';
import { LADO } from '../geometria';
import {
  ALTURA_DOS_POSTES, CORES_DAS_BANDEIRAS, CORES_NEON, POSTES, alturaDoBalao, ancoraDoBalao, brilhoDaLampada, canaisDaCor,
  corDaLampada, inclinacaoDoFeixe, intensidadeDaLuz, pontoDoVaral, posicaoDaLuz, type KitDaFesta, type ParteDaFesta, type Ponto3,
} from './festa';
import { texturaDoFeixe } from './texturasFesta';

const FLECHA_DO_VARAL = 0.3;
const INTENSIDADE_DAS_LUZES = 30;
/** Cores das luzes pontuais: rosa, ciano e âmbar. */
const CORES_DAS_LUZES = [0xff3d9a, 0x2ee6ff, 0xffb02e];

/** Lâmpadas coloridas nos quatro lados, mais uma maior no alto de cada poste; fio escuro por baixo. */
export function criarVaral(kit: KitDaFesta, grupo: Group): ParteDaFesta {
  const { rec, orcamento, lento } = kit;
  const porLado = orcamento.lampadas;
  const n = porLado * 4 + 4;
  const pos = new Float32Array(n * 3);
  const cores = new Float32Array(n * 3);
  const p: Ponto3 = { x: 0, y: 0, z: 0 };
  const fio: number[] = [];
  for (let lado = 0; lado < 4; lado++) {
    let anterior: Ponto3 | null = null;
    for (let k = 0; k <= porLado + 1; k++) {
      pontoDoVaral(lado, k / (porLado + 1), FLECHA_DO_VARAL, p);
      if (k >= 1 && k <= porLado) {
        const i = lado * porLado + (k - 1);
        pos.set([p.x, p.y, p.z], i * 3);
      }
      if (anterior) fio.push(anterior.x, anterior.y, anterior.z, p.x, p.y, p.z);
      anterior = { x: p.x, y: p.y, z: p.z };
    }
  }
  POSTES.forEach(([x, z], i) => pos.set([x, ALTURA_DOS_POSTES + 0.12, z], (porLado * 4 + i) * 3));

  const geo = rec.geo(new BufferGeometry());
  const corAttr = new BufferAttribute(cores, 3);
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('color', corAttr);
  const material = rec.seguir(
    new PointsMaterial({ size: 0.65, map: kit.halo, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }),
  );
  const lampadas = new Points(geo, material);
  lampadas.frustumCulled = false;
  lampadas.renderOrder = 6;

  const geoFio = rec.geo(new BufferGeometry());
  geoFio.setAttribute('position', new BufferAttribute(new Float32Array(fio), 3));
  grupo.add(new LineSegments(geoFio, rec.seguir(new LineBasicMaterial({ color: 0x6a5f8a }))), lampadas);

  const paleta = CORES_NEON.map(canaisDaCor);
  return {
    atualizar(_dt, t) {
      for (let i = 0; i < n; i++) {
        const [r, g, b] = paleta[corDaLampada(t, i, paleta.length, lento)];
        const brilho = i >= porLado * 4 ? 1 : brilhoDaLampada(t, i, lento);
        cores[i * 3] = r * brilho;
        cores[i * 3 + 1] = g * brilho;
        cores[i * 3 + 2] = b * brilho;
      }
      corAttr.needsUpdate = true;
    },
  };
}

/** Balões coloridos presos nos postes por um barbante, balançando. */
export function criarBaloes(kit: KitDaFesta, grupo: Group): ParteDaFesta {
  const { rec, orcamento } = kit;
  const n = orcamento.baloes;
  const geo = rec.geo(new SphereGeometry(0.2, 14, 10));
  const materiais = CORES_DAS_BANDEIRAS.map((c) => rec.seguir(new MeshPhongMaterial({ color: c, shininess: 90, specular: 0xffffff })));
  const baloes: Mesh[] = [];
  const ancoras: Ponto3[] = [];
  const fio = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const b = new Mesh(geo, materiais[i % materiais.length]);
    b.scale.set(1, 1.2, 1);
    grupo.add(b);
    baloes.push(b);
    ancoras.push(ancoraDoBalao(i, { x: 0, y: 0, z: 0 }));
  }
  const geoFio = rec.geo(new BufferGeometry());
  const fioAttr = new BufferAttribute(fio, 3);
  geoFio.setAttribute('position', fioAttr);
  const linhas = new LineSegments(geoFio, rec.seguir(new LineBasicMaterial({ color: 0xd8d0f0 })));
  linhas.frustumCulled = false;
  grupo.add(linhas);

  return {
    atualizar(_dt, t) {
      for (let i = 0; i < n; i++) {
        const a = ancoras[i];
        const y = alturaDoBalao(i, t);
        const x = a.x + Math.sin(t * 0.8 + i) * 0.07;
        const z = a.z + Math.cos(t * 0.7 + i * 1.3) * 0.07;
        baloes[i].position.set(x, y, z);
        const k = i * 6;
        fio[k] = a.x;
        fio[k + 1] = 0;
        fio[k + 2] = a.z;
        fio[k + 3] = x;
        fio[k + 4] = y - 0.24;
        fio[k + 5] = z;
      }
      fioAttr.needsUpdate = true;
    },
  };
}

/** Luzes pontuais sem sombra que passeiam pela mesa; somem junto com o grupo da estação. */
export function criarLuzesMoveis(kit: KitDaFesta, grupo: Group): ParteDaFesta {
  const n = Math.min(CORES_DAS_LUZES.length, kit.orcamento.luzesMoveis);
  const luzes: PointLight[] = [];
  for (let i = 0; i < n; i++) {
    const luz = new PointLight(CORES_DAS_LUZES[i], INTENSIDADE_DAS_LUZES, 0, 2);
    luzes.push(luz);
    grupo.add(luz);
  }
  const p: Ponto3 = { x: 0, y: 0, z: 0 };
  return {
    atualizar(_dt, t) {
      for (let i = 0; i < n; i++) {
        posicaoDaLuz(i, t, p);
        luzes[i].position.set(p.x, p.y, p.z);
        luzes[i].intensity = intensidadeDaLuz(INTENSIDADE_DAS_LUZES, t, kit.lento);
      }
    },
  };
}

/** Refletores no chão em volta da mesa: feixes transparentes que varrem o céu em cores diferentes. */
export function criarFeixes(kit: KitDaFesta, grupo: Group): ParteDaFesta {
  const { rec, orcamento } = kit;
  const n = orcamento.feixes;
  const comprimento = 12;
  const geo = rec.geo(new ConeGeometry(1.3, comprimento, 14, 1, true));
  // O vértice do cone vai para a origem (em baixo) e a boca se abre para cima.
  geo.rotateX(Math.PI);
  geo.translate(0, comprimento / 2, 0);
  const mascara = rec.textura(texturaDoFeixe());
  const pivos: Group[] = [];
  const raio = LADO / 2 + 1.5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / 4;
    const material = rec.seguir(
      new MeshBasicMaterial({
        color: CORES_NEON[(i * 2) % CORES_NEON.length], alphaMap: mascara, transparent: true, opacity: kit.lento ? 0.14 : 0.24,
        depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false,
      }),
    );
    const feixe = new Mesh(geo, material);
    feixe.renderOrder = 5;
    const pivo = new Group();
    pivo.position.set(Math.cos(a) * raio, -0.2, Math.sin(a) * raio);
    pivo.add(feixe);
    grupo.add(pivo);
    pivos.push(pivo);
  }
  const incl = { x: 0, z: 0 };
  return {
    atualizar(_dt, t) {
      const lentidao = kit.lento ? 0.4 : 1;
      for (let i = 0; i < n; i++) {
        inclinacaoDoFeixe(i, t * lentidao, incl);
        pivos[i].rotation.set(incl.x, 0, incl.z);
      }
    },
  };
}
