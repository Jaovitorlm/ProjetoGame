// Apresentação de um lote de eventos: a interface mostra cada acontecimento (histórico, aviso, som) na hora certa,
// e só no fim entra o estado novo (dinheiro, botões). Quem dita o ritmo é a animação da mesa ou, sem ela, uma estimativa.
import type { Apresentacao } from '../mesa/fila';

export class ApresentacaoDeLote implements Apresentacao {
  private proximo = 0;
  private terminou = false;

  constructor(
    private readonly total: number,
    private readonly mostrar: (indice: number) => void,
    private readonly aoTerminar: () => void,
  ) {}

  /** A animação chegou ao evento `indice`: mostra ele e qualquer um anterior que ainda não apareceu, na ordem. */
  marco(indice: number): void {
    while (!this.terminou && this.proximo <= indice && this.proximo < this.total) this.mostrar(this.proximo++);
  }

  /** O lote acabou (ou foi pulado): mostra o que faltar e entra o estado novo. Só vale uma vez. */
  fim(): void {
    if (this.terminou) return;
    this.marco(this.total - 1);
    this.terminou = true;
    this.aoTerminar();
  }
}

/**
 * Quando cada evento de um lote deve aparecer se não houver animação para seguir (modo controle, em que a mesa
 * está em outro aparelho). `duracao(evento)` é a estimativa da animação de cada um; o total é limitado para
 * o jogador nunca esperar muito pelos botões.
 */
export function agendaDoLote<T>(
  eventos: T[],
  duracao: (evento: T) => number,
  tetoMs: number,
  /** Eventos cujo aviso é o resultado da animação (a roleta): aparecem depois dela, não antes. */
  aposAnimar: (evento: T) => boolean = () => false,
): { atrasos: number[]; total: number } {
  const atrasos: number[] = [];
  let acumulado = 0;
  for (const ev of eventos) {
    atrasos.push(Math.min(aposAnimar(ev) ? acumulado + duracao(ev) : acumulado, tetoMs));
    acumulado += duracao(ev);
  }
  return { atrasos, total: Math.min(acumulado, tetoMs) };
}
