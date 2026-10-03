import type { EstadoPublico, Evento } from '@bi/shared';
import { describe, expect, it } from 'vitest';
import { FilaAnimacoes, planejar, type Lote, type OpcoesDoPasso, type Passo } from '../src/mesa/fila';

const publico = (versao: number) => ({ versao }) as unknown as EstadoPublico;

function montar() {
  const registro: string[] = [];
  const liberar: Array<() => void> = [];
  const opcoes: OpcoesDoPasso[] = [];
  const fila = new FilaAnimacoes({
    executar: (passo, o) => {
      // Igual à cena: o marco só avisa a interface e não bloqueia nem anima.
      if (passo.tipo === 'marco') {
        passo.ao();
        return Promise.resolve();
      }
      registro.push(`passo:${passo.tipo}`);
      opcoes.push(o);
      if (o.instantaneo) return Promise.resolve();
      return new Promise<void>((resolver) => liberar.push(resolver));
    },
    aplicarFinal: (p) => registro.push(`final:${p.versao}`),
    aoPular: () => {
      registro.push('pular');
      liberar.splice(0).forEach((l) => l());
    },
    aoErro: (e) => registro.push(`erro:${String(e)}`),
  });
  return { fila, registro, liberar, opcoes };
}

const lote = (versao: number, ...tipos: Passo['tipo'][]): Lote => ({
  passos: tipos.map((tipo) => ({ tipo, jogador: 'a', dados: [1, 2], caminho: [1], direto: false }) as unknown as Passo),
  publico: publico(versao),
});

const tick = () => new Promise<void>((r) => setTimeout(r, 0));

describe('planejar', () => {
  it('converte eventos em passos na mesma ordem e ignora o que não tem imagem', () => {
    const eventos: Evento[] = [
      { tipo: 'dados', jogador: 'a', dados: [3, 4], dupla: false },
      { tipo: 'moveu', jogador: 'a', de: 38, para: 5, passos: 7 },
      { tipo: 'passou_inicio', jogador: 'a', valor: 200 },
      { tipo: 'mensagem', texto: 'oi' },
      { tipo: 'vez', jogador: 'b' },
      { tipo: 'construiu', jogador: 'a', pos: 5, construcoes: 2 },
    ];
    const passos = planejar(eventos);
    expect(passos.map((p) => p.tipo)).toEqual(['dados', 'mover', 'moedas', 'mover', 'construir']);
    expect(passos[1]).toMatchObject({ caminho: [39, 0], continua: true });
    expect(passos[2]).toMatchObject({ semEsperar: true });
    expect(passos[3]).toMatchObject({ caminho: [1, 2, 3, 4, 5] });
  });

  it('a roleta e a troca de estação que vem junto viram um passo só', () => {
    const passos = planejar([
      { tipo: 'roleta', jogador: 'a', resultado: 'chuvas', anterior: 'seco' },
      { tipo: 'estacao', estacao: 'chuvas' },
    ]);
    expect(passos).toEqual([
      { tipo: 'sacar', jogador: 'a', monte: 'previsao', carta: null },
      { tipo: 'roleta', jogador: 'a', resultado: 'chuvas', anterior: 'seco' },
    ]);
  });

  it('a carta sai do monte antes de a interface mostrá-la (o passo vem antes do marco)', () => {
    const carta = { id: 'x', tipo: 'reves', texto: 't', efeito: { tipo: 'pagar', valor: 1 } } as const;
    const passos = planejar([{ tipo: 'carta', jogador: 'a', carta }], () => {});
    expect(passos.map((p) => p.tipo)).toEqual(['sacar', 'marco', 'destaque']);
    expect(passos[0]).toMatchObject({ monte: 'sorte_reves', carta: 'reves' });
  });

  it('uma compra vira dono novo e moedas para o banco', () => {
    const passos = planejar([{ tipo: 'comprou', jogador: 'a', pos: 8, preco: 100 }]);
    expect(passos).toEqual([
      { tipo: 'comprar', jogador: 'a', pos: 8 },
      { tipo: 'moedas', de: 'a', para: null, valor: 100 },
    ]);
  });
});

