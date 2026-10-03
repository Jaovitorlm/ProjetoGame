// Texturas desenhadas em canvas para o clima da chuva (faixa, selos, halo e ondas). Só rodam no navegador.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

const FONTE = '"Baloo 2", sans-serif';

function canvasEContexto(largura: number, altura: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível para desenhar as texturas do clima.');
  return { canvas, ctx };
}

function comoTextura(canvas: HTMLCanvasElement): CanvasTexture {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Texto que encolhe até caber em `largura`. */
function escrever(ctx: CanvasRenderingContext2D, texto: string, x: number, y: number, tamanho: number, largura: number): void {
  let fonte = tamanho;
  ctx.font = `800 ${fonte}px ${FONTE}`;
  while (ctx.measureText(texto).width > largura && fonte > 12) {
    fonte -= 2;
    ctx.font = `800 ${fonte}px ${FONTE}`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texto, x, y);
}

/** Faixa de sinalização: amarelo e preto, listras diagonais em cima e embaixo. */
export function texturaDaFaixa(texto: string): CanvasTexture {
  const { canvas, ctx } = canvasEContexto(512, 176);
  ctx.fillStyle = '#ffd400';
  ctx.fillRect(0, 0, 512, 176);
  for (const faixaY of [0, 140]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, faixaY, 512, 36);
    ctx.clip();
    ctx.fillStyle = '#16140f';
    for (let x = -60; x < 560; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, faixaY + 36);
      ctx.lineTo(x + 24, faixaY + 36);
      ctx.lineTo(x + 24 + 36, faixaY);
      ctx.lineTo(x + 36, faixaY);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.strokeStyle = '#16140f';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 168);
  ctx.fillStyle = '#16140f';
  escrever(ctx, texto, 256, 92, 96, 440);
  return comoTextura(canvas);
}

/** Brilho redondo que some nas bordas (a cor vem do material do sprite). */
export function texturaDoHalo(): CanvasTexture {
  const { canvas, ctx } = canvasEContexto(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return comoTextura(canvas);
}

/** Ondas de luz que se repetem sem emendas (frequências inteiras), para deslizar sobre a lâmina de água. */
export function texturaDeOndas(): CanvasTexture {
  const lado = 128;
  const { canvas, ctx } = canvasEContexto(lado, lado);
  const imagem = ctx.createImageData(lado, lado);
  const dados = imagem.data;
  const dois = Math.PI * 2;
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const u = x / lado;
      const v = y / lado;
      const soma = Math.sin(dois * (2 * u + 1 * v)) + Math.sin(dois * (1 * u - 3 * v)) + Math.sin(dois * (3 * u + 2 * v));
      const brilho = Math.max(0, (soma - 0.9) / 2.1);
      const k = (y * lado + x) * 4;
      dados[k] = 150 + brilho * 105;
      dados[k + 1] = 190 + brilho * 65;
      dados[k + 2] = 235 + brilho * 20;
      dados[k + 3] = 255;
    }
  }
  ctx.putImageData(imagem, 0, 0);
  const t = comoTextura(canvas);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(7, 7);
  return t;
}

/** Filetes de água escorrendo: riscas verticais claras de larguras e brilhos diferentes, que emendam em cima e embaixo. */
export function texturaDeEscorrimento(): CanvasTexture {
  const largura = 128;
  const altura = 256;
  const { canvas, ctx } = canvasEContexto(largura, altura);
  ctx.fillStyle = 'rgb(150, 200, 245)';
  ctx.fillRect(0, 0, largura, altura);
  // Sorteio fixo (conta simples) para a textura ser sempre a mesma.
  let semente = 7;
  const sorteio = () => {
    semente = (semente * 16807) % 2147483647;
    return semente / 2147483647;
  };
  for (let i = 0; i < 26; i++) {
    const x = sorteio() * largura;
    const w = 2 + sorteio() * 6;
    const y0 = sorteio() * altura;
    const h = 50 + sorteio() * 150;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + sorteio() * 0.55})`;
    // Desenha duas vezes deslocado de uma altura para a risca que sai embaixo voltar a entrar em cima.
    for (const volta of [0, altura]) ctx.fillRect(x, y0 - volta, w, h);
  }
  const t = comoTextura(canvas);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  return t;
}
