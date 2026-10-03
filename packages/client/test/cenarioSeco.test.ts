import type { Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { AMBIENTES } from '../src/mesa/estacoes';
import { Recursos } from '../src/mesa/objetos';
import { criarCenarioVerde } from '../src/mesa/clima/cenarioVerde';
import { LADO, PISO, TOPO } from '../src/mesa/geometria';
import { LADO_DA_AREA_ONDULADA, LARGURA_DA_FRENTE, VELOCIDADE_DA_ENCHENTE, alturaDaAgua, balancoDaMesa, cobertura, fatorDeBoia, posicaoDoPeixe } from '../src/mesa/clima/agua';
import { origemDaEnchente, posicaoDaGota } from '../src/mesa/clima/escorrimento';
import { espalhar } from '../src/mesa/clima/espalhar';
import { centroDoRedemoinho, pontoDoRedemoinho } from '../src/mesa/clima/seco';

describe('espalhar', () => {
  const pontos = espalhar(30, 6, 15, 0.9, 7, LADO / 2 + 0.7);

  it('nunca cai dentro do tabuleiro nem fora da coroa', () => {
    for (const p of pontos) {
      expect(Math.max(Math.abs(p.x), Math.abs(p.z))).toBeGreaterThanOrEqual(LADO / 2 + 0.7);
      expect(Math.hypot(p.x, p.z)).toBeLessThanOrEqual(15);
    }
  });

  it('mantém a distância mínima entre os pontos', () => {
    for (const a of pontos) for (const b of pontos) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(0.9);
  });

  it('é determinístico e aceita menos pontos quando não cabe', () => {
    expect(espalhar(30, 6, 15, 0.9, 7, LADO / 2 + 0.7)).toEqual(pontos);
    expect(espalhar(500, 7, 8, 3, 1).length).toBeLessThan(500);
  });

  it('espalha pelos quatro lados da mesa, não só num canto', () => {
    const quadrantes = new Set(pontos.map((p) => `${Math.sign(p.x)}${Math.sign(p.z)}`));
    expect(quadrantes.size).toBe(4);
  });
});

describe('redemoinho de poeira', () => {
  it('sobe em espiral e abre mais perto do topo', () => {
    const raio = (i: number) => {
      const p = pontoDoRedemoinho(i, 80, 0);
      return { r: Math.hypot(p.x, p.z), y: p.y };
    };
    const baixo = raio(0);
    const alto = raio(79);
    expect(alto.y).toBeGreaterThan(baixo.y);
    expect(alto.r).toBeGreaterThan(baixo.r);
  });

  it('o centro anda em volta da mesa, fora do tabuleiro', () => {
    for (let t = 0; t < 200; t += 7) {
      const { x, z } = centroDoRedemoinho(0, t);
      expect(Math.hypot(x, z)).toBeGreaterThan(LADO / 2 + 0.5);
    }
  });
});

describe('água da chuva', () => {
  it('a ondulação respeita a amplitude e some na borda da área de ondas', () => {
    for (let x = -18; x <= 18; x += 3) for (let z = -18; z <= 18; z += 3) expect(Math.abs(alturaDaAgua(x, z, 3.3, 0.1))).toBeLessThanOrEqual(0.1);
    expect(alturaDaAgua(LADO_DA_AREA_ONDULADA / 2, 0, 5, 0.1)).toBe(0);
    expect(alturaDaAgua(0, LADO_DA_AREA_ONDULADA / 2, 5, 0.1)).toBe(0);
  });

  it('o tabuleiro só começa a boiar depois que a água chega nele', () => {
    expect(fatorDeBoia(0.2)).toBe(0);
    expect(fatorDeBoia(1)).toBe(1);
    expect(fatorDeBoia(0.7)).toBeGreaterThan(0);
    expect(balancoDaMesa(2, 0)).toEqual({ y: 0, inclinacaoX: 0, inclinacaoZ: 0 });
    expect(balancoDaMesa(2, 1).y).toBeGreaterThan(0);
  });

  it('os peixes nadam em torno do tabuleiro, fora dele, virados para onde vão', () => {
    for (let i = 0; i < 9; i++) {
      for (let t = 0; t < 60; t += 5) {
        const p = posicaoDoPeixe(i, t);
        expect(Math.hypot(p.x, p.z)).toBeGreaterThan(LADO / 2);
        const depois = posicaoDoPeixe(i, t + 0.05);
        const vx = depois.x - p.x;
        const vz = depois.z - p.z;
        expect(Math.cos(p.giro) * vx - Math.sin(p.giro) * vz).toBeGreaterThan(0);
      }
    }
  });
});

describe('enchente a partir da Rondon', () => {
  const origem = origemDaEnchente();

  it('nasce na borda do tabuleiro em frente à Rondon, do lado de fora', () => {
    expect(Math.max(Math.abs(origem.x), Math.abs(origem.z))).toBeGreaterThanOrEqual(LADO / 2);
    expect(Math.hypot(origem.saidaX, origem.saidaZ)).toBeCloseTo(1);
  });

  it('a água cobre primeiro perto da origem e só depois longe, sem voltar atrás', () => {
    expect(cobertura(0, 0)).toBe(0);
    expect(cobertura(2, 10)).toBeGreaterThan(cobertura(9, 10));
    expect(cobertura(30, 10)).toBe(0);
    for (let raio = 0; raio < 40; raio += 2) expect(cobertura(12, raio + 2)).toBeGreaterThanOrEqual(cobertura(12, raio));
    expect(cobertura(5, 60)).toBe(1);
  });

  it('cobre a mesa toda em poucos segundos, o bastante para dar para notar', () => {
    const metade = LADO_DA_AREA_ONDULADA / 2;
    const maisLonge = Math.max(...[-metade, metade].flatMap((x) => [-metade, metade].map((z) => Math.hypot(x - origem.x, z - origem.z))));
    const segundos = (maisLonge + LARGURA_DA_FRENTE) / VELOCIDADE_DA_ENCHENTE;
    expect(segundos).toBeLessThan(15);
    expect(segundos).toBeGreaterThan(5);
  });

  it('as gotas da cachoeira caem do topo do tabuleiro até a mesa', () => {
    for (let i = 0; i < 22; i++) {
      for (let t = 0; t < 4; t += 0.37) {
        const g = posicaoDaGota(i, t);
        expect(g.altura).toBeLessThanOrEqual(TOPO + 1e-9);
        expect(g.altura).toBeGreaterThanOrEqual(PISO - 1e-9);
        expect(g.afastamento).toBeGreaterThan(0);
      }
    }
  });
});

describe('cenário verde', () => {
  it('só o dia normal e a volta às aulas têm gramado', () => {
    expect(AMBIENTES.normal.gramado).toBe(1);
    expect(AMBIENTES.aulas.gramado).toBe(1);
    expect(AMBIENTES.seco.gramado + AMBIENTES.chuvas.gramado + AMBIENTES.camaru.gramado).toBe(0);
  });

  it('monta árvores, arbustos, canteiros, postes e bancos fora do tabuleiro, com um desenho por tipo', () => {
    const rec = new Recursos();
    const grupo = criarCenarioVerde(rec, { arvores: 12, arbustos: 8, canteiros: 8, postes: 3, bancos: 3, semente: 5 });
    expect(grupo.children.length).toBeGreaterThan(20);
    for (const m of grupo.children) expect(Math.max(Math.abs(m.position.x), Math.abs(m.position.z))).toBeGreaterThanOrEqual(LADO / 2);
    // Muitas cópias compartilham poucas geometrias: nada de uma geometria por árvore.
    expect(new Set(grupo.children.map((m) => (m as Mesh).geometry)).size).toBeLessThanOrEqual(8);
    rec.dispose();
  });
});
