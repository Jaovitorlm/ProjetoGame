// Molduras e cores da carta desenhadas em SVG. O "escurecer sites" do Chrome do Android escurece cores de fundo, borda,
// gradiente e sombra de CSS (o amarelo vira marrom), mas deixa intactas as imagens de fundo e o texto claro.
// Por isso tudo que é cor "de verdade" da carta (borda dourada, faixa do grupo) vai como imagem SVG.

function dataUri(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}")`;
}

const OURO_CLARO = '#f7d97e';
const OURO = '#d9b25c';
const OURO_ESCURO = '#8b5e17';

function canto(x: number, y: number, sx: number, sy: number): string {
  // Arco e losango nos cantos: o enfeite que lembra uma carta de baralho antiga.
  return `<g transform="translate(${x} ${y}) scale(${sx} ${sy})" fill="none" stroke="${OURO}" stroke-linecap="round">
    <path d="M0 96 Q0 0 96 0" stroke-width="7"/>
    <path d="M0 62 Q0 22 40 22 M22 0 Q22 40 62 40" stroke-width="3.5" stroke-opacity=".7"/>
    <rect x="-9" y="-9" width="18" height="18" transform="rotate(45)" fill="${OURO_CLARO}" stroke="none"/>
  </g>`;
}

/** Corpo da carta: dourado por fora, couro escuro por dentro, fio interno e enfeites nos cantos (proporção 1060 x 1484). */
export const MOLDURA_DA_CARTA = dataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1060 1484" preserveAspectRatio="none">
  <defs>
    <linearGradient id="o" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${OURO_CLARO}"/><stop offset=".4" stop-color="${OURO_ESCURO}"/>
      <stop offset=".62" stop-color="${OURO_CLARO}"/><stop offset="1" stop-color="${OURO_ESCURO}"/>
    </linearGradient>
    <linearGradient id="f" x1="0" y1="0" x2=".35" y2="1">
      <stop offset="0" stop-color="#33291b"/><stop offset=".55" stop-color="#1b1610"/><stop offset="1" stop-color="#110d09"/>
    </linearGradient>
    <radialGradient id="g" cx=".5" cy="0" r=".95">
      <stop offset="0" stop-color="#ffd878" stop-opacity=".2"/><stop offset="1" stop-color="#ffd878" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect x="3" y="3" width="1054" height="1478" rx="66" fill="url(#o)"/>
  <rect x="26" y="26" width="1008" height="1432" rx="46" fill="url(#f)"/>
  <rect x="26" y="26" width="1008" height="1432" rx="46" fill="url(#g)"/>
  <rect x="54" y="54" width="952" height="1376" rx="30" fill="none" stroke="${OURO}" stroke-opacity=".6" stroke-width="3"/>
  ${canto(54, 54, 1, 1)}${canto(1006, 54, -1, 1)}${canto(54, 1430, 1, -1)}${canto(1006, 1430, -1, -1)}
</svg>`);

/** Fio dourado em volta da foto (sem preenchimento: a foto aparece por baixo). */
export const MOLDURA_DA_FOTO = dataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
  <rect x="1" y="1" width="98" height="98" rx="6" fill="none" stroke="${OURO}" stroke-width="2.4" vector-effect="non-scaling-stroke"/>
  <rect x="3.6" y="3.6" width="92.8" height="92.8" rx="4" fill="none" stroke="#fff3c9" stroke-opacity=".28" stroke-width="1" vector-effect="non-scaling-stroke"/>
</svg>`);

/** Luminância relativa de uma cor "#rrggbb" (0 = preto, 1 = branco). */
export function luminancia(cor: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** A partir daqui a cor de fundo de CSS é escurecida pelo navegador, então a cor vai como imagem. */
const LUMINANCIA_CLARA = 0.3;

/**
 * Cor de uma cor só como imagem de fundo, para as cores claras (o amarelo de CSS viraria marrom). As escuras ficam
 * por conta da `background-color` de CSS (que o navegador deixa quieta) e daqui sai `none`: uma imagem escura seria clareada.
 */
export function fundoDeCor(cor: string): string {
  if (luminancia(cor) < LUMINANCIA_CLARA) return 'none';
  return dataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" preserveAspectRatio="none"><rect width="10" height="10" fill="${cor}"/></svg>`);
}

export function fundoDePonto(cor: string): string {
  if (luminancia(cor) < LUMINANCIA_CLARA) return 'none';
  return dataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="${cor}"/></svg>`);
}

/** Aro dourado do selo do preço, sem preenchimento: o miolo escuro vem do CSS (uma imagem escura inteira seria clareada pelo navegador). */
export const SELO_DO_PRECO = dataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
  <rect x="2" y="2" width="96" height="96" rx="48" fill="none" stroke="${OURO}" stroke-width="5" vector-effect="non-scaling-stroke"/>
  <rect x="9" y="9" width="82" height="82" rx="41" fill="none" stroke="#fff3c9" stroke-opacity=".3" stroke-width="2" vector-effect="non-scaling-stroke"/>
</svg>`);
