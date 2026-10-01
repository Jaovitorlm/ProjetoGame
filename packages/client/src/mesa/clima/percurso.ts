// Percurso retangular em volta da mesa (ônibus do SIT, boi do Camaru): posição e direção para t de 0 a 1.
import { LADO } from '../geometria';

export interface PontoDoPercurso {
  x: number;
  z: number;
  /** Giro em Y para o objeto olhar no sentido do percurso. */
  giro: number;
}

/** `afastamento` é a distância da borda do tabuleiro até a linha do percurso. Muda e devolve `saida` (sem alocar). */
export function pontoNoPercurso(t: number, afastamento: number, saida: PontoDoPercurso = { x: 0, z: 0, giro: 0 }): PontoDoPercurso {
  const r = LADO / 2 + afastamento;
  const volta = ((t % 1) + 1) % 1;
  const d = volta * 8 * r;
  if (d < 2 * r) {
    saida.x = r - d;
    saida.z = r;
    saida.giro = Math.PI;
  } else if (d < 4 * r) {
    saida.x = -r;
    saida.z = r - (d - 2 * r);
    saida.giro = Math.PI / 2;
  } else if (d < 6 * r) {
    saida.x = -r + (d - 4 * r);
    saida.z = -r;
    saida.giro = 0;
  } else {
    saida.x = r;
    saida.z = -r + (d - 6 * r);
    saida.giro = -Math.PI / 2;
  }
  return saida;
}
