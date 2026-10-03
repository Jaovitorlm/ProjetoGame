"""Desenha a ilustracao da casa Previsao do Tempo (casas 7 e 22) sem rostinhos: sol, nuvem de tempestade, chuva, raio e arco-iris.

Uso: python assets/ferramentas/gerar-previsao-do-tempo.py
Grava assets/raw/casas/previsao-do-tempo-v3.png (1024x1536, proporcao das casas). Depois, rode converter-casas.py
(o MAPA-ASSETS.json das casas 7 e 22 aponta para este arquivo).
"""
import math
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

RAIZ = Path(__file__).resolve().parents[2]
SAIDA = RAIZ / 'assets' / 'raw' / 'casas' / 'previsao-do-tempo-v3.png'
ESCALA = 2
L, A = 1024 * ESCALA, 1536 * ESCALA


def e(v: float) -> int:
    return round(v * ESCALA)


def gradiente_vertical(cores: list[tuple[float, tuple[int, int, int]]]) -> Image.Image:
    img = Image.new('RGB', (L, A))
    px = img.load()
    for y in range(A):
        t = y / (A - 1)
        for (t0, c0), (t1, c1) in zip(cores, cores[1:]):
            if t0 <= t <= t1:
                k = (t - t0) / (t1 - t0)
                cor = tuple(round(c0[i] + (c1[i] - c0[i]) * k) for i in range(3))
                break
        for x in range(L):
            px[x, y] = cor
    return img


