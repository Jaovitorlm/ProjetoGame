// Volta às aulas da UFU: trânsito de estudantes de mochila saindo do Terminal (Transporte Coletivo) para as escolas do
// grupo amarelo (Umuarama, Santa Mônica, UFU) e voltando, o ônibus do SIT lotado fazendo a mesma viagem, e um dia de sol
// cheio de vida (nuvens, folhas de caderno, aviõezinhos de papel e ícones escolares subindo das casas afetadas).
// Estudantes e ônibus são ilustrações em papelão, sempre de frente para a câmera.
import { Group, type Mesh } from 'three';
import { PISO } from '../geometria';
import { fabricaDePapelao } from '../modelos';
import { Recursos } from '../objetos';
import { criarCenarioVerde } from './cenarioVerde';
import { criarAvioes, criarHalos, criarIcones, criarNuvens, criarPapeis, criarSol, type ParteDaAula } from './aulasAmbiente';
import { distanciaDoOnibus, ESCOLAS, etapaDoEstudante, pontoNaRota, rotaDoOnibus, rotaDoTerminalAEscola, type PontoNaRota, type Rota, type TempoDoEstudante } from './transito';
import { texturaDoHalo } from './texturasClima';
import type { ContextoDoClima, EfeitoDeClima } from './tipos';

const VELOCIDADE_DO_ONIBUS = 1.3;
const PARADA_DO_ONIBUS = 4;
const ALTURA_DO_ESTUDANTE = 0.62;
const ALTURA_DO_ONIBUS = 1.1;

interface Estudante {
  figura: Mesh;
  rota: Rota;
  tempo: TempoDoEstudante;
  /** Adianta o ciclo para os estudantes não saírem todos juntos. */
  fase: number;
  /** Deslocamento para o lado, para quem anda junto não ficar na mesma linha. */
  lateral: number;
}

export function criarAulas(ctx: ContextoDoClima): EfeitoDeClima {
  const rec = new Recursos();
  const grupo = new Group();
  const { camera, cenario, orcamento } = ctx;
  const halo = rec.textura(texturaDoHalo());
  const lento = !orcamento.flashEClarao;

  const estudantes: Estudante[] = [];
  if (cenario.estudante) {
    const novo = fabricaDePapelao(rec, cenario.estudante, ALTURA_DO_ESTUDANTE);
    for (let i = 0; i < orcamento.estudantes; i++) {
      const figura = novo();
      figura.visible = false;
      grupo.add(figura);
      estudantes.push({
        figura,
        // Cada um vai para uma das três escolas, uns pela direita da mesa e outros pela esquerda.
        rota: rotaDoTerminalAEscola(ESCOLAS[i % ESCOLAS.length]!, i % 2 ? 1 : -1),
        tempo: { espera: 1 + Math.random() * 5, escola: 3 + Math.random() * 3, velocidade: 0.5 + Math.random() * 0.2 },
        fase: Math.random() * 60,
        lateral: ((i % 3) - 1) * 0.2,
      });
    }
  }

  const onibus = cenario.onibus ? fabricaDePapelao(rec, cenario.onibus, ALTURA_DO_ONIBUS)() : null;
  if (onibus) grupo.add(onibus);
  const rotaDoSit = rotaDoOnibus();
  const ciclo = { velocidade: VELOCIDADE_DO_ONIBUS, parada: PARADA_DO_ONIBUS };
  const ponto: PontoNaRota = { x: 0, z: 0, dx: 0, dz: 1 };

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
        const { etapa, distancia } = etapaDoEstudante(e.rota, e.tempo, t + e.fase);
        // Dentro da escola ninguém aparece.
        e.figura.visible = etapa !== 'na_escola';
        if (!e.figura.visible) continue;
        pontoNaRota(e.rota, distancia, ponto);
        const andando = etapa === 'indo' || etapa === 'voltando';
        const x = ponto.x - ponto.dz * e.lateral;
        const z = ponto.z + ponto.dx * e.lateral;
        // Anda saltitando; esperando no terminal, só balança de leve.
        e.figura.position.set(x, PISO + (andando ? Math.abs(Math.sin(t * 6 + e.fase)) * 0.04 : 0), z);
        e.figura.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z);
        e.figura.rotation.z = andando ? 0 : Math.sin(t * 2 + e.fase) * 0.03;
      }
      if (onibus) {
        const { distancia, andando } = distanciaDoOnibus(rotaDoSit, ciclo, t);
        pontoNaRota(rotaDoSit, distancia, ponto);
        // O ônibus sacoleja no asfalto enquanto anda e fica firme parado.
        onibus.position.set(ponto.x, PISO + (andando ? Math.abs(Math.sin(t * 5)) * 0.05 : 0), ponto.z);
        onibus.rotation.y = Math.atan2(camera.position.x - ponto.x, camera.position.z - ponto.z);
        onibus.rotation.z = andando ? Math.sin(t * 5) * 0.025 : 0;
      }
      for (const p of partes) p.atualizar(dt, t);
    },
    dispose() {
      rec.dispose();
    },
  };
}
