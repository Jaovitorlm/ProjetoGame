// Quanto efeito cada aparelho aguenta: contagem de partículas e de objetos decorativos. Sem WebGL.

export interface EntradaDoOrcamento {
  /** Menor lado do canvas, em pixels CSS. */
  menorLado: number;
  /** devicePixelRatio já limitado a 2 pelo renderizador. */
  pixelRatio: number;
  /** O jogador pediu menos efeitos (ou o sistema pede menos movimento). */
  reduzido: boolean;
}

export interface Orcamento {
  gotas: number;
  poeira: number;
  /** Partículas de cada explosão de fogos. */
  fogos: number;
  matinhos: number;
  bandeirinhas: number;
  estudantes: number;
  /** Relâmpago com flash e tremor de tela (desligado no modo reduzido). */
  flashEClarao: boolean;
}

const BASE = { gotas: 700, poeira: 260, fogos: 60, matinhos: 16, bandeirinhas: 16, estudantes: 8 };

/** Celular pequeno corta quase pela metade; tela com muitos pixels corta mais um pouco; reduzido deixa o mínimo. */
export function orcamentoDeParticulas(e: EntradaDoOrcamento): Orcamento {
  let fator = 1;
  if (e.menorLado < 700) fator *= 0.55;
  if (e.pixelRatio > 1.5) fator *= 0.8;
  if (e.reduzido) fator *= 0.3;
  const contar = (n: number, minimo: number) => Math.max(minimo, Math.round(n * fator));
  return {
    gotas: contar(BASE.gotas, 40),
    poeira: contar(BASE.poeira, 20),
    fogos: contar(BASE.fogos, 12),
    matinhos: contar(BASE.matinhos, 4),
    bandeirinhas: contar(BASE.bandeirinhas, 6),
    estudantes: contar(BASE.estudantes, 3),
    flashEClarao: !e.reduzido,
  };
}
