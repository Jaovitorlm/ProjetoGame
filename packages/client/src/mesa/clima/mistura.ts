// Interpolação do ambiente (céu, luz, cor da mesa) sem WebGL: roda a cada quadro, por isso altera os valores no lugar.
import type { AmbienteDaEstacao } from '../estacoes';

/** Fração do caminho até o alvo a percorrer neste quadro (cresce com `dt`, nunca passa de 1). */
export function fatorDeSuavizacao(dt: number, taxa: number): number {
  return 1 - Math.exp(-Math.max(dt, 0) * taxa);
}

/** Mistura duas cores 0xRRGGBB canal a canal. */
export function misturarHex(a: number, b: number, t: number): number {
  const canal = (origem: number, destino: number, deslocamento: number) => {
    const de = (origem >> deslocamento) & 255;
    const ate = (destino >> deslocamento) & 255;
    const passo = Math.round((ate - de) * t);
    // Passos pequenos arredondariam para zero e a cor nunca chegaria ao alvo.
    return de + (passo === 0 && t > 0 ? Math.sign(ate - de) : passo);
  };
  return (canal(a, b, 16) << 16) | (canal(a, b, 8) << 8) | canal(a, b, 0);
}

/** Aproxima `atual` de `alvo` por uma fração `k` (0 a 1), alterando `atual`. */
export function aproximarAmbiente(atual: AmbienteDaEstacao, alvo: AmbienteDaEstacao, k: number): void {
  atual.ceu = misturarHex(atual.ceu, alvo.ceu, k);
  atual.mesa = misturarHex(atual.mesa, alvo.mesa, k);
  atual.luzAmbiente = misturarHex(atual.luzAmbiente, alvo.luzAmbiente, k);
  atual.sol = misturarHex(atual.sol, alvo.sol, k);
  atual.intensidadeAmbiente += (alvo.intensidadeAmbiente - atual.intensidadeAmbiente) * k;
  atual.intensidadeSol += (alvo.intensidadeSol - atual.intensidadeSol) * k;
  atual.rachaduras += (alvo.rachaduras - atual.rachaduras) * k;
  atual.gramado += (alvo.gramado - atual.gramado) * k;
}
