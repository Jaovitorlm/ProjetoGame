// Tempo seco: poeira no ar e matinhos murchos em volta da mesa (a terra rachada vem do ambiente).
import { BufferAttribute, BufferGeometry, ConeGeometry, Group, Mesh, Points, PointsMaterial } from 'three';
import { LADO } from '../geometria';
import { Recursos } from '../objetos';
import type { ContextoDoClima, EfeitoDeClima } from './tipos';

const ALCANCE = 12;

export function criarSeco(ctx: ContextoDoClima): EfeitoDeClima {
  const rec = new Recursos();
  const grupo = new Group();

  const n = ctx.orcamento.poeira;
  const posicoes = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    posicoes[i * 3] = (Math.random() - 0.5) * ALCANCE * 2;
    posicoes[i * 3 + 1] = 0.3 + Math.random() * 5;
    posicoes[i * 3 + 2] = (Math.random() - 0.5) * ALCANCE * 2;
  }
  const geometria = rec.geo(new BufferGeometry());
  const atributo = new BufferAttribute(posicoes, 3);
  geometria.setAttribute('position', atributo);
  grupo.add(new Points(geometria, rec.seguir(new PointsMaterial({ color: 0xe0a466, size: 0.09, transparent: true, opacity: 0.7 }))));

  const matinho = rec.geo(new ConeGeometry(0.14, 0.5, 6));
  const material = rec.material(0x8a6b2a);
  for (let i = 0; i < ctx.orcamento.matinhos; i++) {
    const ang = (i / ctx.orcamento.matinhos) * Math.PI * 2;
    const raio = LADO / 2 + 1 + (i % 3) * 0.5;
    const m = new Mesh(matinho, material);
    m.position.set(Math.cos(ang) * raio, 0, Math.sin(ang) * raio);
    m.rotation.z = 0.5 + (i % 4) * 0.12;
    m.castShadow = true;
    grupo.add(m);
  }

  return {
    grupo,
    atualizar(dt, t) {
      for (let i = 0; i < n; i++) {
        const k = i * 3;
        posicoes[k] += dt * (0.5 + (i % 5) * 0.12);
        posicoes[k + 1] += Math.sin(t + i) * dt * 0.1;
        if (posicoes[k] > ALCANCE) posicoes[k] = -ALCANCE;
      }
      atributo.needsUpdate = true;
    },
    dispose() {
      rec.dispose();
    },
  };
}
