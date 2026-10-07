import { describe, expect, it } from 'vitest';
import { eventosVisiveis, type OfertaTroca } from '../src/index';
import { ctxCom, erro, eventosDo, jog, ok, partida } from './ajuda';

const oferta = (o: Partial<OfertaTroca>): OfertaTroca => ({ dinheiro: 0, posses: [], habeasCorpus: 0, ...o });

function base() {
  return partida({}, 3, (e) => {
    e.posses[6].dono = 'ana';
    e.posses[12] = { dono: 'beto', construcoes: 0, hipotecada: true };
    e.cartasGuardadas.beto = ['habeas_corpus'];
  });
}

describe('negociação', () => {
  it('propor e aceitar troca casas, dinheiro e Habeas Corpus', () => {
    const p = ok(base(), {
      tipo: 'propor_troca', jogador: 'ana', para: 'beto',
      oferece: oferta({ posses: [6], dinheiro: 100 }), pede: oferta({ posses: [12], habeasCorpus: 1 }),
    }, ctxCom([12345]));
    const t = p.s.propostas[0];
    expect(t).toMatchObject({ de: 'ana', para: 'beto' });
    expect(t.id).toMatch(/^t[0-9a-z]{6}$/);
    expect(eventosDo(p.ev, 'troca_proposta')).toHaveLength(1);

    expect(erro(p.s, { tipo: 'aceitar_troca', jogador: 'ana', id: t.id })).toMatch(/Só quem recebeu/);
    expect(erro(p.s, { tipo: 'aceitar_troca', jogador: 'caio', id: t.id })).toMatch(/Só quem recebeu/);

    const r = ok(p.s, { tipo: 'aceitar_troca', jogador: 'beto', id: t.id });
    expect(r.s.posses[6].dono).toBe('beto');
    expect(r.s.posses[12]).toEqual({ dono: 'ana', construcoes: 0, hipotecada: true });
    expect(jog(r.s, 'ana').dinheiro).toBe(1400);
    expect(jog(r.s, 'beto').dinheiro).toBe(1600);
    expect(r.s.cartasGuardadas.ana).toEqual(['habeas_corpus']);
    expect(r.s.cartasGuardadas.beto).toEqual([]);
    expect(r.s.propostas).toHaveLength(0);
    expect(eventosDo(r.ev, 'troca_aceita')[0].id).toBe(t.id);
  });

  it('o evento da proposta só chega a quem propôs e a quem recebeu (nunca a terceiros nem à tela)', () => {
    const p = ok(base(), {
      tipo: 'propor_troca', jogador: 'ana', para: 'beto',
      oferece: oferta({ dinheiro: 100 }), pede: oferta({ posses: [12] }),
    });
    const comProposta = (jogador: string | null) => eventosDo(eventosVisiveis(p.ev, jogador), 'troca_proposta');
    expect(comProposta('ana')).toHaveLength(1);
    expect(comProposta('beto')).toHaveLength(1);
    expect(comProposta('caio')).toHaveLength(0);
    expect(comProposta(null)).toHaveLength(0);
    // Os demais eventos passam para todos.
    expect(eventosVisiveis(p.ev, 'caio')).toEqual(p.ev.filter((e) => e.tipo !== 'troca_proposta'));
  });

  it('qualquer jogador pode propor fora da vez', () => {
    const s = ok(base(), { tipo: 'propor_troca', jogador: 'caio', para: 'ana', oferece: oferta({ dinheiro: 50 }), pede: oferta({ posses: [6] }) }).s;
    expect(s.propostas).toHaveLength(1);
  });

  it('valida posse, dinheiro, construções e proposta vazia', () => {
    const s = base();
    const propor = (o: Partial<OfertaTroca>, p: Partial<OfertaTroca>) =>
      erro(s, { tipo: 'propor_troca', jogador: 'ana', para: 'beto', oferece: oferta(o), pede: oferta(p) });
    expect(propor({ posses: [12] }, {})).toMatch(/não é de Ana/);
    expect(propor({ dinheiro: 9999 }, {})).toMatch(/não tem/);
    expect(propor({}, { habeasCorpus: 2 })).toMatch(/Habeas Corpus/);
    expect(propor({}, {})).toMatch(/vazia/);
    expect(erro(s, { tipo: 'propor_troca', jogador: 'ana', para: 'ana', oferece: oferta({ dinheiro: 1 }), pede: oferta({}) })).toMatch(/outro jogador/);
    const construido = partida({}, 2, (e) => { for (const pos of [6, 8, 9]) e.posses[pos].dono = 'ana'; e.posses[9].construcoes = 1; });
    expect(erro(construido, { tipo: 'propor_troca', jogador: 'ana', para: 'beto', oferece: oferta({ posses: [6] }), pede: oferta({}) })).toMatch(/construções/);
  });

  it('revalida no aceite', () => {
    let s = ok(base(), { tipo: 'propor_troca', jogador: 'ana', para: 'beto', oferece: oferta({ dinheiro: 1000 }), pede: oferta({ posses: [12] }) }).s;
    jog(s, 'ana').dinheiro = 10;
    expect(erro(s, { tipo: 'aceitar_troca', jogador: 'beto', id: s.propostas[0].id })).toMatch(/não vale mais/);
    s = structuredClone(s);
    expect(erro(s, { tipo: 'aceitar_troca', jogador: 'beto', id: 'nada' })).toMatch(/não encontrada/);
  });

  it('recusar (só o destinatário) e cancelar (só o autor)', () => {
    const s = ok(base(), { tipo: 'propor_troca', jogador: 'ana', para: 'beto', oferece: oferta({ dinheiro: 10 }), pede: oferta({}) }).s;
    const id = s.propostas[0].id;
    expect(erro(s, { tipo: 'recusar_troca', jogador: 'ana', id })).toMatch(/Só quem recebeu/);
    expect(erro(s, { tipo: 'cancelar_troca', jogador: 'beto', id })).toMatch(/Só quem fez/);
    const r = ok(s, { tipo: 'recusar_troca', jogador: 'beto', id });
    expect(r.s.propostas).toHaveLength(0);
    expect(eventosDo(r.ev, 'troca_recusada')).toHaveLength(1);
    expect(ok(s, { tipo: 'cancelar_troca', jogador: 'ana', id }).s.propostas).toHaveLength(0);
  });

  it('contraproposta troca a original por uma nova de volta ao autor (só o destinatário faz)', () => {
    const s = ok(base(), { tipo: 'propor_troca', jogador: 'ana', para: 'beto', oferece: oferta({ posses: [6] }), pede: oferta({ posses: [12] }) }).s;
    const id = s.propostas[0].id;
    const contra = { oferece: oferta({ posses: [12] }), pede: oferta({ posses: [6], dinheiro: 50 }) };
    expect(erro(s, { tipo: 'contrapropor_troca', jogador: 'ana', id, ...contra })).toMatch(/Só quem recebeu/);
    expect(erro(s, { tipo: 'contrapropor_troca', jogador: 'beto', id, oferece: oferta({}), pede: oferta({}) })).toMatch(/vazia/);

    const r = ok(s, { tipo: 'contrapropor_troca', jogador: 'beto', id, ...contra });
    expect(r.s.propostas).toHaveLength(1);
    expect(r.s.propostas[0]).toMatchObject({ de: 'beto', para: 'ana', ...contra });
    expect(r.s.propostas[0].id).not.toBe(id);
    expect(eventosDo(r.ev, 'troca_proposta')).toHaveLength(1);
    expect(eventosDo(r.ev, 'troca_recusada')[0].id).toBe(id);
  });
});
