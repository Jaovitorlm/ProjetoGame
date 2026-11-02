import { describe, expect, it } from 'vitest';
import type { FichaDaPartida } from '@bi/shared';
import { formatarMinutos, resumirUso, situacaoDaFicha } from '../src/lib/uso';

function ficha(extra: Partial<FichaDaPartida>): FichaDaPartida {
  return {
    codigo: 'ABCD', criadaEm: 1000, iniciadaEm: 2000, terminadaEm: null, ultimaAtividade: 5000,
    jogadores: [], minutosJogados: 0, acoes: 0, motivoFim: null, vencedor: null, sumiu: null,
    ...extra,
  };
}
const gente = (...nomes: string[]) => nomes.map((nome) => ({ nome, peao: 'joao', bot: false }));
const bot = { nome: 'Bot Rick', peao: 'viola', bot: true };

describe('resumo de uso', () => {
  const partidas = [
    ficha({ jogadores: gente('João', 'Fernanda'), minutosJogados: 40, terminadaEm: 9000, vencedor: 'Fernanda' }),
    ficha({ jogadores: [...gente('joão '), bot], minutosJogados: 15, ultimaAtividade: 8000 }),
    ficha({ jogadores: gente('Zé'), iniciadaEm: null }),
    ficha({ jogadores: gente('Thais', 'Murillo'), minutosJogados: 99, ultimaAtividade: 10 }),
  ];
  const r = resumirUso({ partidas, entradas: [{ em: 100, aparelho: 'iPhone' }, { em: 6000, aparelho: 'Android' }] }, 1000);

  it('separa partidas com gente, contra bots e salas que ficaram no lobby, no período', () => {
    expect(r).toMatchObject({ partidas: 2, comGente: 1, contraBots: 1, terminadas: 1, soLobby: 1, minutos: 55, aparelhos: 1 });
  });

  it('junta a mesma pessoa escrita de jeitos diferentes', () => {
    const joao = r.pessoas.find((p) => p.nome.startsWith('jo') || p.nome.startsWith('Jo'))!;
    expect(joao).toMatchObject({ partidas: 2, comGente: 1, minutos: 55, vitorias: 0 });
    expect(r.pessoas.find((p) => p.nome === 'Fernanda')).toMatchObject({ vitorias: 1 });
  });
});

describe('textos', () => {
  it('minutos em horas', () => {
    expect(formatarMinutos(45)).toBe('45 min');
    expect(formatarMinutos(120)).toBe('2 h');
    expect(formatarMinutos(80)).toBe('1 h 20 min');
  });

  it('situação da partida', () => {
    expect(situacaoDaFicha(ficha({ iniciadaEm: null, sumiu: 'limpeza' }))).toBe('Ficou no lobby (apagada por estar parada).');
    expect(situacaoDaFicha(ficha({ sumiu: 'fechada_pelo_admin' }))).toBe('Largada no meio (fechada pelo admin).');
    expect(situacaoDaFicha(ficha({ terminadaEm: 1, vencedor: 'Ana', motivoFim: 'Falência.' }))).toBe('Terminou. Ana venceu. Falência.');
  });
});
