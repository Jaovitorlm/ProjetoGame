import { describe, expect, it } from 'vitest';
import { aplicarAcao, jogadaDoBot } from '../src/index';
import { rngComSemente } from '../src/sim/rng';
import { ctxCom, jog, ok, partida } from './ajuda';

const SO_BETO = (id: string) => id === 'beto';

describe('bot em partida com pessoas', () => {
  it('não joga na vez de uma pessoa', () => {
    const s = partida({}, 2);
    expect(s.jogadores[s.vez].id).toBe('ana');
    expect(jogadaDoBot(s, rngComSemente(1), SO_BETO)).toBeNull();
  });

  it('rola os dados quando é a vez dele', () => {
    const s = partida({}, 2, (e) => { e.vez = 1; });
    expect(jogadaDoBot(s, rngComSemente(1), SO_BETO)).toEqual({ tipo: 'rolar', jogador: 'beto' });
  });

  it('responde a uma proposta de troca feita por uma pessoa, mesmo fora da vez dele', () => {
    let s = partida({}, 2);
    s.posses[1].dono = 'beto';
    s = ok(s, {
      tipo: 'propor_troca', jogador: 'ana', para: 'beto',
      oferece: { dinheiro: 500, posses: [], habeasCorpus: 0 }, pede: { dinheiro: 0, posses: [1], habeasCorpus: 0 },
    }).s;
    const jogada = jogadaDoBot(s, rngComSemente(1), SO_BETO);
    expect(jogada?.tipo === 'aceitar_troca' || jogada?.tipo === 'recusar_troca').toBe(true);
    expect(jogada).toMatchObject({ jogador: 'beto', id: s.propostas[0].id });
  });

  it('concorda em encerrar a partida quando uma pessoa pede (3 jogadores)', () => {
    let s = partida({}, 3);
    s = ok(s, { tipo: 'encerrar_partida', jogador: 'ana' }).s;
    const ehBot = (id: string) => id !== 'ana';
    for (let i = 0; i < 2; i++) {
      const jogada = jogadaDoBot(s, rngComSemente(1), ehBot)!;
      expect(jogada.tipo).toBe('encerrar_partida');
      s = ok(s, jogada).s;
    }
    expect(s.fase).toBe('fim');
    expect(jogadaDoBot(s, rngComSemente(1), ehBot)).toBeNull();
  });

  it('uma pessoa jogando contra bots chega ao fim da partida sem travar', () => {
    const rng = rngComSemente(5);
    const ctx = ctxCom();
    let s = partida({ minutosLimite: 0, fimNaPrimeiraFalencia: true }, 3);
    const ehBot = (id: string) => id !== 'ana';
    for (let passos = 0; s.fase !== 'fim' && passos < 20_000; passos++) {
      // A pessoa joga com a mesma política, só para exercitar as fases em que o bot espera por ela.
      const jogada = jogadaDoBot(s, rng, ehBot) ?? jogadaDoBot(s, rng, (id) => id === 'ana');
      expect(jogada, `ninguém a agir na fase ${s.fase}`).not.toBeNull();
      const r = aplicarAcao(s, jogada!, ctx);
      s = r.ok ? r.estado : ok(s, { tipo: 'tempo_esgotado' }, ctx).s;
      if (s.fase === 'pos_rolagem' || s.fase === 'rolar') {
        const fim = aplicarAcao(s, { tipo: 'verificar_fim' }, ctx);
        if (fim.ok) s = fim.estado;
      }
    }
    expect(s.fase).toBe('fim');
    expect(jog(s, 'ana')).toBeDefined();
  });
});
