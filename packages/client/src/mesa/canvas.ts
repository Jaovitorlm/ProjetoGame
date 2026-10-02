// Ajuda para desenhar em canvas nos aparelhos mais antigos.

/**
 * Retângulo de cantos arredondados no caminho atual (como `ctx.roundRect`). O iPhone com iOS anterior ao 16 não tem
 * `roundRect`: sem esta alternativa, montar a mesa 3D falhava de uma vez.
 */
export function retanguloArredondado(ctx: CanvasRenderingContext2D, x: number, y: number, largura: number, altura: number, raio: number): void {
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, largura, altura, raio);
    return;
  }
  const r = Math.max(0, Math.min(raio, largura / 2, altura / 2));
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + largura, y, x + largura, y + altura, r);
  ctx.arcTo(x + largura, y + altura, x, y + altura, r);
  ctx.arcTo(x, y + altura, x, y, r);
  ctx.arcTo(x, y, x + largura, y, r);
  ctx.closePath();
}
