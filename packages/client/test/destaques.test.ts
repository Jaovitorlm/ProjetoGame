import { describe, expect, it } from 'vitest';
import type { Evento } from '@bi/shared';
import { avisoDoEvento, duracaoDaAnimacao, type QuemOlha } from '../src/lib/destaques';

const NOMES: Record<string, string> = { eu: 'João', bot: 'Uberaba', outro: 'Araguari' };
const comoEu: QuemOlha = { meuId: 'eu', nome: (id) => NOMES[id] };
const tela: QuemOlha = { meuId: null, nome: (id) => NOMES[id] };

const grande = (ev: Evento, q: QuemOlha) => {
  const a = avisoDoEvento(ev, q);
  if (a?.nivel !== 'grande') throw new Error(`esperava aviso grande, veio ${JSON.stringify(a)}`);
  return a.destaque;
};

describe('avisos dos acontecimentos', () => {
  it('Incorporadora: quem perdeu a casa vê um cartão ruim que explica a regra', () => {
    const d = grande({ tipo: 'incorporou', jogador: 'bot', pos: 8, de: 'eu', valor: 200 }, comoEu);
    expect(d.tom).toBe('ruim');
    expect(d.titulo).toBe('Incorporadora!');
    expect(d.texto).toBe('Uberaba comprou Jardim Canaã de você à força por R$ 200.');
    expect(d.detalhe).toContain('2 dos 3 lotes');
  });

  it('Incorporadora: quem comprou vê bom, quem só assiste vê neutro', () => {
    const ev: Evento = { tipo: 'incorporou', jogador: 'eu', pos: 8, de: 'bot', valor: 200 };
    expect(grande(ev, comoEu).tom).toBe('bom');
    expect(grande(ev, comoEu).texto).toContain('Você comprou Jardim Canaã de Uberaba');
    expect(grande(ev, { meuId: 'outro', nome: comoEu.nome }).tom).toBe('neutro');
  });

  it('aluguel que eu pago ou recebo é cartão grande; o que não me envolve só aparece na tela principal', () => {
    const pago: Evento = { tipo: 'pagou', de: 'eu', para: 'bot', valor: 60, motivo: 'Aluguel de Tapuirama' };
    expect(grande(pago, comoEu)).toMatchObject({ tom: 'ruim', titulo: 'Você pagou R$ 60', texto: 'Aluguel de Tapuirama para Uberaba.', icone: '🏠' });
    const recebido: Evento = { tipo: 'pagou', de: 'bot', para: 'eu', valor: 60, motivo: 'Aluguel de Tapuirama' };
    expect(grande(recebido, comoEu)).toMatchObject({ tom: 'bom', titulo: 'Você recebeu R$ 60' });
    const alheio: Evento = { tipo: 'pagou', de: 'bot', para: 'outro', valor: 60, motivo: 'Aluguel de Tapuirama' };
    expect(avisoDoEvento(alheio, comoEu)).toBeNull();
    expect(grande(alheio, tela).titulo).toBe('Uberaba pagou R$ 60');
  });

  it('imposto pago ao banco', () => {
    const d = grande({ tipo: 'pagou', de: 'eu', para: null, valor: 200, motivo: 'IPTU' }, comoEu);
    expect(d.texto).toBe('IPTU ao banco.');
    expect(d.icone).toBe('🧾');
  });

  it('Cadeia, falência e condomínio são cartões grandes', () => {
    expect(grande({ tipo: 'cadeia_entrou', jogador: 'eu' }, comoEu).tom).toBe('ruim');
    expect(grande({ tipo: 'cadeia_entrou', jogador: 'bot' }, comoEu).titulo).toBe('Uberaba foi para a Cadeia!');
    expect(grande({ tipo: 'falencia', jogador: 'bot', credor: 'eu' }, comoEu)).toMatchObject({ tom: 'bom', titulo: 'Uberaba faliu!' });
    expect(grande({ tipo: 'construiu', jogador: 'eu', pos: 39, construcoes: 5 }, comoEu).titulo).toBe('Condomínio!');
    expect(avisoDoEvento({ tipo: 'construiu', jogador: 'eu', pos: 39, construcoes: 2 }, comoEu)).toBeNull();
  });

  it('proposta de troca para mim abre a negociação; a que eu mesmo fiz não avisa', () => {
    const proposta = (de: string, para: string): Evento => ({
      tipo: 'troca_proposta',
      proposta: { id: 'p1', de, para, oferece: { dinheiro: 0, posses: [], habeasCorpus: 0 }, pede: { dinheiro: 0, posses: [], habeasCorpus: 0 } },
    });
    expect(grande(proposta('bot', 'eu'), comoEu).abre).toBe('negociar');
    expect(avisoDoEvento(proposta('eu', 'bot'), comoEu)).toBeNull();
  });

  it('dinheiro recebido: pequeno por padrão, grande a partir de R$ 200', () => {
    expect(avisoDoEvento({ tipo: 'recebeu', jogador: 'eu', valor: 50, motivo: 'Achou uma nota' }, comoEu)).toMatchObject({ nivel: 'pequeno', tipo: 'ok' });
    expect(grande({ tipo: 'recebeu', jogador: 'eu', valor: 400, motivo: 'Camaru' }, comoEu).titulo).toBe('Você recebeu R$ 400');
    expect(avisoDoEvento({ tipo: 'recebeu', jogador: 'bot', valor: 50, motivo: 'x' }, comoEu)).toBeNull();
  });

  it('compras e saída da Cadeia viram aviso pequeno; o resto não avisa', () => {
    expect(avisoDoEvento({ tipo: 'comprou', jogador: 'bot', pos: 6, preco: 100 }, comoEu)).toEqual({
      nivel: 'pequeno', texto: 'Uberaba comprou Luizote de Freitas por R$ 100.', tipo: 'info',
    });
    expect(avisoDoEvento({ tipo: 'vez', jogador: 'eu' }, comoEu)).toBeNull();
  });

  it('estima a duração da animação para o aviso esperar o peão chegar', () => {
    expect(duracaoDaAnimacao({ tipo: 'dados', jogador: 'eu', dados: [3, 4], dupla: false })).toBe(1300);
    expect(duracaoDaAnimacao({ tipo: 'moveu', jogador: 'eu', de: 0, para: 7, passos: 7 })).toBe(1750);
    expect(duracaoDaAnimacao({ tipo: 'moveu', jogador: 'eu', de: 0, para: 30, passos: 30 })).toBe(3000);
    expect(duracaoDaAnimacao({ tipo: 'moveu', jogador: 'eu', de: 20, para: 10, passos: 0, direto: true })).toBe(600);
    expect(duracaoDaAnimacao({ tipo: 'vez', jogador: 'eu' })).toBe(0);
  });
});