def camada() -> tuple[Image.Image, ImageDraw.ImageDraw]:
    img = Image.new('RGBA', (L, A), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


def circulo(d: ImageDraw.ImageDraw, cx: float, cy: float, r: float, **kw) -> None:
    d.ellipse((e(cx - r), e(cy - r), e(cx + r), e(cy + r)), **kw)


def nuvem(img: Image.Image, cx: float, cy: float, escala: float, claro: tuple, escuro: tuple, contorno: tuple) -> Image.Image:
    """Nuvem fofa feita de circulos, com contorno, sombra embaixo e brilho em cima."""
    bolas = [(-150, 20, 85), (-70, -40, 105), (40, -70, 120), (140, -20, 100), (200, 40, 70), (0, 40, 105), (-190, 60, 60)]
    base, d = camada()
    for dx, dy, r in bolas:
        circulo(d, cx + dx * escala, cy + dy * escala, (r + 9) * escala, fill=contorno)
    d.rounded_rectangle((e(cx - 220 * escala), e(cy + 20 * escala), e(cx + 250 * escala), e(cy + 145 * escala)), radius=e(60 * escala), fill=contorno)
    miolo, dm = camada()
    for dx, dy, r in bolas:
        circulo(dm, cx + dx * escala, cy + dy * escala, r * escala, fill=claro)
    dm.rounded_rectangle((e(cx - 210 * escala), e(cy + 30 * escala), e(cx + 240 * escala), e(cy + 135 * escala)), radius=e(52 * escala), fill=claro)
    # Sombra na barriga da nuvem: a mesma silhueta deslocada para cima recorta a parte clara.
    sombra = Image.new('RGBA', (L, A), escuro)
    mascara = miolo.getchannel('A')
    deslocada = ImageChops.offset(mascara, 0, -e(48 * escala))
    sombra.putalpha(ImageChops.subtract(mascara, deslocada))
    miolo.alpha_composite(sombra.filter(ImageFilter.GaussianBlur(e(6))))
    base.alpha_composite(miolo)
    return Image.alpha_composite(img, base)


def main() -> None:
    img = gradiente_vertical([(0, (47, 127, 208)), (0.45, (118, 190, 240)), (0.8, (205, 236, 255)), (1, (230, 247, 255))]).convert('RGBA')

    # Arco-iris atras de tudo.
    arco, da = camada()
    cores = [(230, 57, 70), (255, 140, 40), (255, 214, 60), (90, 200, 90), (60, 150, 235), (140, 90, 210)]
    for i, cor in enumerate(cores):
        r = 640 - i * 38
        da.arc((e(720 - r), e(1010 - r), e(720 + r), e(1010 + r)), start=180, end=360, fill=cor + (235,), width=e(40))
    img.alpha_composite(arco.filter(ImageFilter.GaussianBlur(1)))

    # Sol com brilho e raios.
    mascara = Image.new('L', (L, A), 0)
    dmask = ImageDraw.Draw(mascara)
    for r, a in [(430, 45), (360, 70), (300, 100)]:
        dmask.ellipse((e(300 - r), e(410 - r), e(300 + r), e(410 + r)), fill=a)
    sol = Image.new('RGBA', (L, A), (255, 238, 160, 0))
    sol.putalpha(mascara.filter(ImageFilter.GaussianBlur(e(30))))
    raios, dr = camada()
    for k in range(16):
        ang = k * 2 * math.pi / 16
        comprimento = 330 if k % 2 == 0 else 280
        p1 = (300 + math.cos(ang - 0.11) * 215, 410 + math.sin(ang - 0.11) * 215)
        p2 = (300 + math.cos(ang + 0.11) * 215, 410 + math.sin(ang + 0.11) * 215)
        p3 = (300 + math.cos(ang) * comprimento, 410 + math.sin(ang) * comprimento)
        dr.polygon([(e(x), e(y)) for x, y in (p1, p2, p3)], fill=(255, 176, 30, 255), outline=(214, 120, 0, 255))
    sol.alpha_composite(raios)
    disco, dd = camada()
    for i in range(40):
        t = i / 39
        cor = (255, round(244 - 60 * t), round(150 - 110 * t), 255)
        circulo(dd, 300, 410, 200 - 160 * t * 0.0 - i * 4.2, fill=cor)
    circulo(dd, 300, 410, 205, outline=(214, 120, 0, 255), width=e(7))
    sol.alpha_composite(disco)
    img.alpha_composite(sol)

    # Nuvem clara na frente do sol e nuvem de tempestade, maior, no lado direito.
    img = nuvem(img, 400, 560, 0.95, (255, 255, 255, 255), (170, 205, 240, 255), (44, 84, 140, 255))
    img = nuvem(img, 640, 700, 1.12, (150, 166, 196, 255), (88, 102, 138, 255), (36, 48, 82, 255))

    # Chuva e raio embaixo da nuvem escura.
    chuva, dc = camada()
    for linha in range(5):
        for col in range(7):
            x = 480 + col * 70 + (linha % 2) * 34
            y = 880 + linha * 80
            dc.line((e(x), e(y), e(x - 26), e(y + 54)), fill=(58, 140, 240, 255), width=e(14))
            circulo(dc, x, y, 7, fill=(58, 140, 240, 255))
            circulo(dc, x - 26, y + 54, 7, fill=(58, 140, 240, 255))
    img.alpha_composite(chuva)
    raio, dz = camada()
    pontos = [(640, 850), (580, 980), (630, 980), (580, 1110), (710, 945), (658, 945), (710, 850)]
    dz.polygon([(e(x), e(y)) for x, y in pontos], fill=(255, 226, 60, 255), outline=(190, 120, 0, 255))
    dz.line([(e(x), e(y)) for x, y in pontos + [pontos[0]]], fill=(190, 120, 0, 255), width=e(6))
    img.alpha_composite(raio)

    # Colinas verdes no pe da ilustracao (a placa de nome cobre o resto).
    morros, dmo = camada()
    dmo.ellipse((e(-300), e(1210), e(700), e(1700)), fill=(86, 170, 84, 255), outline=(40, 100, 50, 255), width=e(8))
    dmo.ellipse((e(350), e(1250), e(1350), e(1760)), fill=(110, 190, 90, 255), outline=(40, 100, 50, 255), width=e(8))
    img.alpha_composite(morros)

    final = img.convert('RGB').resize((1024, 1536), Image.LANCZOS)
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    final.save(SAIDA)
    print(SAIDA, final.size)


if __name__ == '__main__':
    main()
