import { describe, expect, it } from 'vitest';
import {
  FOLGA_DA_JOGADA, LISTA_ESTACOES, SEGUNDOS_ATE_A_ESTACAO, TEMPOS_DA_MESA, cronogramaDoLote, duracaoDasMoedas, duracaoDoLote, type Evento,
} from '../src/index';
import { ctxCom, dados, eventosDo, ok, partida } from './ajuda';

const T = TEMPOS_DA_MESA;
const perto = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

describe('linha do tempo de um lote', () => {
  it('cada evento começa quando o anterior termina, com um pouso por casa', () => {
    const eventos: Evento[] = [
      { tipo: 'dados', jogador: 'ana', dados: [1, 2], dupla: false },
      { tipo: 'moveu', jogador: 'ana', de: 5, para: 8, passos: 3 },
      { tipo: 'pagou', de: 'ana', para: 'beto', valor: 100, motivo: 'aluguel' },
    ];
    const [d, m, p] = cronogramaDoLote(eventos);
    perto(d!.inicio, 0);
    perto(m!.inicio, T.dados);
    expect(m!.pousos).toHaveLength(3);
    perto(m!.pousos![2]!, T.dados + 3 * T.pulo);
    perto(p!.inicio, T.dados + 3 * T.pulo + T.pouso);
    perto(duracaoDoLote(eventos), p!.inicio + duracaoDasMoedas(100, true, true));
  });

  it('os honorários de quem passa pelo Marco Zero entram quando o peão pisa lá, sem segurar a fila', () => {
    const eventos: Evento[] = [
      { tipo: 'moveu', jogador: 'ana', de: 38, para: 3, passos: 5 },
      { tipo: 'passou_inicio', jogador: 'ana', valor: 200 },
      { tipo: 'mensagem', texto: 'Ana recebeu os honorários.' },
      { tipo: 'cadeia_entrou', jogador: 'ana' },
    ];
    const [m, h, msg, c] = cronogramaDoLote(eventos);
    perto(h!.inicio, 2 * T.pulo);
    perto(msg!.inicio, 2 * T.pulo);
    perto(c!.inicio, m!.duracao);
  });

  it('a roleta só ganha a onda quando a estação muda', () => {
    const mesma = cronogramaDoLote([{ tipo: 'roleta', jogador: 'ana', resultado: 'seco', anterior: 'seco' }])[0]!;
    const mudou = cronogramaDoLote([
      { tipo: 'roleta', jogador: 'ana', resultado: 'chuvas', anterior: 'seco' },
      { tipo: 'estacao', estacao: 'chuvas' },
    ])[0]!;
    perto(mesma.duracao, SEGUNDOS_ATE_A_ESTACAO);
    perto(mudou.duracao, SEGUNDOS_ATE_A_ESTACAO + T.onda);
  });
});

describe('música da estação nova', () => {
  it('entra no fim da roleta da jogada, com a contagem da estação', () => {
    const iSeco = LISTA_ESTACOES.indexOf('seco');
    const agora = 5_000_000;
    const { s, ev } = ok(partida(), { tipo: 'rolar', jogador: 'ana' }, ctxCom([...dados(3, 4), iSeco], agora));
    const roleta = eventosDo(ev, 'roleta')[0]!;
    const inicioDaRoleta = cronogramaDoLote(ev)[ev.indexOf(roleta)]!.inicio;
    expect(s.musicaDesde).toBe(Math.round(agora + (FOLGA_DA_JOGADA + inicioDaRoleta + SEGUNDOS_ATE_A_ESTACAO) * 1000));
    expect(s.vezesDaEstacao).toEqual({ seco: 1 });
  });

  it('não muda quando a roleta repete a estação', () => {
    const { s } = ok(partida({}, 2, (e) => { e.estacao = 'seco'; }), { tipo: 'rolar', jogador: 'ana' },
      ctxCom([...dados(3, 4), LISTA_ESTACOES.indexOf('seco')]));
    expect(s.musicaDesde).toBeUndefined();
  });
});
