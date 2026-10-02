import { describe, expect, it } from 'vitest';
import { ApresentacaoDeLote, agendaDoLote } from '../src/lib/apresentacao';

function montar(total: number) {
  const registro: string[] = [];
  const ap = new ApresentacaoDeLote(total, (i) => registro.push(`ev${i}`), () => registro.push('fim'));
  return { ap, registro };
}

describe('apresentação de um lote', () => {
  it('mostra cada evento quando a animação chega nele, uma vez só, e o estado só no fim', () => {
    const { ap, registro } = montar(3);
    ap.marco(0);
    expect(registro).toEqual(['ev0']);
    ap.marco(1);
    ap.marco(1);
    expect(registro).toEqual(['ev0', 'ev1']);
    ap.fim();
    expect(registro).toEqual(['ev0', 'ev1', 'ev2', 'fim']);
  });

  it('um marco que pula eventos mostra os de antes, em ordem', () => {
    const { ap, registro } = montar(4);
    ap.marco(2);
    expect(registro).toEqual(['ev0', 'ev1', 'ev2']);
  });

  it('pulado, o fim mostra tudo na ordem; depois do fim nada mais acontece', () => {
    const { ap, registro } = montar(3);
    ap.fim();
    ap.fim();
    ap.marco(2);
    expect(registro).toEqual(['ev0', 'ev1', 'ev2', 'fim']);
  });

  it('lote sem eventos só termina', () => {
    const { ap, registro } = montar(0);
    ap.fim();
    expect(registro).toEqual(['fim']);
  });
});

describe('agenda sem animação para seguir', () => {
  it('cada evento espera a duração dos anteriores, com teto', () => {
    const { atrasos, total } = agendaDoLote([1300, 1750, 0, 600], (d) => d, 6000);
    expect(atrasos).toEqual([0, 1300, 3050, 3050]);
    expect(total).toBe(3650);
    expect(agendaDoLote([4000, 4000, 4000], (d) => d, 6000)).toEqual({ atrasos: [0, 4000, 6000], total: 6000 });
  });

  it('o resultado da roleta aparece depois que ela termina de girar', () => {
    const { atrasos } = agendaDoLote(['dados', 'roleta', 'fim'], (e) => ({ dados: 1300, roleta: 4000, fim: 0 })[e] ?? 0, 9000, (e) => e === 'roleta');
    expect(atrasos).toEqual([0, 5300, 5300]);
  });
});
