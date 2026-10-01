import { describe, expect, it } from 'vitest';
import { GuardaDeVoltar } from '../src/lib/guarda';

function montar() {
  const pilha: unknown[] = [];
  const guarda = new GuardaDeVoltar({ pushState: (dado) => pilha.push(dado) });
  let pedidos = 0;
  guarda.definirPedidoDeSaida(() => pedidos++);
  return { guarda, pilha, pedidos: () => pedidos };
}

describe('GuardaDeVoltar', () => {
  it('não faz nada enquanto não está ativa (tela inicial)', () => {
    const { guarda, pilha, pedidos } = montar();
    guarda.aoVoltar();
    expect(pilha).toHaveLength(0);
    expect(pedidos()).toBe(0);
  });

  it('ao ativar põe uma entrada no histórico, uma vez só', () => {
    const { guarda, pilha } = montar();
    guarda.ativar();
    guarda.ativar();
    expect(pilha).toHaveLength(1);
  });

  it('voltar sem nada aberto pede confirmação e repõe a entrada', () => {
    const { guarda, pilha, pedidos } = montar();
    guarda.ativar();
    guarda.aoVoltar();
    expect(pedidos()).toBe(1);
    expect(pilha).toHaveLength(2);
  });

  it('voltar fecha primeiro a camada mais recente, depois as outras, e só então pede confirmação', () => {
    const { guarda, pedidos } = montar();
    const fechadas: string[] = [];
    guarda.ativar();
    guarda.adicionarCamada(() => fechadas.push('painel'));
    guarda.adicionarCamada(() => fechadas.push('carta'));
    guarda.aoVoltar();
    expect(fechadas).toEqual(['carta']);
    guarda.aoVoltar();
    expect(fechadas).toEqual(['carta', 'painel']);
    expect(pedidos()).toBe(0);
    guarda.aoVoltar();
    expect(pedidos()).toBe(1);
  });

  it('camada fechada pela própria tela deixa de contar', () => {
    const { guarda, pedidos } = montar();
    guarda.ativar();
    const remover = guarda.adicionarCamada(() => {
      throw new Error('não devia ser chamada');
    });
    remover();
    guarda.aoVoltar();
    expect(pedidos()).toBe(1);
  });

  it('desativar esquece as camadas e volta a não interceptar', () => {
    const { guarda, pilha, pedidos } = montar();
    guarda.ativar();
    guarda.adicionarCamada(() => {});
    guarda.desativar();
    guarda.aoVoltar();
    expect(pedidos()).toBe(0);
    expect(pilha).toHaveLength(1);
  });
});
