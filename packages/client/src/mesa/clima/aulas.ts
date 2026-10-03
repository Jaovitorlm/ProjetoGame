// Volta às aulas da UFU: estudantes de mochila indo e vindo, o ônibus do SIT lotado dando a volta na mesa, e um dia de sol
// cheio de vida (nuvens, folhas de caderno, aviõezinhos de papel, sabiás e ícones escolares subindo das casas afetadas).
// Estudantes, ônibus e sabiás são ilustrações em papelão, sempre de frente para a câmera.
import { Group, type Mesh } from 'three';
import { CANTO, PISO, poseDaCasa } from '../geometria';
import { fabricaDePapelao } from '../modelos';
import { Recursos } from '../objetos';
import { criarCenarioVerde } from './cenarioVerde';
import { criarAvioes, criarHalos, criarIcones, criarNuvens, criarPapeis, criarSol, type ParteDaAula } from './aulasAmbiente';
import { pontoNoPercurso, type PontoDoPercurso } from './percurso';
import { texturaDoHalo } from './texturasClima';
import type { ContextoDoClima, EfeitoDeClima } from './tipos';

/** Casas do grupo amarelo, no lado de cima do tabuleiro (Umuarama, Santa Mônica, UFU). */
const PRIMEIRA_AMARELA = 26;
const ULTIMA_AMARELA = 29;
const TRANSPORTE_COLETIVO = 5;
const AFASTAMENTO_DO_ONIBUS = 1;
const VOLTAS_POR_SEGUNDO_DO_ONIBUS = 0.03;
const ALTURA_DO_ESTUDANTE = 0.62;
const ALTURA_DO_ONIBUS = 1.1;

/** Trecho de calçada onde os estudantes andam de um lado para o outro. */
interface Calcada {
  xMin: number;
  xMax: number;
  z: number;
}

interface Estudante {
  figura: Mesh;
  calcada: Calcada;
  fase: number;
  velocidade: number;
  faixa: number;
}

export function criarAulas(ctx: ContextoDoClima): EfeitoDeClima {
  const rec = new Recursos();
  const grupo = new Group();
  const { camera, cenario, orcamento } = ctx;
  const halo = rec.textura(texturaDoHalo());
  const lento = !orcamento.flashEClarao;

  // Duas calçadas: a do grupo amarelo (em cima) e a do Transporte Coletivo (embaixo).
  const inicio = poseDaCasa(PRIMEIRA_AMARELA);
  const fim = poseDaCasa(ULTIMA_AMARELA);
  const terminal = poseDaCasa(TRANSPORTE_COLETIVO);
  const calcadas: Calcada[] = [
    { xMin: Math.min(inicio.x, fim.x) - 0.6, xMax: Math.max(inicio.x, fim.x) + 0.6, z: inicio.z - CANTO / 2 - 0.5 },
    { xMin: terminal.x - 1.8, xMax: terminal.x + 1.8, z: terminal.z + CANTO / 2 + 0.5 },
  ];

  const estudantes: Estudante[] = [];
  if (cenario.estudante) {
    const novo = fabricaDePapelao(rec, cenario.estudante, ALTURA_DO_ESTUDANTE);
    for (let i = 0; i < orcamento.estudantes; i++) {
      const figura = novo();
      grupo.add(figura);
      estudantes.push({
        figura,
        calcada: calcadas[i % calcadas.length],
        fase: Math.random() * 6,
        velocidade: 0.25 + Math.random() * 0.25,
        faixa: Math.floor(i / calcadas.length) % 2,
      });
    }
  }

  const onibus = cenario.onibus ? fabricaDePapelao(rec, cenario.onibus, ALTURA_DO_ONIBUS)() : null;
  if (onibus) grupo.add(onibus);
  const ponto: PontoDoPercurso = { x: 0, z: 0, giro: 0 };

  // Campus: gramado no chão, árvores, canteiros, postes de luz e bancos em volta do tabuleiro.
  grupo.add(
    criarCenarioVerde(rec, {
      arvores: Math.max(4, Math.round(orcamento.arvores * 0.75)),
      arbustos: Math.max(3, Math.round(orcamento.matinhos * 0.3)),
      canteiros: Math.max(3, Math.round(orcamento.matinhos * 0.35)),
      postes: Math.max(2, Math.round(orcamento.arvores * 0.4)),
      bancos: Math.max(2, Math.round(orcamento.arvores * 0.3)),
      semente: 47,
    }),
  );
  const partes: ParteDaAula[] = [
    criarSol(rec, halo, grupo),
    criarNuvens(rec, halo, grupo, orcamento.nuvens),
    criarPapeis(rec, grupo, orcamento.papeis, lento),
    criarAvioes(rec, grupo, orcamento.avioes),
    criarIcones(rec, grupo, orcamento.icones),
    criarHalos(rec, grupo),
  ];

  return {
    grupo,
    atualizar(dt, t) {
      for (const e of estudantes) {
        const largura = e.calcada.xMax - e.calcada.xMin;
        const fase = (t * e.velocidade + e.fase) % (2 * largura);
        const indo = fase < largura;
        const x = e.calcada.xMin + (indo ? fase : 2 * largura - fase);
        const z = e.calcada.z + (e.calcada.z > 0 ? 1 : -1) * e.faixa * 0.35;
        e.figura.position.set(x, PISO + Math.abs(Math.sin(t * 6 + e.fase)) * 0.04, z);
        e.figura.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z);
      }
      if (onibus) {
        pontoNoPercurso(t * VOLTAS_POR_SEGUNDO_DO_ONIBUS, AFASTAMENTO_DO_ONIBUS, ponto);
        // O ônibus sacoleja no asfalto.
        onibus.position.set(ponto.x, PISO + Math.abs(Math.sin(t * 5)) * 0.05, ponto.z);
        onibus.rotation.y = Math.atan2(camera.position.x - ponto.x, camera.position.z - ponto.z);
        onibus.rotation.z = Math.sin(t * 5) * 0.025;
      }
      for (const p of partes) p.atualizar(dt, t);
    },
    dispose() {
      rec.dispose();
    },
  };
}
