// Lógica pura da festa do Camaru: ritmo, piscar das lâmpadas, trajetórias das luzes, agenda e física dos fogos, confete. Sem WebGL.
import type { Object3D, Texture } from 'three';
import { LADO } from '../geometria';
import type { Recursos } from '../objetos';
import type { Orcamento } from './orcamento';
import type { ContextoDoClima } from './tipos';

export type Rng = () => number;

export interface Ponto3 {
  x: number;
  y: number;
  z: number;
}

/** O que todo pedaço da festa precisa para se montar. */
export interface KitDaFesta {
  rec: Recursos;
  /** Brilho redondo e suave, compartilhado. */
  halo: Texture;
  rng: Rng;
  orcamento: Orcamento;
  cenario: ContextoDoClima['cenario'];
  camera: Object3D;
  /** Efeitos reduzidos: piscar lento e suave. */
  lento: boolean;
}

/** Cada pedaço da festa (varal, fogos, palco...) se atualiza por quadro sem alocar. */
export interface ParteDaFesta {
  atualizar(dt: number, t: number): void;
}

/** Cores de neon das luzes (rosa, ciano, âmbar, violeta, verde, vermelho). */
export const CORES_NEON = [0xff3d9a, 0x2ee6ff, 0xffb02e, 0xa56bff, 0x62ff8a, 0xff5a3d];
/** Bandeirinhas de festa junina e de rodeio: mais saturadas que as do esboço antigo. */
export const CORES_DAS_BANDEIRAS = [0xff2d55, 0xffd60a, 0x2d9cff, 0x30d158, 0xff9f0a, 0xbf5af2];

