// Matemática dos movimentos animados: caminho do pulo, arco, achatar ao pousar, brotar elástico.
import { TABULEIRO } from '@bi/shared';

const NUM_CASAS = TABULEIRO.length;

/** Casas em que o peão pousa, uma por pulo. Movimento direto (Cadeia) é um pulo só. */
export function caminhoDoMovimento(de: number, para: number, passos: number, direto: boolean): number[] {
  if (direto || passos === 0 || de === para) return de === para ? [] : [para];
  const sentido = passos > 0 ? 1 : -1;
  const caminho: number[] = [];
  for (let i = 1; i <= Math.abs(passos); i++) {
    caminho.push((((de + sentido * i) % NUM_CASAS) + NUM_CASAS) % NUM_CASAS);
  }
  return caminho;
}

/** Altura do arco do pulo para t em [0, 1]: sobe e desce em parábola. */
export function arcoDoPulo(t: number, altura: number): number {
  const u = Math.min(1, Math.max(0, t));
  return 4 * u * (1 - u) * altura;
}

export interface Escala3 {
  x: number;
  y: number;
  z: number;
}

/** No ar o peão estica; ao pousar (u de 0 a 1 depois do toque) achata e volta ao normal. */
export function escalaDoPulo(t: number, pousou: number): Escala3 {
  const esticar = 1 + 0.16 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
  const achatar = 1 - 0.3 * Math.sin(Math.PI * Math.min(1, Math.max(0, pousou))) * (1 - pousou);
  const y = esticar * achatar;
  const lado = 1 / Math.sqrt(y);
  return { x: lado, y, z: lado };
}

/** Efeito elástico para casinhas brotando: passa de 1 e assenta. */
export function elasticoSaida(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c = (2 * Math.PI) / 3;
  return 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * c) + 1;
}

export function suavizar(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
}

export function misturar(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
