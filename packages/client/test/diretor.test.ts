import { describe, expect, it } from 'vitest';
import { poseDaCamera } from '../src/mesa/camera';
import { DiretorDeCamera, enquadramentoDoPasso, type Enquadramento } from '../src/mesa/diretor';
import { planejar, type Passo } from '../src/mesa/fila';
import { poseDaCasa } from '../src/mesa/geometria';

const SEM_PEAO = () => null;
const peaoEm = (x: number, z: number) => () => ({ x, z });

const dados: Passo = { tipo: 'dados', jogador: 'a', dados: [3, 4] };
const mover: Passo = { tipo: 'mover', jogador: 'a', caminho: [1, 2], direto: false };

function diretor(layout: 'pov' | 'tela' = 'pov', opcoes = { ativo: true, reduzido: false }) {
  return new DiretorDeCamera(layout, opcoes);
}

describe('enquadramentoDoPasso', () => {
  it('dados: centro da mesa, perto', () => {
    const e = enquadramentoDoPasso(dados)!;
    expect(e.foco).toEqual({ tipo: 'ponto', x: 0, z: 1 });
    expect(e.zoom).toBeGreaterThan(0.3);
  });

  it('peão andando: segue o jogador', () => {
    expect(enquadramentoDoPasso(mover)!.foco).toEqual({ tipo: 'jogador', id: 'a' });
  });

  it('compra e construção: a casa do passo', () => {
    const { x, z } = poseDaCasa(14);
    for (const passo of [{ tipo: 'comprar', jogador: 'a', pos: 14 }, { tipo: 'construir', pos: 14, construcoes: 1 }] as Passo[]) {
      expect(enquadramentoDoPasso(passo)!.foco).toEqual({ tipo: 'ponto', x, z });
    }
  });

  it('roleta, carta, Cadeia e falência têm enquadramento; moedas não mexem na câmera', () => {
    expect(enquadramentoDoPasso({ tipo: 'roleta', jogador: 'a', resultado: 'seco', anterior: 'chuvas' })).not.toBeNull();
    expect(enquadramentoDoPasso({ tipo: 'destaque', jogador: 'a', motivo: 'falencia', segundos: 1 })).not.toBeNull();
    expect(enquadramentoDoPasso({ tipo: 'moedas', de: null, para: 'a', valor: 10 })).toBeNull();
  });

  it('a lista de eventos do servidor gera destaques para carta, Cadeia e falência', () => {
    const passos = planejar([
      { tipo: 'cadeia_entrou', jogador: 'a' },
      { tipo: 'falencia', jogador: 'b', credor: null },
    ]);
    expect(passos.map((p) => p.tipo)).toEqual(['destaque', 'destaque']);
  });
});

describe('DiretorDeCamera', () => {
  it('sem enquadramento, a câmera fica na visão padrão', () => {
    expect(diretor().atualizar(0.016, SEM_PEAO)).toBeNull();
  });

  it('durante o passo mostra o alvo; depois de segurar um instante, solta', () => {
    const d = diretor();
    const token = d.iniciar(enquadramentoDoPasso(dados));
    expect(d.atualizar(0.1, SEM_PEAO)).toMatchObject({ x: 0, z: 1 });
    d.encerrar(token);
    expect(d.atualizar(0.3, SEM_PEAO)).not.toBeNull();
    expect(d.atualizar(0.5, SEM_PEAO)).toBeNull();
  });

  it('segue a posição ao vivo do peão', () => {
    const d = diretor();
    d.iniciar(enquadramentoDoPasso(mover));
    expect(d.atualizar(0.1, peaoEm(2, 3))).toMatchObject({ x: 2, z: 3 });
    expect(d.atualizar(0.1, peaoEm(4, 5))).toMatchObject({ x: 4, z: 5 });
    expect(d.atualizar(0.1, SEM_PEAO)).toBeNull();
  });

  it('um enquadramento de menor prioridade não toma o lugar de um de maior prioridade que ainda roda', () => {
    const d = diretor();
    const roleta = d.iniciar(enquadramentoDoPasso({ tipo: 'roleta', jogador: 'a', resultado: 'seco', anterior: 'seco' }));
    const compra: Enquadramento = enquadramentoDoPasso({ tipo: 'comprar', jogador: 'a', pos: 5 })!;
    expect(d.iniciar(compra)).toBe(0);
    expect(d.atualizar(0.1, SEM_PEAO)).toMatchObject({ x: 0, z: 0.2 });
    d.encerrar(roleta);
    expect(d.iniciar(compra)).not.toBe(0);
  });

  it('passo seguinte logo depois segura a câmera sem voltar ao padrão', () => {
    const d = diretor();
    d.encerrar(d.iniciar(enquadramentoDoPasso(dados)));
    d.atualizar(0.2, SEM_PEAO);
    d.iniciar(enquadramentoDoPasso(mover));
    expect(d.atualizar(0.2, peaoEm(1, 1))).not.toBeNull();
  });

  it('o jogador mexendo na câmera ganha: o diretor espera ele ficar parado e retoma', () => {
    const d = diretor();
    d.iniciar(enquadramentoDoPasso(dados));
    d.interagir();
    expect(d.atualizar(1, SEM_PEAO)).toBeNull();
    expect(d.atualizar(1, SEM_PEAO)).toBeNull();
    expect(d.atualizar(2, SEM_PEAO)).not.toBeNull();
  });

  it('"Pular animação" solta a câmera na hora', () => {
    const d = diretor();
    d.iniciar(enquadramentoDoPasso(dados));
    d.soltarTudo();
    expect(d.atualizar(0.1, SEM_PEAO)).toBeNull();
  });

  it('câmera automática desligada nunca dirige', () => {
    const d = diretor('pov', { ativo: false, reduzido: false });
    d.iniciar(enquadramentoDoPasso(dados));
    expect(d.atualizar(0.1, SEM_PEAO)).toBeNull();
    d.definirAtivo(true);
    expect(d.atualizar(0.1, SEM_PEAO)).not.toBeNull();
  });

  it('na tela principal o zoom é moderado e com efeitos reduzidos o movimento é menor', () => {
    const zoomDe = (layout: 'pov' | 'tela', reduzido: boolean) => {
      const d = diretor(layout, { ativo: true, reduzido });
      d.iniciar(enquadramentoDoPasso(dados));
      return d.atualizar(0.1, SEM_PEAO)!.zoom;
    };
    expect(zoomDe('tela', false)).toBeLessThan(zoomDe('pov', false));
    expect(zoomDe('pov', true)).toBeLessThan(zoomDe('pov', false));
    expect(zoomDe('tela', false)).toBeGreaterThan(0.1);
  });
});

describe('câmera da tela principal com zoom moderado', () => {
  it('aproxima e olha para o foco sem sair de cima', () => {
    const base = { layout: 'tela' as const, aspecto: 1, giro: 0, foco: { x: 4, z: -3 } };
    const longe = poseDaCamera({ ...base, zoom: 0 });
    const perto = poseDaCamera({ ...base, zoom: 0.3 });
    const dist = (p: typeof longe) => Math.hypot(...p.posicao.map((v, i) => v - p.alvo[i]));
    expect(dist(perto)).toBeLessThan(dist(longe));
    expect(perto.alvo[0]).toBeCloseTo(1.2);
    expect(perto.alvo[2]).toBeCloseTo(-0.9);
    expect(perto.posicao[1]).toBeGreaterThan(perto.alvo[1] + 4);
  });
});
