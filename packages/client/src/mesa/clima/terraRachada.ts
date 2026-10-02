// Terra rachada do tempo seco: placas de barro seco separadas por rachaduras (diagrama de Voronoi que se repete sem emenda),
// com tom diferente em cada placa, borda levantada e escurecida nas rachaduras e grãos. Sem WebGL nem canvas: devolve os pixels.

/** Gerador pseudoaleatório simples (repetível: a mesma semente dá a mesma terra). */
function sorteador(semente: number): () => number {
  let s = semente >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Ruído por pixel, repetível, entre 0 e 1. */
function ruido(x: number, y: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const ESCURA: [number, number, number] = [112, 70, 38];
const CLARA: [number, number, number] = [182, 130, 76];
const FUNDO_DA_RACHADURA: [number, number, number] = [26, 13, 5];

function misturar(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface Semente {
  x: number;
  y: number;
  /** Tom da placa, de 0 (escura) a 1 (clara). */
  tom: number;
}

/**
 * RGBA de uma textura quadrada de `lado` pixels com `grade` x `grade` placas. As bordas se repetem sem emenda,
 * então a textura pode ser ladrilhada no chão inteiro.
 */
export function gerarTerraRachada(lado = 512, grade = 8, semente = 7): Uint8ClampedArray {
  const sorteio = sorteador(semente);
  const celula = lado / grade;
  const pontos: Semente[] = [];
  for (let gy = 0; gy < grade; gy++) {
    for (let gx = 0; gx < grade; gx++) {
      pontos.push({ x: (gx + 0.12 + 0.76 * sorteio()) * celula, y: (gy + 0.12 + 0.76 * sorteio()) * celula, tom: sorteio() });
    }
  }
  const pixels = new Uint8ClampedArray(lado * lado * 4);
  for (let py = 0; py < lado; py++) {
    const gy0 = Math.floor(py / celula);
    for (let px = 0; px < lado; px++) {
      const gx0 = Math.floor(px / celula);
      let d1 = Infinity;
      let d2 = Infinity;
      let mais: Semente = pontos[0];
      // Só as 9 placas vizinhas podem ser as mais próximas; a volta pelas bordas faz a textura se repetir.
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const gx = (((gx0 + dx) % grade) + grade) % grade;
          const gy = (((gy0 + dy) % grade) + grade) % grade;
          const p = pontos[gy * grade + gx];
          const ox = p.x + (gx0 + dx - gx) * celula;
          const oy = p.y + (gy0 + dy - gy) * celula;
          const d = Math.hypot(px - ox, py - oy);
          if (d < d1) {
            d2 = d1;
            d1 = d;
            mais = p;
          } else if (d < d2) {
            d2 = d;
          }
        }
      }
      const borda = d2 - d1;
      // A rachadura é mais larga em uns pontos que em outros.
      const largura = 2.6 + 2.4 * ruido(px >> 4, py >> 4);
      const grao = ruido(px, py);
      let r = misturar(ESCURA[0], CLARA[0], mais.tom);
      let g = misturar(ESCURA[1], CLARA[1], mais.tom);
      let b = misturar(ESCURA[2], CLARA[2], mais.tom);
      // O centro da placa é um pouco mais claro, e a borda levanta e escurece perto da rachadura.
      const centro = Math.max(0, 1 - d1 / celula);
      const luz = 0.9 + 0.2 * centro + (grao - 0.5) * 0.16;
      r *= luz;
      g *= luz;
      b *= luz;
      if (borda < largura * 2.4) {
        const quina = Math.min(1, borda / (largura * 2.4));
        const sombra = 0.62 + 0.38 * quina;
        r *= sombra;
        g *= sombra;
        b *= sombra;
        // Fio de luz na beira da placa, do lado de fora da sombra.
        const fio = Math.max(0, 1 - Math.abs(borda - largura * 1.5) / (largura * 0.5));
        r += 22 * fio;
        g += 16 * fio;
        b += 9 * fio;
      }
      if (borda < largura) {
        const fundo = 1 - borda / largura;
        r = misturar(r, FUNDO_DA_RACHADURA[0], 0.35 + 0.65 * fundo);
        g = misturar(g, FUNDO_DA_RACHADURA[1], 0.35 + 0.65 * fundo);
        b = misturar(b, FUNDO_DA_RACHADURA[2], 0.35 + 0.65 * fundo);
      }
      // Pedrinhas claras e buraquinhos espalhados.
      if (grao > 0.9985) {
        r += 50;
        g += 40;
        b += 28;
      } else if (grao < 0.0012) {
        r *= 0.45;
        g *= 0.45;
        b *= 0.45;
      }
      const i = (py * lado + px) * 4;
      pixels[i] = r;
      pixels[i + 1] = g;
      pixels[i + 2] = b;
      pixels[i + 3] = 255;
    }
  }
  return pixels;
}
