import { describe, expect, it } from 'vitest';
import { AMBIENTES, EXTRAS_DA_ESTACAO } from '../src/mesa/estacoes';
import { LADO } from '../src/mesa/geometria';
import {
  BATIDAS_POR_SEGUNDO, CORES_NEON, POSTES, alturaDoBalao, ancoraDoBalao, avancarExplosao, avancarFlutuantes,
  brilhoDaLampada, brilhoDoFogo, canaisDaCor, corDaLampada, inclinacaoDoFeixe, modulo, pontoDoVaral, posicaoDaLuz,
  progressoDaSubida, pulsoDaBatida, sortearFlutuante, sortearFogo, sortearVelocidades, type ConfigDeFlutuantes, type PlanoDeFogo, type Rng,
} from '../src/mesa/clima/festa';
import { calendarioDeFogos } from '../src/mesa/clima/calendario';
import { orcamentoDeParticulas } from '../src/mesa/clima/orcamento';

/** Gerador determinístico para os testes (LCG). */
function sementeFixa(inicio = 1): Rng {
  let s = inicio;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('ritmo e lâmpadas', () => {
  it('o pulso da batida é 1 na batida e decai até a próxima', () => {
    expect(pulsoDaBatida(0)).toBeCloseTo(1);
    expect(pulsoDaBatida(0.3 / BATIDAS_POR_SEGUNDO)).toBeLessThan(pulsoDaBatida(0.1 / BATIDAS_POR_SEGUNDO));
    expect(pulsoDaBatida(1 / BATIDAS_POR_SEGUNDO)).toBeCloseTo(1);
    expect(pulsoDaBatida(-0.01)).toBeLessThan(0.5);
  });

  it('o brilho das lâmpadas fica entre 0 e 1 e, reduzido, nunca apaga e varia pouco', () => {
    let minNormal = 1;
    let minLento = 1;
    for (let t = 0; t < 10; t += 0.05) {
      for (let i = 0; i < 20; i++) {
        const a = brilhoDaLampada(t, i, false);
        const b = brilhoDaLampada(t, i, true);
        expect(a).toBeGreaterThanOrEqual(0);
        expect(a).toBeLessThanOrEqual(1);
        minNormal = Math.min(minNormal, a);
        minLento = Math.min(minLento, b);
      }
    }
    expect(minNormal).toBeLessThan(0.3);
    expect(minLento).toBeGreaterThanOrEqual(0.55);
  });

  it('o índice de cor da lâmpada é sempre válido, até com tempo negativo no primeiro quadro', () => {
    for (const t of [-0.05, 0, 0.9, 123.4]) {
      for (let i = 0; i < 70; i++) {
        const c = corDaLampada(t, i, CORES_NEON.length, false);
        expect(Number.isInteger(c)).toBe(true);
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThan(CORES_NEON.length);
      }
    }
    expect(modulo(-1, 6)).toBe(5);
  });

  it('canaisDaCor separa vermelho, verde e azul', () => {
    expect(canaisDaCor(0xff0000)).toEqual([1, 0, 0]);
    expect(canaisDaCor(0x00ff80)[2]).toBeCloseTo(128 / 255);
  });
});

describe('trajetórias', () => {
  it('o varal liga um poste ao seguinte e afunda no meio', () => {
    const p = { x: 0, y: 0, z: 0 };
    pontoDoVaral(0, 0, 0.3, p);
    expect([p.x, p.z]).toEqual([POSTES[0][0], POSTES[0][1]]);
    pontoDoVaral(0, 1, 0.3, p);
    expect([p.x, p.z]).toEqual([POSTES[1][0], POSTES[1][1]]);
    const topo = pontoDoVaral(0, 0, 0.3, p).y;
    expect(pontoDoVaral(0, 0.5, 0.3, p).y).toBeCloseTo(topo - 0.3);
  });

  it('as luzes coloridas ficam sobre a mesa e acima dela', () => {
    const p = { x: 0, y: 0, z: 0 };
    for (let t = 0; t < 120; t += 0.7) {
      for (let i = 0; i < 3; i++) {
        posicaoDaLuz(i, t, p);
        expect(Math.abs(p.x)).toBeLessThanOrEqual(LADO / 2);
        expect(Math.abs(p.z)).toBeLessThanOrEqual(LADO / 2);
        expect(p.y).toBeGreaterThan(1);
      }
    }
  });

  it('os feixes balançam sem passar de 0,5 radiano', () => {
    const incl = { x: 0, z: 0 };
    for (let t = 0; t < 60; t += 0.9) {
      inclinacaoDoFeixe(2, t, incl);
      expect(Math.abs(incl.x)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(incl.z)).toBeLessThanOrEqual(0.5);
    }
  });

  it('os balões ficam perto dos postes e flutuam acima do chão', () => {
    const a = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < 12; i++) {
      ancoraDoBalao(i, a);
      const [px, pz] = POSTES[i % 4];
      expect(Math.hypot(a.x - px, a.z - pz)).toBeLessThan(1);
      expect(alturaDoBalao(i, 3)).toBeGreaterThan(1);
    }
  });
});

