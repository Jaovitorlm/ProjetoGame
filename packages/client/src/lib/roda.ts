// A mão de cartas como uma roda (coverflow): o foco anda por índices fracionários e cada carta se posiciona pela
// distância `d` até ele. As do centro sobem, crescem e se afastam; as das pontas encolhem e se juntam. Sem DOM.

/** Pixels de arrasto que valem uma carta no centro da roda. */
export const PASSO_NO_CENTRO = 62;
/** Alcance horizontal da roda: as cartas das pontas se juntam perto de +/- este valor. */
const RAIO = 168;
const CURVA = PASSO_NO_CENTRO / RAIO;

export interface PosicaoNaRoda {
  /** Deslocamento horizontal em px a partir do centro. */
  x: number;
  /** Deslocamento vertical em px (negativo sobe). */
  y: number;
  escala: number;
  /** Inclinação do leque em graus. */
  giro: number;
  /** 1 = cor normal; menor = carta mais apagada (as das pontas). */
  brilho: number;
  /** Ordem de empilhamento: a do foco fica por cima. */
  z: number;
}

/** Onde fica a carta que está a `d` posições do foco (negativo = à esquerda). */
export function posicaoNaRoda(d: number): PosicaoNaRoda {
  const ad = Math.abs(d);
  const lado = Math.sign(d);
  const longe = 1 - Math.exp(-ad / 1.8);
  return {
    x: lado * RAIO * (1 - Math.exp(-ad * CURVA)),
    y: -15 * Math.exp(-(d * d) / 1.1) + 7 * longe,
    escala: 1.1 - 0.36 * longe,
    giro: Math.max(-26, Math.min(26, d * 8)),
    brilho: 1 - 0.34 * longe,
    z: 60 - Math.round(ad * 8),
  };
}

/** Índice da carta em foco (a mais próxima do centro da roda). */
export function indiceEmFoco(centro: number, total: number): number {
  return Math.min(Math.max(Math.round(centro), 0), Math.max(total - 1, 0));
}

const ELASTICO = 0.35;

/** Além das pontas a roda ainda cede um pouco, mas com resistência (como puxar um elástico). */
export function limitarComElastico(centro: number, total: number): number {
  const ultimo = Math.max(total - 1, 0);
  if (centro < 0) return centro * ELASTICO;
  if (centro > ultimo) return ultimo + (centro - ultimo) * ELASTICO;
  return centro;
}

/** Quanto da velocidade do soltar ainda empurra a roda (segundos de inércia). */
const SEGUNDOS_DE_INERCIA = 0.22;

/** Para onde a roda assenta ao soltar: a carta mais próxima do ponto onde a inércia levaria, dentro das pontas. */
export function alvoAoSoltar(centro: number, velocidade: number, total: number): number {
  const previsto = centro + velocidade * SEGUNDOS_DE_INERCIA;
  return Math.min(Math.max(Math.round(previsto), 0), Math.max(total - 1, 0));
}

/** Passo da mola que leva `atual` até `alvo` (amortecimento crítico): devolve o novo valor. */
export function passoDaMola(atual: number, alvo: number, dt: number): number {
  const novo = atual + (alvo - atual) * (1 - Math.exp(-dt * 13));
  return Math.abs(alvo - novo) < 0.0015 ? alvo : novo;
}
