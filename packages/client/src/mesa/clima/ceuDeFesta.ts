// Céu da noite de festa: estrelas que cintilam e a lua cheia. As lanternas flutuantes ficam em ./confete.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Group, Points, PointsMaterial, Sprite, SpriteMaterial } from 'three';
import type { KitDaFesta, ParteDaFesta } from './festa';
import { texturaDaLua } from './texturasFesta';

const RAIO_DO_CEU = 60;
const TONS = [[1, 1, 1], [0.7, 0.8, 1], [1, 0.92, 0.7], [0.85, 0.7, 1]];

export function criarCeu(kit: KitDaFesta, grupo: Group): ParteDaFesta {
  const { rec, rng, orcamento, lento } = kit;
  // Duas metades que cintilam em contrafase; o material ignora a neblina porque o céu fica além dela.
  const metade = Math.ceil(orcamento.estrelas / 2);
  const materiais = [0, 1].map(() =>
    rec.seguir(new PointsMaterial({ size: 0.9, map: kit.halo, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false })),
  );
  for (let m = 0; m < 2; m++) {
    const pos = new Float32Array(metade * 3);
    const cores = new Float32Array(metade * 3);
    for (let i = 0; i < metade; i++) {
      const az = rng() * Math.PI * 2;
      // Acima do horizonte: sem estrelas escondidas atrás do chão.
      const elev = Math.asin(0.08 + 0.92 * rng());
      pos[i * 3] = RAIO_DO_CEU * Math.cos(elev) * Math.cos(az);
      pos[i * 3 + 1] = RAIO_DO_CEU * Math.sin(elev);
      pos[i * 3 + 2] = RAIO_DO_CEU * Math.cos(elev) * Math.sin(az);
      const tom = TONS[Math.floor(rng() * TONS.length)];
      const forca = 0.5 + 0.5 * rng();
      cores.set([tom[0] * forca, tom[1] * forca, tom[2] * forca], i * 3);
    }
    const geo = rec.geo(new BufferGeometry());
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    geo.setAttribute('color', new BufferAttribute(cores, 3));
    const estrelas = new Points(geo, materiais[m]);
    estrelas.frustumCulled = false;
    estrelas.renderOrder = -1;
    grupo.add(estrelas);
  }

  const lua = new Sprite(rec.seguir(new SpriteMaterial({ map: rec.textura(texturaDaLua()), depthWrite: false, fog: false })));
  lua.position.set(-26, 24, -42);
  lua.scale.setScalar(9);
  lua.renderOrder = -1;
  grupo.add(lua);

  return {
    atualizar(_dt, t) {
      const ritmo = lento ? 0.4 : 1;
      materiais[0].opacity = 0.65 + 0.35 * Math.sin(t * 1.6 * ritmo);
      materiais[1].opacity = 0.65 - 0.35 * Math.sin(t * 1.6 * ritmo);
    },
  };
}
