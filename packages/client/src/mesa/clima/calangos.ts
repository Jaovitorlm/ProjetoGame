// Calangos andando pela terra seca em volta da mesa: corpo, cabeça, quatro pernas e rabo em três pedaços que balança.
// Andam um pouco, param (e fazem flexões, como calango faz) e escolhem outro canto, sempre fora do tabuleiro.
import { CylinderGeometry, Group, Mesh, MeshLambertMaterial, SphereGeometry } from 'three';
import { LADO, PISO } from '../geometria';
import type { Recursos } from '../objetos';

/** Metade do lado do quadrado do tabuleiro mais uma folga: o calango nunca pisa aí. */
const LADO_PROIBIDO = LADO / 2 + 0.6;
const RAIO_MIN = 6.5;
const RAIO_MAX = 12;
const VELOCIDADE_ANDANDO = 0.55;
const VELOCIDADE_CORRENDO = 1.8;
const SEGMENTOS_DO_RABO = 3;

export interface Destino {
  x: number;
  z: number;
}

/** O ponto está longe o bastante do tabuleiro e dentro da área onde os calangos vivem. */
export function pontoLivre(x: number, z: number): boolean {
  if (Math.max(Math.abs(x), Math.abs(z)) < LADO_PROIBIDO) return false;
  const raio = Math.hypot(x, z);
  return raio >= RAIO_MIN && raio <= RAIO_MAX;
}

/** A reta de um ponto a outro não passa por cima do tabuleiro (testa vários pontos no caminho). */
export function caminhoLivre(x0: number, z0: number, x1: number, z1: number): boolean {
  for (let i = 0; i <= 12; i++) {
    const k = i / 12;
    if (Math.max(Math.abs(x0 + (x1 - x0) * k), Math.abs(z0 + (z1 - z0) * k)) < LADO_PROIBIDO) return false;
  }
  return true;
}

/**
 * Um destino a até `alcance` de distância, com caminho livre. `sorteio` devolve números de 0 a 1. Sem destino bom depois
 * de algumas tentativas, devolve o próprio ponto (o calango fica parado mais um pouco).
 */
export function escolherDestino(x: number, z: number, alcance: number, sorteio: () => number, saida: Destino = { x: 0, z: 0 }): Destino {
  for (let tentativa = 0; tentativa < 10; tentativa++) {
    const angulo = sorteio() * Math.PI * 2;
    const distancia = alcance * (0.4 + sorteio() * 0.6);
    const nx = x + Math.cos(angulo) * distancia;
    const nz = z + Math.sin(angulo) * distancia;
    if (pontoLivre(nx, nz) && caminhoLivre(x, z, nx, nz)) {
      saida.x = nx;
      saida.z = nz;
      return saida;
    }
  }
  saida.x = x;
  saida.z = z;
  return saida;
}

/** Menor diferença entre dois ângulos, de -PI a PI. */
function diferencaDeAngulo(de: number, para: number): number {
  return Math.atan2(Math.sin(para - de), Math.cos(para - de));
}

interface Calango {
  raiz: Group;
  corpo: Group;
  rabo: Group[];
  pernas: Group[];
  x: number;
  z: number;
  giro: number;
  destino: Destino;
  andando: boolean;
  velocidade: number;
  /** Quanto falta para trocar entre andar e parar. */
  tempo: number;
  fase: number;
  /** Fase da flexão (cabeça subindo e descendo) enquanto parado. */
  flexao: number;
}

function criarCalango(rec: Recursos, tamanho: number): Calango {
  const pele = rec.seguir(new MeshLambertMaterial({ color: 0x54402e, flatShading: true }));
  const pescoco = rec.seguir(new MeshLambertMaterial({ color: 0x7d5f3d, flatShading: true }));
  const raiz = new Group();
  const corpo = new Group();
  raiz.add(corpo);

  const tronco = new Mesh(rec.geo(new SphereGeometry(0.5, 8, 6)), pele);
  tronco.scale.set(0.15, 0.09, 0.34);
  tronco.position.y = 0.09;
  corpo.add(tronco);
  const cabeca = new Mesh(rec.geo(new SphereGeometry(0.5, 8, 6)), pescoco);
  cabeca.scale.set(0.11, 0.075, 0.15);
  cabeca.position.set(0, 0.1, 0.22);
  corpo.add(cabeca);

  // Rabo em três pedaços, cada um preso na ponta do anterior, afinando até a ponta.
  const rabo: Group[] = [];
  let pai: Group = corpo;
  let comprimento = 0.2;
  let raio = 0.045;
  for (let i = 0; i < SEGMENTOS_DO_RABO; i++) {
    const pivo = new Group();
    pivo.position.set(0, i === 0 ? 0.09 : 0, i === 0 ? -0.15 : -comprimento / 0.74);
    const g = rec.geo(new CylinderGeometry(raio * 0.7, raio, comprimento, 5, 1, false));
    // O cilindro nasce em pé; deitado, o lado fino aponta para trás.
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -comprimento / 2);
    pivo.add(new Mesh(g, pele));
    pai.add(pivo);
    rabo.push(pivo);
    pai = pivo;
    raio *= 0.7;
    comprimento *= 0.74;
  }

  // Pernas: pivô no ombro, perna abre para o lado e balança para frente e para trás.
  const pernas: Group[] = [];
  const geometriaDaPerna = rec.geo(new CylinderGeometry(0.014, 0.02, 0.1, 4));
  geometriaDaPerna.translate(0, -0.05, 0);
  for (const [lado, z] of [[1, 0.1], [-1, 0.1], [1, -0.1], [-1, -0.1]] as const) {
    const pivo = new Group();
    pivo.position.set(lado * 0.07, 0.09, z);
    const perna = new Mesh(geometriaDaPerna, pele);
    perna.rotation.z = lado * 0.9;
    pivo.add(perna);
    corpo.add(pivo);
    pernas.push(pivo);
  }

  raiz.scale.setScalar(tamanho);
  return { raiz, corpo, rabo, pernas, x: 0, z: 0, giro: 0, destino: { x: 0, z: 0 }, andando: false, velocidade: VELOCIDADE_ANDANDO, tempo: 0, fase: 0, flexao: 0 };
}

