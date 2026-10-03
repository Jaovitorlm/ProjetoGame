// Espalha objetos de cenário (árvores, matinhos) numa coroa em volta da mesa, sem ficarem em cima uns dos outros.
import { criarSorteio } from '../../lib/sorteio';

export interface Posicao {
  x: number;
  z: number;
  /** Variação de tamanho, de 0 a 1. */
  tamanho: number;
  /** Giro em torno do eixo vertical, em radianos. */
  giro: number;
}

/**
 * `quantos` pontos entre `raioMin` e `raioMax` do centro, a pelo menos `distanciaMinima` um do outro (se a coroa
 * ficar cheia, aceita menos pontos em vez de empilhar). Sempre os mesmos para a mesma semente.
 */
export function espalhar(
  quantos: number,
  raioMin: number,
  raioMax: number,
  distanciaMinima: number,
  semente: number,
  /** Metade do lado de um quadrado central onde nada nasce (o tabuleiro, cujos cantos passam do raio mínimo). */
  ladoVazio = 0,
): Posicao[] {
  const sorteio = criarSorteio(semente);
  const pontos: Posicao[] = [];
  for (let tentativa = 0; tentativa < quantos * 40 && pontos.length < quantos; tentativa++) {
    const angulo = sorteio() * Math.PI * 2;
    // A raiz do sorteio distribui por área, sem juntar tudo perto do centro.
    const raio = Math.sqrt(raioMin * raioMin + sorteio() * (raioMax * raioMax - raioMin * raioMin));
    const x = Math.cos(angulo) * raio;
    const z = Math.sin(angulo) * raio;
    if (Math.max(Math.abs(x), Math.abs(z)) < ladoVazio) continue;
    if (pontos.some((p) => Math.hypot(p.x - x, p.z - z) < distanciaMinima)) continue;
    pontos.push({ x, z, tamanho: sorteio(), giro: sorteio() * Math.PI * 2 });
  }
  return pontos;
}