describe('FilaAnimacoes', () => {
  it('lote sem passos com a fila vazia aplica o estado na hora (reconexão)', () => {
    const { fila, registro } = montar();
    fila.enfileirar(lote(7));
    expect(registro).toEqual(['final:7']);
  });

  it('toca os passos em ordem e só aplica o estado final no fim do lote', async () => {
    const { fila, registro, liberar } = montar();
    fila.enfileirar(lote(1, 'dados', 'mover'));
    await tick();
    expect(registro).toEqual(['passo:dados']);
    liberar.shift()!();
    await tick();
    expect(registro).toEqual(['passo:dados', 'passo:mover']);
    liberar.shift()!();
    await tick();
    expect(registro).toEqual(['passo:dados', 'passo:mover', 'final:1']);
    expect(fila.ocupada).toBe(false);
  });

  it('lote que chega no meio espera o anterior terminar', async () => {
    const { fila, registro, liberar } = montar();
    fila.enfileirar(lote(1, 'dados'));
    fila.enfileirar(lote(2, 'mover'));
    await tick();
    liberar.shift()!();
    await tick();
    expect(registro).toEqual(['passo:dados', 'final:1', 'passo:mover']);
  });

  it('pular aplica todos os passos sem animar e chega ao estado do último lote', async () => {
    const { fila, registro, opcoes } = montar();
    fila.enfileirar(lote(1, 'dados', 'mover'));
    fila.enfileirar(lote(2, 'moedas'));
    await tick();
    fila.pular();
    await tick();
    expect(registro.at(-1)).toBe('final:2');
    expect(registro.filter((r) => r.startsWith('final'))).toEqual(['final:1', 'final:2']);
    expect(opcoes.slice(1).every((o) => o.instantaneo)).toBe(true);
    expect(fila.ocupada).toBe(false);
  });

  it('depois de pular, a próxima jogada volta a ser animada', async () => {
    const { fila, opcoes, liberar } = montar();
    fila.enfileirar(lote(1, 'dados'));
    await tick();
    fila.pular();
    await tick();
    fila.enfileirar(lote(2, 'dados'));
    await tick();
    expect(opcoes.at(-1)!.instantaneo).toBe(false);
  });

  it('acelera quando há lotes atrasados', async () => {
    const { fila, opcoes, liberar } = montar();
    fila.enfileirar(lote(1, 'dados'));
    fila.enfileirar(lote(2, 'dados'));
    fila.enfileirar(lote(3, 'dados'));
    fila.enfileirar(lote(4, 'dados'));
    await tick();
    expect(opcoes[0].velocidade).toBe(1);
    liberar.shift()!();
    await tick();
    expect(opcoes[1].velocidade).toBeGreaterThan(2);
  });

  it('um passo que falha não trava a fila e o estado final é aplicado', async () => {
    const registro: string[] = [];
    const fila = new FilaAnimacoes({
      executar: () => Promise.reject(new Error('quebrou')),
      aplicarFinal: (p) => registro.push(`final:${p.versao}`),
      aoPular: () => {},
      aoErro: () => registro.push('erro'),
    });
    fila.enfileirar(lote(3, 'dados'));
    await tick();
    expect(registro).toEqual(['erro', 'final:3']);
    expect(fila.ocupada).toBe(false);
  });

  it('erro ao aplicar o estado final é relatado e o próximo lote continua', async () => {
    const registro: string[] = [];
    const fila = new FilaAnimacoes({
      executar: () => Promise.resolve(),
      aplicarFinal: (p) => {
        registro.push(`final:${p.versao}`);
        if (p.versao === 1) throw new Error('falhou');
      },
      aoPular: () => {},
      aoErro: () => registro.push('erro'),
    });
    fila.enfileirar(lote(1, 'dados'));
    fila.enfileirar(lote(2, 'dados'));
    await tick();
    expect(registro).toEqual(['final:1', 'erro', 'final:2']);
    expect(fila.ocupada).toBe(false);
  });

  it('pular no meio de um movimento marca a fila como pulada e ainda entrega o estado final', async () => {
    const { fila, registro, liberar } = montar();
    fila.enfileirar(lote(5, 'mover'));
    await tick();
    expect(fila.pulada).toBe(false);
    fila.pular();
    expect(fila.pulada).toBe(true);
    liberar.splice(0).forEach((l) => l());
    await tick();
    expect(registro.at(-1)).toBe('final:5');
    expect(fila.pulada).toBe(false);
  });
});

