// Texturas desenhadas em canvas (arte provisória): casas do tabuleiro, centro, selos e faces dos dados.
import { CanvasTexture, SRGBColorSpace } from 'three';
import { GRUPOS, formatarReais, type Casa } from '@bi/shared';
import { CANTO, LARGURA_CASA } from './geometria';
import { ehCanto, medidasDaPlaca } from './arteCasas';
import { gerarTerraRachada } from './clima/terraRachada';
import { retanguloArredondado } from './canvas';

const LADO_DA_TERRA = 512;
const TINTA = '#2a2620';
const PAPEL = '#f7f0dc';
/** Altura da ilustração (sem faixa de grupo) em relação ao espaço acima da placa: acima de 1, o céu sai um pouco por cima e o pé da arte aparece inteiro. */
const ARTE_SOBRE_A_PLACA = 1.12;

function criarCanvas(largura: number, altura: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível para desenhar as texturas da mesa.');
  return { canvas, ctx };
}

function textura(canvas: HTMLCanvasElement, anisotropia: number): CanvasTexture {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = anisotropia;
  return t;
}

/** Quebra o texto em linhas que cabem em `largura`. */
function quebrar(ctx: CanvasRenderingContext2D, texto: string, largura: number): string[] {
  const linhas: string[] = [];
  let atual = '';
  for (const palavra of texto.split(' ')) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (ctx.measureText(tentativa).width > largura && atual) {
      linhas.push(atual);
      atual = palavra;
    } else {
      atual = tentativa;
    }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

/** Escreve o nome encolhendo a fonte até caber em `maxLinhas`. Devolve o y logo abaixo do texto. */
function escreverNome(
  ctx: CanvasRenderingContext2D, nome: string, cx: number, y: number, largura: number, maxLinhas: number, tamanho: number, peso = 700,
): number {
  let t = tamanho;
  let linhas: string[] = [];
  for (; t >= 14; t -= 2) {
    ctx.font = `${peso} ${t}px Figtree, sans-serif`;
    linhas = quebrar(ctx, nome, largura);
    if (linhas.length <= maxLinhas) break;
  }
  linhas.forEach((l, i) => ctx.fillText(l, cx, y + i * t * 1.1));
  return y + linhas.length * t * 1.1;
}

function subtitulo(c: Casa): string {
  switch (c.tipo) {
    case 'inicio': return `receba ${formatarReais(c.valor ?? 0)}`;
    case 'cadeia': return 'só visitando';
    case 'parada_livre': return 'parada livre';
    case 'va_para_cadeia': return 'sem passar pelo Marco Zero';
    case 'imposto': return `pague ${formatarReais(c.valor ?? 0)}`;
    case 'receba': return `receba ${formatarReais(c.valor ?? 0)}`;
    case 'previsao_tempo': return 'gire a roleta';
    case 'sorte_reves': return '';
    default: return c.preco ? formatarReais(c.preco) : '';
  }
}

export function texturaDaCasa(c: Casa, anisotropia: number): CanvasTexture {
  const canto = c.pos % 10 === 0;
  const cw = canto ? 260 : 160;
  const ch = canto ? 260 : Math.round((160 * CANTO) / LARGURA_CASA);
  const { canvas, ctx } = criarCanvas(cw, ch);
  ctx.fillStyle = PAPEL;
  ctx.fillRect(0, 0, cw, ch);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = TINTA;
  const icone = c.icone ?? '';
  const sub = subtitulo(c);

  if (canto) {
    const fim = escreverNome(ctx, c.nome.toUpperCase(), cw / 2, 26, cw - 30, 3, 32, 800);
    ctx.font = '78px sans-serif';
    ctx.fillText(icone, cw / 2, Math.max(fim + 6, 112));
    ctx.font = '600 21px Figtree, sans-serif';
    ctx.fillText(sub, cw / 2, ch - 40);
  } else if (c.tipo === 'sorte_reves') {
    ctx.fillStyle = '#f0892f';
    ctx.font = '800 124px "Baloo 2", sans-serif';
    ctx.fillText('?', cw / 2, 40);
    ctx.fillStyle = TINTA;
    escreverNome(ctx, c.nome, cw / 2, 190, cw - 16, 2, 22);
  } else {
    let y = 16;
    if (c.grupo) {
      ctx.fillStyle = GRUPOS[c.grupo].cor;
      ctx.fillRect(0, 0, cw, ch * 0.2);
      ctx.fillStyle = TINTA;
      ctx.fillRect(0, ch * 0.2, cw, 3);
      y = ch * 0.2 + 14;
    }
    const fim = escreverNome(ctx, c.nome, cw / 2, y, cw - 16, 4, 23);
    if (icone && !c.grupo) {
      ctx.font = '54px sans-serif';
      ctx.fillText(icone, cw / 2, fim + 8);
    }
    ctx.font = '700 22px Figtree, sans-serif';
    ctx.fillText(sub, cw / 2, ch - 36);
  }
  ctx.strokeStyle = TINTA;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, cw - 4, ch - 4);
  return textura(canvas, anisotropia);
}