export interface Calangos {
  grupo: Group;
  atualizar(dt: number, t: number): void;
}

/** `quantos` calangos espalhados pela terra. Sorteios de movimento usam `sorteio` (injetável para teste). */
export function criarCalangos(rec: Recursos, quantos: number, sorteio: () => number = Math.random): Calangos {
  const grupo = new Group();
  const lista: Calango[] = [];
  for (let i = 0; i < quantos; i++) {
    const c = criarCalango(rec, 0.95 + sorteio() * 0.45);
    // Ponto de partida: qualquer ponto livre da coroa, repartido em ângulos diferentes para não nascerem juntos.
    for (let tentativa = 0; tentativa < 40; tentativa++) {
      const angulo = ((i + sorteio() * 0.8) / quantos) * Math.PI * 2;
      const raio = RAIO_MIN + 0.5 + sorteio() * (RAIO_MAX - RAIO_MIN - 1);
      if (pontoLivre(Math.cos(angulo) * raio, Math.sin(angulo) * raio)) {
        c.x = Math.cos(angulo) * raio;
        c.z = Math.sin(angulo) * raio;
        break;
      }
    }
    c.giro = sorteio() * Math.PI * 2;
    c.tempo = sorteio() * 3;
    c.fase = sorteio() * 10;
    c.destino.x = c.x;
    c.destino.z = c.z;
    grupo.add(c.raiz);
    lista.push(c);
  }

  return {
    grupo,
    atualizar(dt, t) {
      for (const c of lista) {
        c.tempo -= dt;
        if (c.tempo <= 0) {
          if (c.andando) {
            // Parou: faz umas flexões, olhando em volta.
            c.andando = false;
            c.tempo = 1.5 + sorteio() * 3;
          } else {
            c.andando = true;
            c.tempo = 1.5 + sorteio() * 3.5;
            // De vez em quando sai correndo, num pique curto.
            c.velocidade = sorteio() < 0.3 ? VELOCIDADE_CORRENDO : VELOCIDADE_ANDANDO;
            escolherDestino(c.x, c.z, c.velocidade * c.tempo + 0.5, sorteio, c.destino);
          }
        }

        const dx = c.destino.x - c.x;
        const dz = c.destino.z - c.z;
        const falta = Math.hypot(dx, dz);
        const andaAgora = c.andando && falta > 0.05;
        if (andaAgora) {
          // Vira devagar para o destino e anda no rumo que está olhando.
          const alvo = Math.atan2(dx, dz);
          c.giro += Math.max(-1, Math.min(1, diferencaDeAngulo(c.giro, alvo))) * Math.min(1, dt * 6) * 1.2;
          const passo = Math.min(falta, c.velocidade * dt);
          c.x += Math.sin(c.giro) * passo;
          c.z += Math.cos(c.giro) * passo;
          c.fase += dt * (c.velocidade > 1 ? 22 : 11);
        } else if (c.andando) {
          c.tempo = 0;
        } else {
          c.flexao += dt * 7;
        }

        c.raiz.position.set(c.x, PISO, c.z);
        c.raiz.rotation.y = c.giro + (andaAgora ? Math.sin(c.fase) * 0.1 : 0);

        // Pernas em diagonal: uma dupla vai para frente quando a outra vai para trás.
        const passada = andaAgora ? Math.sin(c.fase) * 0.7 : 0;
        c.pernas[0]!.rotation.x = passada;
        c.pernas[3]!.rotation.x = passada;
        c.pernas[1]!.rotation.x = -passada;
        c.pernas[2]!.rotation.x = -passada;
        // Rabo: ondula, mais na ponta; parado, balança bem de leve.
        const ondulacao = andaAgora ? 0.35 : 0.1;
        for (let i = 0; i < c.rabo.length; i++) c.rabo[i]!.rotation.y = Math.sin(c.fase * (andaAgora ? 1 : 0.4) - i * 0.9 + t * (andaAgora ? 0 : 1.2)) * ondulacao;
        // Parado, levanta a frente do corpo e abaixa de novo (flexão).
        c.corpo.rotation.x = andaAgora ? 0 : -Math.max(0, Math.sin(c.flexao)) * 0.35;
      }
    },
  };
}