describe('fogos de artifício', () => {
  it('os fogos sobem na hora do servidor: o modo reduzido solta menos, nos mesmos instantes dos outros', () => {
    const instantes = (lento: boolean, comeco: number) => {
      const agenda = calendarioDeFogos(lento);
      const vistos: number[] = [];
      for (let t = comeco; t < 1000 + 60; t += 0.05) { const instante = agenda.chegou(t); if (instante !== null && t >= 1000) vistos.push(Math.round(instante * 1000)); }
      return vistos;
    };
    const normal = instantes(false, 1000);
    const reduzido = instantes(true, 1000);
    expect(normal.length).toBeGreaterThan(reduzido.length);
    expect(reduzido.length).toBeGreaterThan(5);
    expect(reduzido.every((t) => normal.includes(t))).toBe(true);
    // Outro aparelho que abriu a mesa antes solta nos mesmos instantes.
    expect(instantes(false, 990)).toEqual(normal);
  });

  it('o sorteio põe o fogo no alto, atrás da frente da mesa, com duas cores da paleta', () => {
    const rng = sementeFixa(3);
    const plano: PlanoDeFogo = { x: 0, y: 0, z: 0, tipo: 'esfera', cor: 0, corB: 0 };
    for (let i = 0; i < 50; i++) {
      sortearFogo(rng, plano);
      expect(plano.y).toBeGreaterThanOrEqual(4.5);
      expect(plano.y).toBeLessThanOrEqual(7.5);
      expect(CORES_NEON).toContain(plano.cor);
      expect(CORES_NEON).toContain(plano.corB);
      expect(plano.corB).not.toBe(plano.cor);
    }
  });

  it('a subida desacelera e o brilho decai até zero', () => {
    expect(progressoDaSubida(0)).toBe(0);
    expect(progressoDaSubida(1)).toBe(1);
    expect(progressoDaSubida(0.5)).toBeGreaterThan(0.5);
    expect(brilhoDoFogo(0)).toBe(1);
    expect(brilhoDoFogo(0.5)).toBeLessThan(brilhoDoFogo(0.2));
    expect(brilhoDoFogo(1)).toBe(0);
  });

  it('a explosão em esfera tem velocidades de módulo parecido em todas as direções', () => {
    const n = 200;
    const vel = new Float32Array((n + 8) * 3);
    sortearVelocidades('esfera', vel, 8, n, sementeFixa(5));
    let somaY = 0;
    for (let i = 0; i < n; i++) {
      const k = (8 + i) * 3;
      const v = Math.hypot(vel[k], vel[k + 1], vel[k + 2]);
      expect(v).toBeGreaterThanOrEqual(2.59);
      expect(v).toBeLessThanOrEqual(3.41);
      somaY += vel[k + 1];
    }
    expect(Math.abs(somaY / n)).toBeLessThan(0.5);
    // As oito primeiras (rastro) ficam intocadas.
    expect(vel.slice(0, 24).every((x) => x === 0)).toBe(true);
  });

  it('a explosão em anel espalha as partículas em círculo e a palmeira sempre sobe antes de cair', () => {
    const vel = new Float32Array(40 * 3);
    sortearVelocidades('anel', vel, 0, 40, () => 0);
    for (let i = 0; i < 40; i++) expect(Math.hypot(vel[i * 3], vel[i * 3 + 1], vel[i * 3 + 2])).toBeCloseTo(3.2, 4);
    sortearVelocidades('palmeira', vel, 0, 40, sementeFixa(9));
    for (let i = 0; i < 40; i++) expect(vel[i * 3 + 1]).toBeGreaterThan(0);
  });

  it('a física faz as partículas desacelerar e cair', () => {
    const pos = new Float32Array(3);
    const vel = new Float32Array([2, 0, 0]);
    for (let i = 0; i < 20; i++) avancarExplosao(pos, vel, 0, 1, 0.05, 1.4);
    expect(pos[0]).toBeGreaterThan(0);
    expect(vel[0]).toBeLessThan(2);
    expect(pos[1]).toBeLessThan(0);
  });
});