/** Componentes de 0 a 1 de uma cor 0xRRGGBB, para preencher buffers de cor por vértice. */
export function canaisDaCor(hex: number): [number, number, number] {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

/** Resto da divisão que nunca é negativo: o primeiro quadro pode trazer um tempo levemente negativo. */
export function modulo(n: number, q: number): number {
  return ((n % q) + q) % q;
}

/** Ritmo do show: 120 batidas por minuto. */
export const BATIDAS_POR_SEGUNDO = 2;

/** 1 no instante da batida e decai depressa até a próxima. */
export function pulsoDaBatida(t: number): number {
  const fase = (((t * BATIDAS_POR_SEGUNDO) % 1) + 1) % 1;
  return Math.exp(-fase * 5);
}

export function indiceDaBatida(t: number): number {
  return Math.floor(t * BATIDAS_POR_SEGUNDO);
}

/** Onda que corre pelo varal; no modo reduzido é mais lenta e nunca apaga por completo (sem pisca forte). */
export function brilhoDaLampada(t: number, i: number, lento: boolean): number {
  const onda = 0.5 + 0.5 * Math.sin(t * (lento ? 1.2 : 4.5) - i * 0.7);
  return lento ? 0.55 + 0.45 * onda : 0.2 + 0.8 * onda;
}

/** Cor (índice na paleta) da lâmpada `i`: a sequência desliza pelo varal com o tempo. */
export function corDaLampada(t: number, i: number, quantas: number, lento: boolean): number {
  return modulo(i + Math.floor(t * (lento ? 0.4 : 1.1)), quantas);
}

/** Pulso suave de 0 a 1 usado nos halos das casas afetadas. */
export function pulsoDoHalo(t: number, i: number, lento: boolean): number {
  return 0.5 + 0.5 * Math.sin(t * (lento ? 1.4 : 3.6) + i * 1.3);
}

const METADE = LADO / 2;
/** Postes nos quatro cantos, na mesma ordem das bandeirinhas. */
export const POSTES: readonly (readonly [number, number])[] = [[METADE, METADE], [-METADE, METADE], [-METADE, -METADE], [METADE, -METADE]];
export const ALTURA_DOS_POSTES = 2.2;

/** Ponto do varal entre o poste `lado` e o seguinte; `u` de 0 a 1. Muda e devolve `saida`. */
export function pontoDoVaral(lado: number, u: number, flecha: number, saida: Ponto3): Ponto3 {
  const [x1, z1] = POSTES[lado % 4];
  const [x2, z2] = POSTES[(lado + 1) % 4];
  saida.x = x1 + (x2 - x1) * u;
  saida.z = z1 + (z2 - z1) * u;
  saida.y = ALTURA_DOS_POSTES - Math.sin(Math.PI * u) * flecha;
  return saida;
}

/** Luzes pontuais coloridas passeando devagar sobre a mesa (Lissajous, sempre dentro do tabuleiro). */
export function posicaoDaLuz(i: number, t: number, saida: Ponto3): Ponto3 {
  saida.x = 3.6 * Math.sin(t * (0.21 + i * 0.05) + i * 2.1);
  saida.z = 3.6 * Math.cos(t * (0.17 + i * 0.04) + i * 1.3);
  saida.y = 2 + 0.35 * Math.sin(t * 0.5 + i);
  return saida;
}

export function intensidadeDaLuz(base: number, t: number, lento: boolean): number {
  return base * (1 + (lento ? 0.04 : 0.18) * pulsoDaBatida(t));
}

/** Inclinação (em radianos) de um feixe de refletor que varre o céu: eixos x e z. */
export function inclinacaoDoFeixe(i: number, t: number, saida: { x: number; z: number }): { x: number; z: number } {
  saida.x = 0.45 * Math.sin(t * (0.5 + i * 0.13) + i * 1.7);
  saida.z = 0.45 * Math.cos(t * (0.42 + i * 0.1) + i * 0.9);
  return saida;
}

/** Balão `i`: âncora no chão, perto de um poste. */
export function ancoraDoBalao(i: number, saida: Ponto3): Ponto3 {
  const [px, pz] = POSTES[i % 4];
  const grupo = Math.floor(i / 4);
  const ang = (i % 4) * 1.6 + grupo * 2.1;
  const raio = 0.35 * (1 + grupo * 0.4);
  saida.x = px + Math.cos(ang) * raio;
  saida.z = pz + Math.sin(ang) * raio;
  saida.y = 0;
  return saida;
}

export function alturaDoBalao(i: number, t: number): number {
  return 1.5 + (i % 3) * 0.4 + Math.sin(t * 0.9 + i * 1.7) * 0.08;
}

/** Quando soltar o próximo fogo: intervalos aleatórios, mais longos no modo reduzido. */
export class AgendaDeFogos {
  private espera = 0.5;

  constructor(
    private readonly rng: Rng,
    private readonly lento: boolean,
  ) {}

  /** Verdadeiro quando é hora de soltar um fogo. */
  avancar(dt: number): boolean {
    this.espera -= dt;
    if (this.espera > 0) return false;
    this.espera = this.lento ? 2 + this.rng() * 2.5 : 0.7 + this.rng() * 1.6;
    return true;
  }
}

export type TipoDeExplosao = 'esfera' | 'anel' | 'palmeira';

export interface PlanoDeFogo extends Ponto3 {
  tipo: TipoDeExplosao;
  cor: number;
  corB: number;
}

export const DURACAO_DA_SUBIDA = 0.85;
export const DURACAO_DA_EXPLOSAO = 2;
const TIPOS: readonly TipoDeExplosao[] = ['esfera', 'esfera', 'anel', 'palmeira'];

/** Onde e como o fogo explode. Muda e devolve `saida`. */
export function sortearFogo(rng: Rng, saida: PlanoDeFogo): PlanoDeFogo {
  saida.x = (rng() - 0.5) * 14;
  saida.z = -2 - rng() * 7;
  saida.y = 4.5 + rng() * 3;
  saida.tipo = TIPOS[Math.floor(rng() * TIPOS.length)];
  const a = Math.floor(rng() * CORES_NEON.length);
  saida.cor = CORES_NEON[a];
  saida.corB = CORES_NEON[(a + 1 + Math.floor(rng() * 3)) % CORES_NEON.length];
  return saida;
}

/** Subida com desaceleração: 0 a 1 vira 0 a 1 da altura final. */
export function progressoDaSubida(p: number): number {
  const q = Math.min(1, Math.max(0, p));
  return 1 - (1 - q) * (1 - q);
}

/** Brilho da explosão: pico no estouro, cai até zero. */
export function brilhoDoFogo(p: number): number {
  if (p >= 1) return 0;
  return Math.pow(1 - Math.max(0, p), 1.5);
}

export function gravidadeDoFogo(tipo: TipoDeExplosao): number {
  return tipo === 'palmeira' ? 3.4 : 1.4;
}

/** Preenche `vel` (3 floats por partícula, a partir da partícula `ini`) com as velocidades da explosão. */
export function sortearVelocidades(tipo: TipoDeExplosao, vel: Float32Array, ini: number, n: number, rng: Rng): void {
  const inclinacao = rng() * 1.2;
  const c = Math.cos(inclinacao);
  const s = Math.sin(inclinacao);
  for (let i = 0; i < n; i++) {
    const k = (ini + i) * 3;
    if (tipo === 'anel') {
      const a = (i / n) * Math.PI * 2;
      const z = Math.sin(a) * 3.2;
      vel[k] = Math.cos(a) * 3.2;
      vel[k + 1] = z * s;
      vel[k + 2] = z * c;
      continue;
    }
    const u = rng() * 2 - 1;
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(1 - u * u);
    const v = tipo === 'palmeira' ? 2.2 + rng() * 1.4 : 2.6 + rng() * 0.8;
    vel[k] = r * Math.cos(a) * v;
    vel[k + 1] = (tipo === 'palmeira' ? Math.abs(u) * 0.6 + 0.4 : u) * v;
    vel[k + 2] = r * Math.sin(a) * v;
  }
}

/** Um passo da física: arrasto e gravidade. */
export function avancarExplosao(pos: Float32Array, vel: Float32Array, ini: number, n: number, dt: number, gravidade: number): void {
  const arrasto = Math.exp(-1.7 * dt);
  for (let i = ini; i < ini + n; i++) {
    const k = i * 3;
    vel[k] *= arrasto;
    vel[k + 1] = vel[k + 1] * arrasto - gravidade * dt;
    vel[k + 2] *= arrasto;
    pos[k] += vel[k] * dt;
    pos[k + 1] += vel[k + 1] * dt;
    pos[k + 2] += vel[k + 2] * dt;
  }
}

export interface ConfigDeFlutuantes {
  /** Metade do lado da área, em x e z. */
  alcance: number;
  yMin: number;
  yMax: number;
  /** Negativa cai (confete), positiva sobe (lanternas, faíscas). */
  velocidade: number;
  /** Quanto balança de lado, em unidades por segundo. */
  deriva: number;
}

/** Coloca a partícula `i` num ponto aleatório da área; `espalhar` distribui também na altura (início). */
export function sortearFlutuante(pos: Float32Array, fase: Float32Array, i: number, cfg: ConfigDeFlutuantes, rng: Rng, espalhar: boolean): void {
  const k = i * 3;
  pos[k] = (rng() * 2 - 1) * cfg.alcance;
  pos[k + 2] = (rng() * 2 - 1) * cfg.alcance;
  const ponta = cfg.velocidade < 0 ? cfg.yMax : cfg.yMin;
  pos[k + 1] = espalhar ? cfg.yMin + rng() * (cfg.yMax - cfg.yMin) : ponta;
  fase[i] = rng() * Math.PI * 2;
}

/** Faz cair (ou subir) e balançar; ao sair da faixa de altura, reaparece na outra ponta. */
export function avancarFlutuantes(pos: Float32Array, fase: Float32Array, n: number, dt: number, t: number, cfg: ConfigDeFlutuantes, rng: Rng): void {
  for (let i = 0; i < n; i++) {
    const k = i * 3;
    pos[k] += Math.cos(t * 1.7 + fase[i]) * cfg.deriva * dt;
    pos[k + 2] += Math.sin(t * 1.3 + fase[i] * 1.3) * cfg.deriva * dt;
    pos[k + 1] += cfg.velocidade * (0.7 + 0.3 * Math.sin(fase[i] * 3)) * dt;
    if (pos[k + 1] < cfg.yMin || pos[k + 1] > cfg.yMax) sortearFlutuante(pos, fase, i, cfg, rng, false);
  }
}
