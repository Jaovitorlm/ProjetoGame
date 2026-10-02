// Poses da câmera: a mesma cena, só a câmera muda entre o celular em pé (POV) e a tela principal.
import { LADO, TOPO } from './geometria';

export type LayoutMesa = 'pov' | 'tela';

export interface EntradaCamera {
  layout: LayoutMesa;
  /** largura / altura do canvas. */
  aspecto: number;
  /** Giro da mesa em radianos (arrastar gira). */
  giro: number;
  /** 0 = visão da mesa, 1 = bem perto do foco. */
  zoom: number;
  /** Ponto da mesa para onde o zoom aproxima (a câmera olha para `foco * zoom`). */
  foco: { x: number; z: number };
  /**
   * No POV, o ponto da mesa que a câmera olha de fato (sem o recuo da mão de cartas). Quando existe, vale no lugar
   * de `foco * zoom`: é o que deixa o jogador aproximar e arrastar para qualquer lugar do tabuleiro.
   */
  centro?: { x: number; z: number };
  /** Inclinação extra da câmera, em radianos (arrastar na vertical). Só vale no POV; é limitada. */
  inclinacao?: number;
}

export const INCLINACAO_MINIMA = -0.3;
export const INCLINACAO_MAXIMA = 0.4;

export function limitarInclinacao(valor: number): number {
  return Math.min(INCLINACAO_MAXIMA, Math.max(INCLINACAO_MINIMA, valor));
}

/** Até onde o jogador pode aproximar com a pinça (o diretor da câmera usa no máximo 1). */
export const ZOOM_MAXIMO = 1.25;
const FATOR_PERTO = 0.36;

/** Distância da câmera do POV em relação à da visão da mesa (1 = visão da mesa, menor = mais perto). */
export function fatorDeDistancia(zoom: number): number {
  return 1 + (FATOR_PERTO - 1) * Math.min(ZOOM_MAXIMO, Math.max(0, zoom));
}

/** Quanto a câmera olha adiante do centro para a mesa subir na tela, deixando a mão de cartas embaixo. Some com o zoom. */
export function recuoDaMesa(zoom: number, giro: number): { x: number; z: number } {
  const recuo = Math.max(0, 1 - zoom) * (LADO / 2) * 0.18;
  return { x: recuo * Math.sin(giro), z: recuo * Math.cos(giro) };
}

export interface PoseCamera {
  posicao: [number, number, number];
  alvo: [number, number, number];
  fov: number;
}

const FOV = 38;
const ELEVACAO_POV = 0.86;
const ELEVACAO_TELA = 1.48;
const ELEVACAO_PERTO = 0.95;

/** Metade da largura do enquadramento do POV, como tangente do campo de visão horizontal. */
const TANGENTE_DA_LARGURA = Math.tan((FOV * Math.PI) / 360) * 0.594;
const LARGURA_DO_ENQUADRE = 1.04;

/** Campo de visão vertical que mantém a mesma largura visível para o aspecto dado (entre 26 e 52 graus). */
export function fovParaLargura(aspecto: number): number {
  const fov = (2 * Math.atan(TANGENTE_DA_LARGURA / Math.max(aspecto, 0.2)) * 180) / Math.PI;
  return Math.min(52, Math.max(26, fov));
}

/** Distância em que a meia largura `meio` cabe no campo de visão; telas largas não aproximam além do que cabe na altura. */
function distanciaParaCaber(meio: number, aspecto: number, fovVertical: number): number {
  const tanV = Math.tan((fovVertical * Math.PI) / 360);
  return meio / (tanV * Math.min(Math.max(aspecto, 0.2), 1.2));
}

export function poseDaCamera(e: EntradaCamera): PoseCamera {
  const meio = LADO / 2;
  if (e.layout === 'tela') {
    const zoom = Math.min(1, Math.max(0, e.zoom));
    // O zoom da tela principal é moderado: aproxima e inclina um pouco, mas o tabuleiro continua à vista.
    const dist = distanciaParaCaber(meio * 1.2, e.aspecto, FOV) * (1 - 0.5 * zoom);
    const el = ELEVACAO_TELA - 0.4 * zoom;
    const alvoX = e.foco.x * zoom;
    const alvoZ = e.foco.z * zoom;
    return {
      posicao: [alvoX + Math.sin(e.giro) * Math.cos(el) * dist, TOPO + Math.sin(el) * dist, alvoZ + Math.cos(e.giro) * Math.cos(el) * dist],
      alvo: [alvoX, TOPO, alvoZ],
      fov: FOV,
    };
  }
  // O enquadramento fixa a LARGURA visível: se a altura da tela muda (barra do navegador aparecendo e sumindo), o
  // campo de visão vertical se ajusta e o tabuleiro não muda de tamanho. O ajuste também não depende do giro,
  // para a mesa não "respirar" quando o dedo gira a mesa.
  const fovVertical = fovParaLargura(e.aspecto);
  const distMesa = (meio * LARGURA_DO_ENQUADRE) / TANGENTE_DA_LARGURA;
  const zoom = Math.min(ZOOM_MAXIMO, Math.max(0, e.zoom));
  const dist = distMesa * fatorDeDistancia(zoom);
  const el = Math.min(1.4, Math.max(0.3, ELEVACAO_POV + (ELEVACAO_PERTO - ELEVACAO_POV) * Math.min(1, zoom) + limitarInclinacao(e.inclinacao ?? 0)));
  // A mão de cartas cobre a parte de baixo: o alvo fica um pouco à frente do centro para a mesa subir na tela.
  const recuo = recuoDaMesa(zoom, e.giro);
  const alvoX = (e.centro ? e.centro.x : e.foco.x * zoom) + recuo.x;
  const alvoZ = (e.centro ? e.centro.z : e.foco.z * zoom) + recuo.z;
  const alvoXGiro = alvoX;
  return {
    posicao: [
      alvoXGiro + Math.sin(e.giro) * Math.cos(el) * dist,
      TOPO + Math.sin(el) * dist,
      alvoZ + Math.cos(e.giro) * Math.cos(el) * dist,
    ],
    alvo: [alvoXGiro, TOPO, alvoZ],
    fov: fovVertical,
  };
}