describe('confete e flutuantes', () => {
  const cfg: ConfigDeFlutuantes = { alcance: 7, yMin: 0.1, yMax: 7.5, velocidade: -0.9, deriva: 0.6 };

  it('o confete cai, balança e reaparece no alto sem sair da área', () => {
    const n = 100;
    const pos = new Float32Array(n * 3);
    const fase = new Float32Array(n);
    const rng = sementeFixa(11);
    for (let i = 0; i < n; i++) sortearFlutuante(pos, fase, i, cfg, rng, true);
    let reapareceu = 0;
    for (let passo = 0; passo < 600; passo++) {
      const antes = pos[1];
      avancarFlutuantes(pos, fase, n, 0.05, passo * 0.05, cfg, rng);
      if (pos[1] > antes) reapareceu++;
    }
    expect(reapareceu).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      expect(pos[i * 3 + 1]).toBeGreaterThanOrEqual(cfg.yMin - 0.1);
      expect(pos[i * 3 + 1]).toBeLessThanOrEqual(cfg.yMax);
    }
  });

  it('com velocidade positiva (lanternas) sobe e reaparece embaixo', () => {
    const subindo = { ...cfg, velocidade: 0.4 };
    const pos = new Float32Array(3);
    const fase = new Float32Array(1);
    const rng = sementeFixa(2);
    sortearFlutuante(pos, fase, 0, subindo, rng, false);
    expect(pos[1]).toBeCloseTo(subindo.yMin, 5);
    avancarFlutuantes(pos, fase, 1, 1, 0, subindo, rng);
    expect(pos[1]).toBeGreaterThan(subindo.yMin);
  });
});

describe('orçamento e ambiente da festa', () => {
  const desktop = { menorLado: 900, pixelRatio: 1, reduzido: false };

  it('celular tem menos luzes, fogos e confete que o desktop, e o reduzido deixa o mínimo', () => {
    const grande = orcamentoDeParticulas(desktop);
    const celular = orcamentoDeParticulas({ menorLado: 390, pixelRatio: 2, reduzido: false });
    const reduzido = orcamentoDeParticulas({ ...desktop, reduzido: true });
    for (const campo of ['lampadas', 'confete', 'fogosSimultaneos', 'baloes', 'estrelas', 'faiscasDeFesta'] as const) {
      expect(celular[campo]).toBeLessThanOrEqual(grande[campo]);
      expect(reduzido[campo]).toBeLessThan(grande[campo]);
    }
    expect(celular.luzesMoveis).toBeLessThan(grande.luzesMoveis);
    expect(reduzido.luzesMoveis).toBe(1);
  });

  it('nunca zera os campos novos', () => {
    const minimo = orcamentoDeParticulas({ menorLado: 200, pixelRatio: 2, reduzido: true });
    for (const campo of ['lampadas', 'confete', 'luzesMoveis', 'fogosSimultaneos', 'baloes', 'feixes', 'estrelas', 'lanternas', 'faiscasDeFesta'] as const) {
      expect(minimo[campo]).toBeGreaterThan(0);
    }
  });

  it('o Camaru não é marrom nem alaranjado: mesa e luzes puxam para o azul-violeta', () => {
    const { mesa, luzAmbiente, sol, ceu } = AMBIENTES.camaru;
    for (const cor of [mesa, luzAmbiente, sol, ceu]) {
      const [r, , b] = canaisDaCor(cor);
      expect(b).toBeGreaterThan(r);
    }
    expect(EXTRAS_DA_ESTACAO.camaru.onda).not.toBe(EXTRAS_DA_ESTACAO.seco.onda);
  });
});
