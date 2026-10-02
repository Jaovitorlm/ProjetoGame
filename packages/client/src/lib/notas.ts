// Decomposição do saldo em notas do Banco do Triângulo, para desenhar a carteira.

export const VALORES_DE_NOTA = [500, 100, 50, 20, 10, 5, 1] as const;
export type ValorDeNota = (typeof VALORES_DE_NOTA)[number];

export interface PilhaDeNotas {
  valor: ValorDeNota;
  /** Quantas notas existem de verdade neste valor. */
  quantidade: number;
  /** Quantas desenhar (limitado, para a pilha não ficar enorme). */
  desenhadas: number;
}

/** Decomposição gulosa: sempre a maior nota que cabe. Valor negativo ou fracionário é tratado como o inteiro positivo abaixo. */
export function decomporEmNotas(saldo: number, limitePorValor = 4): PilhaDeNotas[] {
  let resto = Math.max(0, Math.floor(saldo));
  const pilhas: PilhaDeNotas[] = [];
  for (const valor of VALORES_DE_NOTA) {
    const quantidade = Math.floor(resto / valor);
    if (quantidade === 0) continue;
    resto -= quantidade * valor;
    pilhas.push({ valor, quantidade, desenhadas: Math.min(quantidade, limitePorValor) });
  }
  return pilhas;
}
