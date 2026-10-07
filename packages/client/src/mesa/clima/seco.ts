// Tempo seco: cerrado ressecado em volta da mesa (árvores tortas, capim e arbustos secos espalhados, calangos andando),
// poeira no ar e redemoinhos de poeira passeando. A terra rachada vem do ambiente.
import { BufferAttribute, BufferGeometry, Group, Points, PointsMaterial, type Mesh } from 'three';
import { criarCigarras } from '../../lib/som';
import { LADO, PISO } from '../geometria';
import { Recursos } from '../objetos';
import { fabricaDeArvoresSecas, plantar } from './arvoresSecas';
import { espalhar } from './espalhar';
import { criarCalangos } from './calangos';
import { fabricaDeMatoSeco } from './matoSeco';
import type { ContextoDoClima, EfeitoDeClima } from './tipos';

const ALCANCE = 12;
const PARTICULAS_POR_REDEMOINHO = 80;
const ALTURA_DO_REDEMOINHO = 2.4;

export interface PontoDoRedemoinho {
  x: number;
  y: number;
  z: number;
}

/** Partícula `i` de um redemoinho no instante `t`: sobe em espiral, abrindo mais perto do topo. */
export function pontoDoRedemoinho(i: number, total: number, t: number, saida: PontoDoRedemoinho = { x: 0, y: 0, z: 0 }): PontoDoRedemoinho {
  const altura = ((i / total + t * 0.12) % 1) * ALTURA_DO_REDEMOINHO;
  const raio = 0.12 + 0.5 * (altura / ALTURA_DO_REDEMOINHO);
  const angulo = t * 3.2 + i * 2.4 + altura * 2.2;
  saida.x = Math.cos(angulo) * raio;
  saida.y = altura;
  saida.z = Math.sin(angulo) * raio;
  return saida;
}

/** Onde o centro do redemoinho `n` está: caminha devagar numa volta larga em torno da mesa. */
export function centroDoRedemoinho(n: number, t: number): { x: number; z: number } {
  const angulo = t * 0.07 * (n % 2 ? -1 : 1) + n * 2.5;
  const raio = 9 + 2.5 * Math.sin(t * 0.11 + n * 1.7);
  return { x: Math.cos(angulo) * raio, z: Math.sin(angulo) * raio };
}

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

  // Capim e arbustos secos espalhados pela mesa toda: 3D de verdade, com um balanço leve no vento seco.
  const matos: Mesh[] = [];
  const novoMato = fabricaDeMatoSeco(rec);
  espalhar(ctx.orcamento.matinhos, 6, 15, 0.9, 7, LADO / 2 + 0.7).forEach((p, i) => {
    // Quase tudo é touceira de capim; de vez em quando, um arbustinho.
    const m = novoMato(i % 4 === 3 ? 'arbusto' : 'capim', i);
    m.position.set(p.x, PISO, p.z);
    m.scale.setScalar(1 + p.tamanho * 0.8);
    m.rotation.y = p.giro;
    m.userData.fase = i * 1.7;
    grupo.add(m);
    matos.push(m);
  });

  // Árvores do cerrado, mais longe do tabuleiro que os matinhos.
  const nova = fabricaDeArvoresSecas(rec);
  espalhar(ctx.orcamento.arvores, 7, 13, 2.8, 19, LADO / 2 + 1.2).forEach((p, i) => {
    plantar(grupo, nova(i), p.x, p.z, 0.85 + p.tamanho * 0.6, p.giro);
    for (const m of grupo.children.slice(-2)) m.position.y = PISO;
  });

  // Redemoinhos de poeira: colunas de partículas girando que andam pela mesa.
  const redemoinhos = Array.from({ length: ctx.orcamento.redemoinhos }, () => {
    const pos = new Float32Array(PARTICULAS_POR_REDEMOINHO * 3);
    const geo = rec.geo(new BufferGeometry());
    const attr = new BufferAttribute(pos, 3);
    geo.setAttribute('position', attr);
    const pontos = new Points(geo, rec.seguir(new PointsMaterial({ color: 0xd9b06a, size: 0.13, transparent: true, opacity: 0.55, depthWrite: false })));
    pontos.frustumCulled = false;
    grupo.add(pontos);
    return { pos, attr, pontos };
  });
  const ponto: PontoDoRedemoinho = { x: 0, y: 0, z: 0 };

  const calangos = criarCalangos(rec, ctx.orcamento.calangos);
  grupo.add(calangos.grupo);

  const cigarras = criarCigarras();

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
      redemoinhos.forEach((r, k) => {
        const centro = centroDoRedemoinho(k, t);
        for (let i = 0; i < PARTICULAS_POR_REDEMOINHO; i++) {
          pontoDoRedemoinho(i, PARTICULAS_POR_REDEMOINHO, t, ponto);
          r.pos[i * 3] = centro.x + ponto.x;
          r.pos[i * 3 + 1] = PISO + 0.05 + ponto.y;
          r.pos[i * 3 + 2] = centro.z + ponto.z;
        }
        r.attr.needsUpdate = true;
      });
      for (const m of matos) m.rotation.z = Math.sin(t * 1.6 + (m.userData.fase as number)) * 0.04;
      calangos.atualizar(dt, t);
    },
    definirIntensidade(intensidade) {
      cigarras?.intensidade(intensidade);
    },
    dispose() {
      cigarras?.parar();
      rec.dispose();
    },
  };
}
