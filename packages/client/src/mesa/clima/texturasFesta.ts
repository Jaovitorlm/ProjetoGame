// Texturas desenhadas em canvas para a festa do Camaru (placa, contorno das casas, feixe de luz, lua). Só rodam no navegador.
import { CanvasTexture, SRGBColorSpace } from 'three';
import { retanguloArredondado } from '../canvas';

const FONTE = '"Baloo 2", sans-serif';

function desenhar(largura: number, altura: number, pintar: (ctx: CanvasRenderingContext2D) => void, cor = true): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível para desenhar as texturas da festa.');
  pintar(ctx);
  const t = new CanvasTexture(canvas);
  if (cor) t.colorSpace = SRGBColorSpace;
  return t;
}

/** Placa luminosa da casa do Camaru: "FESTA!" e o valor, com lâmpadas em volta. */
export function texturaDaPlacaDeFesta(titulo: string, valor: string): CanvasTexture {
  return desenhar(512, 256, (ctx) => {
    const fundo = ctx.createLinearGradient(0, 0, 0, 256);
    fundo.addColorStop(0, '#3a1170');
    fundo.addColorStop(1, '#14083a');
    ctx.fillStyle = fundo;
    ctx.beginPath();
    retanguloArredondado(ctx, 6, 6, 500, 244, 34);
    ctx.fill();
    ctx.strokeStyle = '#ffd60a';
    ctx.lineWidth = 8;
    ctx.stroke();
    const cores = ['#ff3d9a', '#2ee6ff', '#ffb02e', '#62ff8a'];
    for (let i = 0; i < 26; i++) {
      const u = i / 26;
      const lado = Math.floor(u * 4);
      const f = (u * 4) % 1;
      const x = lado === 0 ? 30 + f * 452 : lado === 2 ? 482 - f * 452 : lado === 1 ? 482 : 30;
      const y = lado === 1 ? 30 + f * 196 : lado === 3 ? 226 - f * 196 : lado === 0 ? 30 : 226;
      ctx.fillStyle = cores[i % cores.length];
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = `800 108px ${FONTE}`;
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#7a1a8a';
    ctx.strokeText(titulo, 256, 100);
    const letras = ctx.createLinearGradient(0, 50, 0, 150);
    letras.addColorStop(0, '#fff3a0');
    letras.addColorStop(1, '#ff4fa8');
    ctx.fillStyle = letras;
    ctx.fillText(titulo, 256, 100);
    ctx.font = `800 82px ${FONTE}`;
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#2b1a05';
    ctx.strokeText(valor, 256, 196);
    ctx.fillStyle = '#ffd60a';
    ctx.fillText(valor, 256, 196);
  });
}

/** Contorno luminoso de uma casa (branco, a cor vem do material). Proporção da casa: 0,9 por 1,45. */
export function texturaDoContornoDaCasa(): CanvasTexture {
  return desenhar(128, 208, (ctx) => {
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    ctx.beginPath();
    retanguloArredondado(ctx, 14, 14, 100, 180, 10);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.shadowColor = '#fff';
    for (const [largura, brilho] of [[5, 16], [4, 8]] as const) {
      ctx.lineWidth = largura;
      ctx.shadowBlur = brilho;
      ctx.beginPath();
      retanguloArredondado(ctx, 14, 14, 100, 180, 10);
      ctx.stroke();
    }
  });
}

/** Máscara de transparência de um feixe cônico: forte no vértice e some até a base. */
export function texturaDoFeixe(): CanvasTexture {
  return desenhar(
    4,
    128,
    (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, 'rgb(255,255,255)');
      g.addColorStop(0.5, 'rgb(110,110,110)');
      g.addColorStop(1, 'rgb(0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 4, 128);
    },
    false,
  );
}

/** Lua cheia com manchas suaves. */
export function texturaDaLua(): CanvasTexture {
  return desenhar(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,250,225,1)');
    g.addColorStop(0.42, 'rgba(255,248,220,1)');
    g.addColorStop(0.5, 'rgba(255,244,210,.5)');
    g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(200,190,160,.35)';
    for (const [x, y, r] of [[50, 52, 9], [74, 70, 12], [60, 80, 6], [78, 48, 5]] as const) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}