describe('marcos da apresentação', () => {
  const eventos: Evento[] = [
    { tipo: 'dados', jogador: 'a', dados: [3, 4], dupla: false },
    { tipo: 'moveu', jogador: 'a', de: 0, para: 7, passos: 7 },
    { tipo: 'mensagem', texto: 'a foi para a casa 7' },
    { tipo: 'pagou', de: 'a', para: 'b', valor: 20, motivo: 'Aluguel' },
  ];

  it('sem marcar, os passos são os mesmos de sempre', () => {
    expect(planejar(eventos).map((p) => p.tipo)).toEqual(['dados', 'mover', 'moedas']);
  });

  it('cada evento ganha um marco antes dos seus passos, até os que não animam nada', () => {
    const passos = planejar(eventos, () => {});
    expect(passos.map((p) => p.tipo)).toEqual(['marco', 'dados', 'marco', 'mover', 'marco', 'marco', 'moedas']);
  });

  it('a fila toca o marco só depois de terminar o passo anterior, e o fim depois do estado final', async () => {
    const { fila, registro, liberar } = montar();
    const marcos: number[] = [];
    fila.enfileirar({
      passos: planejar(eventos, (i) => {
        marcos.push(i);
        registro.push(`marco:${i}`);
      }),
      publico: publico(1),
      aoTerminar: () => registro.push('fim'),
    });
    await Promise.resolve();
    // O marco 0 vem antes de tudo; o marco 1 só depois que os dados terminarem.
    expect(registro.filter((r) => r.startsWith('marco'))).toEqual(['marco:0']);
    // Cada passo que anima fica esperando ser liberado; a fila só segue (e só toca o próximo marco) depois disso.
    for (let i = 0; i < 10; i++) {
      await new Promise((r) => setTimeout(r, 0));
      liberar.shift()?.();
    }
    expect(marcos).toEqual([0, 1, 2, 3]);
    expect(registro.at(-2)).toBe('final:1');
    expect(registro.at(-1)).toBe('fim');
  });

  it('pulando, os marcos e o fim vêm todos, na ordem', async () => {
    const { fila, registro } = montar();
    fila.enfileirar({
      passos: planejar(eventos, (i) => registro.push(`marco:${i}`)),
      publico: publico(2),
      aoTerminar: () => registro.push('fim'),
    });
    fila.pular();
    await new Promise((r) => setTimeout(r, 0));
    const marcos = registro.filter((r) => r.startsWith('marco'));
    expect(marcos).toEqual(['marco:0', 'marco:1', 'marco:2', 'marco:3']);
    expect(registro.at(-1)).toBe('fim');
  });

  it('lote sem eventos termina na hora', () => {
    const { fila, registro } = montar();
    fila.enfileirar({ passos: [], publico: publico(3), aoTerminar: () => registro.push('fim') });
    expect(registro).toEqual(['final:3', 'fim']);
  });
});

describe('Marco Zero no meio do caminho', () => {
  const eventos: Evento[] = [
    { tipo: 'moveu', jogador: 'a', de: 38, para: 5, passos: 7 },
    { tipo: 'passou_inicio', jogador: 'a', valor: 200 },
    { tipo: 'mensagem', texto: 'a passou pelo Marco Zero' },
    { tipo: 'mensagem', texto: 'a foi para Tibery' },
  ];

  it('o dinheiro entra quando o peão pisa no Marco Zero e o peão segue andando depois', () => {
    const marcados: number[] = [];
    const passos = planejar(eventos, (i) => marcados.push(i));
    expect(passos.map((p) => p.tipo)).toEqual(['marco', 'mover', 'marco', 'moedas', 'marco', 'mover', 'marco']);
    passos.filter((p) => p.tipo === 'marco').forEach((p) => p.tipo === 'marco' && p.ao());
    expect(marcados).toEqual([0, 1, 2, 3]);
  });

  it('parar exatamente no Marco Zero mantém o dinheiro depois do último pulo', () => {
    const passos = planejar([
      { tipo: 'moveu', jogador: 'a', de: 36, para: 0, passos: 4 },
      { tipo: 'passou_inicio', jogador: 'a', valor: 200 },
    ]);
    expect(passos.map((p) => p.tipo)).toEqual(['mover', 'moedas']);
  });

  it('movimento direto (carta de avançar) não se divide', () => {
    const passos = planejar([
      { tipo: 'moveu', jogador: 'a', de: 38, para: 5, passos: 7, direto: true },
      { tipo: 'passou_inicio', jogador: 'a', valor: 200 },
    ]);
    expect(passos.map((p) => p.tipo)).toEqual(['mover', 'moedas']);
  });
});
