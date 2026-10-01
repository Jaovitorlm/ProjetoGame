import { describe, expect, it } from 'vitest';
import { CARTAS } from '../src/index';
import { cartaNoTopo, ctxCom, dados, erro, eventosDo, jog, ok, partida } from './ajuda';

/** Ana rola 1 e 1 a partir do Marco Zero e cai em Sorte ou Revés (casa 2) com `carta` no topo. */
function tirar(carta: string, n = 2, ajuste?: (s: ReturnType<typeof partida>) => void) {
  const s = partida({}, n, (e) => { cartaNoTopo(e, carta); ajuste?.(e); });
  return ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(1, 1)));
}

describe('cartas de Sorte ou Revés', () => {
  it('receber: dinheiro do banco e evento com a carta inteira', () => {
    const { s, ev } = tirar('data_center');
    expect(jog(s, 'ana').dinheiro).toBe(1700);
    expect(eventosDo(ev, 'carta')[0].carta).toEqual(CARTAS.find((c) => c.id === 'data_center'));
    expect(s.baralho).not.toContain('data_center');
    expect(s.fase).toBe('rolar'); // tirou dupla
  });

  it('pagar: paga ao banco', () => {
    expect(jog(tirar('pequi').s, 'ana').dinheiro).toBe(1420);
  });

  it('avançar até o Aeroporto sem dono: compra com desconto', () => {
    const { s } = tirar('aeroporto');
    expect(jog(s, 'ana').pos).toBe(15);
    expect(s.compraPendente).toEqual({ pos: 15, preco: 150 });
    const d = ok(s, { tipo: 'comprar', jogador: 'ana' }).s;
    expect(jog(d, 'ana').dinheiro).toBe(1350);
  });

  it('avançar até Cruzeiro dos Peixotos passa pelo Marco Zero e paga aluguel', () => {
    const s = partida({}, 2, (e) => {
      cartaNoTopo(e, 'distrito');
      e.posses[1].dono = 'beto';
      jog(e, 'ana').pos = 31;
    });
    const { s: d } = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(1, 1))); // casa 33
    expect(jog(d, 'ana').pos).toBe(1);
    expect(jog(d, 'ana').dinheiro).toBe(1500 + 200 - 2);
  });

  it('voltar 3 casas: sem honorários e resolve a casa', () => {
    const { s, ev } = tirar('estado_triangulo');
    expect(jog(s, 'ana').pos).toBe(39);
    expect(eventosDo(ev, 'passou_inicio')).toHaveLength(0);
    expect(eventosDo(ev, 'moveu')[1]).toMatchObject({ de: 2, para: 39, passos: -3 });
    expect(s.fase).toBe('decisao_compra');
  });

  it('todos recebem e pagar a cada jogador', () => {
    const t = tirar('primeira_chuva', 3).s;
    expect(t.jogadores.map((j) => j.dinheiro)).toEqual([1520, 1520, 1520]);
    const c = tirar('chope', 3).s;
    expect(c.jogadores.map((j) => j.dinheiro)).toEqual([1460, 1520, 1520]);
  });

  it('carnê do IPTU: 25 por casa e 100 por condomínio', () => {
    const { s } = tirar('carne_iptu', 2, (e) => {
      for (const pos of [6, 8, 9]) e.posses[pos].dono = 'ana';
      e.posses[6].construcoes = 2;
      e.posses[8].construcoes = 5;
    });
    expect(jog(s, 'ana').dinheiro).toBe(1500 - 150);
  });

  it('Habeas Corpus fica guardado e sai do baralho até ser usado', () => {
    const { s } = tirar('habeas_corpus');
    expect(s.cartasGuardadas.ana).toEqual(['habeas_corpus']);
    expect(s.baralho).not.toContain('habeas_corpus');
  });

  it('baralho vazio reembaralha sem as cartas guardadas', () => {
    const { s } = tirar('pequi', 2, (e) => {
      e.baralho = [];
      e.cartasGuardadas.beto = ['habeas_corpus'];
    });
    expect(s.baralho).toHaveLength(CARTAS.length - 2);
    expect(s.baralho).not.toContain('habeas_corpus');
  });

  it('perder a vez: a próxima vez dele é pulada', () => {
    let s = tirar('turista').s;
    expect(jog(s, 'ana').perderVezes).toBe(1);
    s = ok(s, { tipo: 'rolar', jogador: 'ana' }, ctxCom(dados(3, 5))).s; // termina a dupla na Cadeia (visita)
    s = ok(s, { tipo: 'encerrar_vez', jogador: 'ana' }).s;
    s = ok(s, { tipo: 'rolar', jogador: 'beto' }, ctxCom(dados(6, 4))).s;
    const r = ok(s, { tipo: 'encerrar_vez', jogador: 'beto' });
    expect(eventosDo(r.ev, 'perdeu_vez')[0].jogador).toBe('ana');
    expect(r.s.jogadores[r.s.vez].id).toBe('beto');
  });

  it('desafio: os outros votam; empate aprova', () => {
    let s = tirar('desafio', 3).s;
    expect(s.fase).toBe('votacao');
    expect(erro(s, { tipo: 'votar', jogador: 'ana', aprovar: true })).toMatch(/não vota/);
    s = ok(s, { tipo: 'votar', jogador: 'beto', aprovar: true }).s;
    expect(erro(s, { tipo: 'votar', jogador: 'beto', aprovar: true })).toMatch(/já votou/);
    s = ok(s, { tipo: 'votar', jogador: 'caio', aprovar: false }).s;
    expect(jog(s, 'ana').dinheiro).toBe(1600);
    expect(s.fase).toBe('rolar');
  });

  it('desafio reprovado paga a perda', () => {
    let s = tirar('desafio').s;
    s = ok(s, { tipo: 'votar', jogador: 'beto', aprovar: false }).s;
    expect(jog(s, 'ana').dinheiro).toBe(1450);
  });
});