/**
 * Casa com a ilustração do lugar: faixa da cor do grupo (só propriedades), arte no meio e uma placa de
 * papel com nome e rótulo do lado de fora (a arte sozinha não se lê em tamanho de celular).
 * Serve também para cantos (quadrados) e casas sem compra (IPTU, cartas, roleta, Camaru).
 */
export function texturaDaCasaComArte(c: Casa, imagem: CanvasImageSource, anisotropia: number): CanvasTexture {
  const { largura: cw, altura: ch, faixa, placa } = medidasDaPlaca(c);
  const canto = ehCanto(c.pos);
  const { canvas, ctx } = criarCanvas(cw, ch);
  ctx.fillStyle = PAPEL;
  ctx.fillRect(0, 0, cw, ch);
  const alturaDaArte = ch - faixa;
  if (faixa === 0) {
    // Sem faixa de grupo, a placa de nome cobria o pé da ilustração: a arte sobe até acabar logo acima da placa
    // (um pouco mais baixa que a casa, o que corta só um pedaço do céu em cima).
    const visivel = ch - placa;
    const altura = visivel * ARTE_SOBRE_A_PLACA;
    ctx.drawImage(imagem, 0, visivel - altura, cw, altura);
  } else {
    ctx.drawImage(imagem, 0, faixa, cw, alturaDaArte);
  }
  if (faixa > 0 && c.grupo) {
    ctx.fillStyle = GRUPOS[c.grupo].cor;
    ctx.fillRect(0, 0, cw, faixa);
    ctx.fillStyle = TINTA;
    ctx.fillRect(0, faixa, cw, 3);
  }
  ctx.fillStyle = 'rgba(247, 240, 220, .93)';
  ctx.fillRect(0, ch - placa, cw, placa);
  ctx.fillStyle = TINTA;
  ctx.fillRect(0, ch - placa, cw, 3);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const sub = subtitulo(c);
  const tamanho = canto ? 34 : 36;
  const nome = canto ? c.nome.toUpperCase() : c.nome;
  const fim = escreverNome(ctx, nome, cw / 2, ch - placa + 10, cw - 20, sub ? 3 : 2, tamanho, canto ? 800 : 700);
  ctx.font = `800 ${canto ? 28 : 36}px Figtree, sans-serif`;
  if (sub) ctx.fillText(sub, cw / 2, Math.min(fim + 4, ch - (canto ? 38 : 46)));
  ctx.strokeStyle = TINTA;
  ctx.lineWidth = 5;
  ctx.strokeRect(2.5, 2.5, cw - 5, ch - 5);
  return textura(canvas, anisotropia);
}

function tituloDoCentro(ctx: CanvasRenderingContext2D, comPlaca: boolean): void {
  ctx.save();
  ctx.translate(512, 512);
  ctx.rotate(-Math.PI / 4);
  if (comPlaca) {
    // Sobre a ilustração o título se perde entre as árvores: uma placa de papel devolve o contraste.
    ctx.fillStyle = 'rgba(247, 240, 220, .9)';
    ctx.strokeStyle = TINTA;
    ctx.lineWidth = 6;
    ctx.beginPath();
    retanguloArredondado(ctx, -440, -150, 880, 330, 36);
    ctx.fill();
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = TINTA;
  ctx.font = '800 66px "Baloo 2", sans-serif';
  ctx.fillText('BANCO IMOBILIÁRIO', 0, -80);
  ctx.fillStyle = '#c8392b';
  ctx.font = '800 132px "Baloo 2", sans-serif';
  ctx.fillText('UBERLÂNDIA', 0, 30);
  ctx.fillStyle = '#5b544a';
  ctx.font = '600 34px Figtree, sans-serif';
  ctx.fillText('emitido pelo Banco do Triângulo', 0, 120);
  ctx.restore();
}

function desenharCentro(ctx: CanvasRenderingContext2D, comPlaca: boolean): void {
  tituloDoCentro(ctx, comPlaca);
}

export function texturaDoCentro(anisotropia: number): CanvasTexture {
  const { canvas, ctx } = criarCanvas(1024, 1024);
  ctx.fillStyle = '#e9dfc2';
  ctx.fillRect(0, 0, 1024, 1024);
  desenharCentro(ctx, false);
  return textura(canvas, anisotropia);
}

/** A ilustração do centro vem sem textos nem montes de cartas: o título é desenhado por cima, como no provisório (os montes de cartas são 3D, em baralhos.ts). */
export function texturaDoCentroComArte(imagem: CanvasImageSource, anisotropia: number): CanvasTexture {
  const { canvas, ctx } = criarCanvas(1024, 1024);
  ctx.drawImage(imagem, 0, 0, 1024, 1024);
  desenharCentro(ctx, true);
  return textura(canvas, anisotropia);
}

export function texturaDoSelo(texto: string, cor: string): CanvasTexture {
  const { canvas, ctx } = criarCanvas(192, 96);
  ctx.fillStyle = cor;
  ctx.beginPath();
  retanguloArredondado(ctx, 8, 8, 176, 80, 38);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = '800 50px "Baloo 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texto, 96, 54);
  return textura(canvas, 1);
}

export function texturaDaHipoteca(): CanvasTexture {
  const { canvas, ctx } = criarCanvas(160, 258);
  ctx.fillStyle = 'rgba(20, 22, 28, .62)';
  ctx.fillRect(0, 0, 160, 258);
  ctx.translate(80, 129);
  ctx.rotate(-Math.PI / 2.8);
  ctx.fillStyle = '#ffd9d6';
  ctx.font = '800 30px "Baloo 2", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HIPOTECADA', 0, 0);
  return textura(canvas, 1);
}

