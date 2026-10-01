// Volta às aulas da UFU: estudantes de mochila perto do grupo amarelo e o ônibus do SIT lotado dando a volta na mesa.
import { BoxGeometry, CylinderGeometry, Group, Mesh } from 'three';
import { CANTO, PISO, poseDaCasa } from '../geometria';
import { Recursos } from '../objetos';
import { criarBoneco, criarKitDeFiguras } from './figuras';
import { pontoNoPercurso, type PontoDoPercurso } from './percurso';
import type { ContextoDoClima, EfeitoDeClima } from './tipos';

const CAMISAS = [0x1e88e5, 0xe53935, 0x43a047, 0x8e24aa, 0xfb8c00, 0x00897b, 0x3949ab, 0xd81b60];
const PELES = [0xf1c27d, 0xc68642, 0x8d5524, 0xe0ac69];
/** Casas do grupo amarelo, no lado de cima do tabuleiro (Umuarama, Santa Mônica, UFU). */
const PRIMEIRA_AMARELA = 26;
const ULTIMA_AMARELA = 29;
const AFASTAMENTO_DO_ONIBUS = 1;
const VOLTAS_POR_SEGUNDO_DO_ONIBUS = 0.03;

interface Estudante {
  figura: Group;
  fase: number;
  velocidade: number;
  faixa: number;
}

export function criarAulas(ctx: ContextoDoClima): EfeitoDeClima {
  const rec = new Recursos();
  const grupo = new Group();
  const figuras = criarKitDeFiguras(rec);
  const mochila = rec.material(0x263238);
  const camisas = CAMISAS.map((c) => rec.material(c));
  const peles = PELES.map((c) => rec.material(c));

  const inicio = poseDaCasa(PRIMEIRA_AMARELA);
  const fim = poseDaCasa(ULTIMA_AMARELA);
  const xMin = Math.min(inicio.x, fim.x) - 0.6;
  const xMax = Math.max(inicio.x, fim.x) + 0.6;
  const zBase = inicio.z - CANTO / 2 - 0.5;

  const estudantes: Estudante[] = [];
  for (let i = 0; i < ctx.orcamento.estudantes; i++) {
    const figura = criarBoneco(figuras, camisas[i % camisas.length], peles[i % peles.length], { mochila });
    grupo.add(figura);
    estudantes.push({ figura, fase: Math.random() * 6, velocidade: 0.25 + Math.random() * 0.25, faixa: i % 2 });
  }

  // Ônibus do SIT: corpo azul com faixa branca, longo no eixo x (frente para +x).
  const onibus = new Group();
  const azul = new Mesh(rec.geo(new BoxGeometry(1.5, 0.55, 0.6)), rec.material(0x1f6fb8));
  azul.position.y = 0.38;
  const faixa = new Mesh(rec.geo(new BoxGeometry(1.52, 0.16, 0.62)), rec.material(0xf5f5f5));
  faixa.position.y = 0.52;
  onibus.add(azul, faixa);
  const roda = rec.geo(new CylinderGeometry(0.12, 0.12, 0.08, 12));
  const preto = rec.material(0x222222);
  for (const [x, z] of [[0.5, 0.3], [0.5, -0.3], [-0.5, 0.3], [-0.5, -0.3]]) {
    const r = new Mesh(roda, preto);
    r.rotation.x = Math.PI / 2;
    r.position.set(x, 0.12, z);
    onibus.add(r);
  }
  onibus.traverse((o) => {
    o.castShadow = true;
  });
  grupo.add(onibus);
  const ponto: PontoDoPercurso = { x: 0, z: 0, giro: 0 };

  return {
    grupo,
    atualizar(_dt, t) {
      for (const e of estudantes) {
        const largura = xMax - xMin;
        const fase = (t * e.velocidade + e.fase) % (2 * largura);
        const indo = fase < largura;
        const x = xMin + (indo ? fase : 2 * largura - fase);
        e.figura.position.set(x, PISO + Math.abs(Math.sin(t * 6 + e.fase)) * 0.04, zBase - e.faixa * 0.35);
        e.figura.rotation.y = indo ? Math.PI / 2 : -Math.PI / 2;
      }
      pontoNoPercurso(t * VOLTAS_POR_SEGUNDO_DO_ONIBUS, AFASTAMENTO_DO_ONIBUS, ponto);
      onibus.position.set(ponto.x, PISO, ponto.z);
      onibus.rotation.y = ponto.giro;
    },
    dispose() {
      rec.dispose();
    },
  };
}
