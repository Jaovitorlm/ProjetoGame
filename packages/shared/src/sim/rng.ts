// Sorteio com semente (mulberry32) para o simulador e os testes: mesma semente, mesma partida.
export function rngComSemente(semente: number): (max: number) => number {
  let a = semente >>> 0;
  return (max: number) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * max);
  };
}