/** Face de dado com pontinhos (valores de 1 a 6). */
export function texturaDaFace(valor: number): CanvasTexture {
  const { canvas, ctx } = criarCanvas(128, 128);
  ctx.fillStyle = '#fbf5e6';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#24211c';
  const lugares: Record<number, [number, number][]> = {
    1: [[0, 0]],
    2: [[-1, -1], [1, 1]],
    3: [[-1, -1], [0, 0], [1, 1]],
    4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
    6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
  };
  for (const [dx, dy] of lugares[valor] ?? []) {
    ctx.beginPath();
    ctx.arc(64 + dx * 32, 64 + dy * 32, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  return textura(canvas, 1);
}

/** Terra rachada do tempo seco (placas de barro e rachaduras); se repete sem emenda. */
export function texturaDoChao(): CanvasTexture {
  const { canvas, ctx } = criarCanvas(LADO_DA_TERRA, LADO_DA_TERRA);
  const imagem = ctx.createImageData(LADO_DA_TERRA, LADO_DA_TERRA);
  imagem.data.set(gerarTerraRachada(LADO_DA_TERRA));
  ctx.putImageData(imagem, 0, 0);
  return textura(canvas, 8);
}

/**
 * Gramado do dia normal e da volta às aulas: manchas claras e escuras de verde e muitos tufinhos de capim, em cima da cor
 * base da mesa. Sem emenda: tudo que passa da borda reaparece do outro lado.
 */
export function texturaDoGramado(): CanvasTexture {
  const lado = 512;
  const { canvas, ctx } = criarCanvas(lado, lado);
  let semente = 20261003;
  const sorteio = () => {
    semente = (semente * 1664525 + 1013904223) % 4294967296;
    return semente / 4294967296;
  };
  const repetido = (x: number, y: number, desenhar: (px: number, py: number) => void) => {
    for (const dx of [-lado, 0, lado]) for (const dy of [-lado, 0, lado]) desenhar(x + dx, y + dy);
  };
  ctx.clearRect(0, 0, lado, lado);
  // Manchas largas, suaves, mais claras (sol) e mais escuras (sombra).
  for (let i = 0; i < 46; i++) {
    const x = sorteio() * lado;
    const y = sorteio() * lado;
    const r = 30 + sorteio() * 70;
    const clara = sorteio() > 0.5;
    repetido(x, y, (px, py) => {
      const g = ctx.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, clara ? 'rgba(170, 220, 110, .42)' : 'rgba(20, 70, 30, .38)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - r, py - r, r * 2, r * 2);
    });
  }
  // Tufos de capim: três a cinco lâminas curtas saindo do mesmo ponto.
  ctx.lineCap = 'round';
  for (let i = 0; i < 1500; i++) {
    const x = sorteio() * lado;
    const y = sorteio() * lado;
    const lamina = 3 + Math.floor(sorteio() * 3);
    const claro = sorteio() > 0.45;
    repetido(x, y, (px, py) => {
      for (let k = 0; k < lamina; k++) {
        const inclina = (k - (lamina - 1) / 2) * 0.45 + (sorteio() - 0.5) * 0.2;
        const alto = 7 + sorteio() * 9;
        ctx.strokeStyle = claro ? `rgba(${150 + sorteio() * 50}, ${210 + sorteio() * 30}, 90, .75)` : `rgba(30, ${90 + sorteio() * 40}, 40, .7)`;
        ctx.lineWidth = 1.4 + sorteio();
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.sin(inclina) * alto, py - Math.cos(inclina) * alto);
        ctx.stroke();
      }
    });
  }
  return textura(canvas, 8);
}
