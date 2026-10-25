// Calendário dos acontecimentos do clima que fazem barulho (relâmpago, fogos): os instantes saem da hora do servidor,
// não de um sorteio de cada aparelho, para o trovão e o estouro soarem juntos nos celulares da mesma sala.
import { criarSorteio } from '../../lib/sorteio';

/** O k-ésimo instante (em segundos do servidor): um por `periodo`, num ponto do intervalo que só depende de k. */
export function instanteDoCalendario(k: number, periodo: number, chave: number): number {
  return (k + criarSorteio(chave * 7919 + k)() * 0.8) * periodo;
}

export class Calendario {
  private proximo: number | null = null;

  /**
   * `periodo`: segundos entre um acontecimento e outro, em média. `chave` separa calendários (trovão, fogos).
   * `vale(k)`: quais instantes este aparelho usa (o modo reduzido pula alguns; os que ficam caem junto com os outros).
   */
  constructor(
    private readonly periodo: number,
    private readonly chave: number,
    private readonly vale: (k: number) => boolean = () => true,
  ) {}

  private depoisDe(agora: number): number {
    let k = Math.max(0, Math.floor(agora / this.periodo) - 1);
    while (instanteDoCalendario(k, this.periodo, this.chave) <= agora || !this.vale(k)) k++;
    return k;
  }

  /**
   * O instante do calendário (segundos do servidor) que acabou de chegar, uma vez por instante; null se nenhum chegou.
   * A primeira chamada só marca o próximo.
   */
  chegou(agora: number): number | null {
    if (this.proximo === null) {
      this.proximo = this.depoisDe(agora);
      return null;
    }
    const instante = instanteDoCalendario(this.proximo, this.periodo, this.chave);
    if (agora < instante) return null;
    this.proximo = this.depoisDe(agora);
    return instante;
  }
}

/** Fogos do Camaru: o modo reduzido solta só parte deles, sempre nos mesmos instantes dos outros aparelhos. */
export function calendarioDeFogos(lento: boolean): Calendario {
  return new Calendario(1.15, 2, lento ? (k) => criarSorteio(k * 31 + 5)() < 0.45 : undefined);
}

export function calendarioDeRelampagos(): Calendario {
  return new Calendario(7.5, 1);
}
