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
  /** Ponto da mesa para onde o zoom aproxima. */
  foco: { x: number; z: number };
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

/** Distância em que a meia largura `meio` cabe no campo de visão; telas largas não aproximam além do que cabe na altura. */
function distanciaParaCaber(meio: number, aspecto: number, fovVertical: number): number {
  const tanV = Math.tan((fovVertical * Math.PI) / 360);
  return meio / (tanV * Math.min(Math.max(aspecto, 0.2), 1.2));
}

export function poseDaCamera(e: EntradaCamera): PoseCamera {
  const zoom = Math.min(1, Math.max(0, e.zoom));
  const meio = LADO / 2;
  if (e.layout === 'tela') {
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
  // Ao girar, a diagonal do tabuleiro ocupa mais largura: o ajuste acompanha o giro.
  const largura = meio * (Math.abs(Math.cos(e.giro)) + Math.abs(Math.sin(e.giro)) * 0.8);
  const distMesa = distanciaParaCaber(largura * 1.04, e.aspecto, FOV);
  const distPerto = distMesa * 0.36;
  const dist = distMesa + (distPerto - distMesa) * zoom;
  const el = ELEVACAO_POV + (ELEVACAO_PERTO - ELEVACAO_POV) * zoom;
  // A mão de cartas cobre a parte de baixo: o alvo fica um pouco à frente do centro para a mesa subir na tela.
  const recuo = (1 - zoom) * meio * 0.18;
  const alvoX = e.foco.x * zoom;
  const alvoZ = e.foco.z * zoom + recuo * Math.cos(e.giro);
  const alvoXGiro = alvoX + recuo * Math.sin(e.giro);
  return {
    posicao: [
      alvoXGiro + Math.sin(e.giro) * Math.cos(el) * dist,
      TOPO + Math.sin(el) * dist,
      alvoZ + Math.cos(e.giro) * Math.cos(el) * dist,
    ],
    alvo: [alvoXGiro, TOPO, alvoZ],
    fov: FOV,
  };
}
