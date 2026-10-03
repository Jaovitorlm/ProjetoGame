import { describe, expect, it } from 'vitest';
import {
  COMPASSOS_POR_VOLTA, ESTILOS, PASSOS_POR_COMPASSO, acordeDoGrau, frequenciaDaNota, gerarVolta, notaDoGrau,
  segundosPorPasso, type EstacaoMusical,
} from '../src/lib/audio/teoria';
import { criarSorteio } from '../src/lib/sorteio';

const ESTACOES = Object.keys(ESTILOS) as EstacaoMusical[];

describe('teoria musical', () => {
  it('lá central tem 440 Hz e uma oitava acima dobra', () => {
    expect(frequenciaDaNota(69)).toBeCloseTo(440);
    expect(frequenciaDaNota(81)).toBeCloseTo(880);
  });

  it('graus acima de 6 sobem de oitava e negativos descem', () => {
    const e = ESTILOS.camaru;
    expect(notaDoGrau(e, 0)).toBe(e.tonica);
    expect(notaDoGrau(e, 7)).toBe(e.tonica + 12);
    expect(notaDoGrau(e, -7)).toBe(e.tonica - 12);
    expect(notaDoGrau(e, -1)).toBe(e.tonica - 12 + e.escala[6]!);
  });

  it('a tríade é feita com notas da própria escala', () => {
    const e = ESTILOS.camaru;
    expect(acordeDoGrau(e, 0)).toEqual([57, 61, 64]);
  });

  it('o sorteio com a mesma semente repete a sequência', () => {
    const a = criarSorteio(5);
    const b = criarSorteio(5);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe.each(ESTACOES)('volta de %s', (estacao) => {
  const estilo = ESTILOS[estacao];
  const volta = gerarVolta(estilo);
  const classes = new Set(estilo.escala.map((s) => (estilo.tonica + s) % 12));

  it('tem 8 compassos, sempre iguais entre duas gerações', () => {
    expect(volta).toHaveLength(COMPASSOS_POR_VOLTA);
    expect(gerarVolta(estilo)).toEqual(volta);
  });

  it('só usa notas da escala e passos dentro do compasso', () => {
    for (const compasso of volta) {
      for (const n of compasso) {
        expect(classes.has(((n.midi % 12) + 12) % 12), `${n.voz} ${n.midi}`).toBe(true);
        expect(n.passo).toBeGreaterThanOrEqual(0);
        expect(n.passo).toBeLessThan(PASSOS_POR_COMPASSO);
        expect(n.duracao).toBeGreaterThan(0);
      }
    }
  });

  it('a melodia fica entre os graus mínimo e máximo do estilo', () => {
    if (!estilo.melodia) return;
    const { grauMin, grauMax } = estilo.melodia;
    const menor = notaDoGrau(estilo, grauMin);
    const maior = notaDoGrau(estilo, grauMax);
    for (const n of volta.flat().filter((x) => x.voz === 'melodia')) {
      expect(n.midi).toBeGreaterThanOrEqual(menor);
      expect(n.midi).toBeLessThanOrEqual(maior);
    }
  });

  it('a segunda metade repete a melodia da primeira nos três primeiros compassos (trilhas sorteadas)', () => {
    if (estilo.escrito) return;
    const melodia = (i: number) => volta[i]!.filter((n) => n.voz === 'melodia');
    for (let i = 0; i < 3; i++) expect(melodia(i + 4)).toEqual(melodia(i));
  });

  it('tem baixo em todo compasso', () => {
    for (const compasso of volta) expect(compasso.some((n) => n.voz === 'baixo')).toBe(true);
  });
});

describe('estilos', () => {
  it('o Camaru toca a segunda voz uma terça abaixo da melodia', () => {
    const compasso = gerarVolta(ESTILOS.camaru)[0]!;
    const melodia = compasso.filter((n) => n.voz === 'melodia');
    const harmonia = compasso.filter((n) => n.voz === 'harmonia');
    expect(harmonia).toHaveLength(melodia.length);
    melodia.forEach((n, i) => expect(n.midi - harmonia[i]!.midi).toBeGreaterThanOrEqual(3));
  });

  it('o Camaru é pagode de viola: I-IV-V em lá maior, levada de violão em colcheias e melodia escrita à mão', () => {
    const e = ESTILOS.camaru;
    expect(e.progressao.slice(0, 4)).toEqual([0, 0, 3, 0]);
    expect(e.progressao.filter((g) => ![0, 3, 4].includes(g))).toEqual([]);
    const violao = gerarVolta(e)[0]!.filter((n) => n.voz === 'violao');
    // Cada batida toca as 5 cordas do acorde, e o primeiro acorde é Lá maior (lá, dó sustenido, mi).
    expect(violao).toHaveLength(e.violao!.length * 5);
    expect(new Set(violao.map((n) => n.midi % 12))).toEqual(new Set([9, 1, 4]));
    // O acento cai nos baixos da batida (os quatro tempos) e as colcheias do contratempo vão para cima.
    expect(violao.filter((n) => n.forca === 1).map((n) => n.passo)).toEqual(expect.arrayContaining([0, 4, 8, 12]));
  });

  it('as cordas do violão para baixo vão do grave ao agudo e para cima voltam', () => {
    const cordas = (passo: number) => gerarVolta(ESTILOS.camaru)[0]!.filter((n) => n.voz === 'violao' && n.passo === passo).map((n) => n.midi);
    const baixo = cordas(0);
    const cima = cordas(2);
    expect([...baixo].sort((a, b) => a - b)).toEqual(baixo);
    expect([...cima].sort((a, b) => b - a)).toEqual(cima);
  });

  it('o andamento define a duração do passo', () => {
    expect(segundosPorPasso(ESTILOS.camaru)).toBeCloseTo(60 / 118 / 4);
  });
});
