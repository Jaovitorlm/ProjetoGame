"""Monta a roleta de 5 setores (dia normal, seco, chuvas, aulas, Camaru) para o cartaz da roleta.

Usa a arte original (assets/raw/pecas/roleta.png: aro dourado com lâmpadas, cubo central e 4 quadrantes) e recompõe o
miolo em 5 fatias de 72 graus, com o setor "dia normal" desenhado aqui. O setor 0 fica sob o ponteiro (em cima) e os
seguintes seguem no sentido horário, na mesma ordem de ORDEM_DOS_SETORES (packages/client/src/mesa/roleta.ts).

Uso: python assets/ferramentas/converter-roleta5.py
Saída: packages/client/public/arte/mesa/roleta.webp (768 px, cantos transparentes).
"""
import math
import os
from PIL import Image, ImageDraw, ImageFilter

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ENTRADA = os.path.join(RAIZ, 'assets', 'raw', 'pecas', 'roleta.png')
SAIDA = os.path.join(RAIZ, 'packages', 'client', 'public', 'arte', 'mesa', 'roleta.webp')
ORDEM = ['normal', 'seco', 'chuvas', 'aulas', 'camaru']
# Recorte quadrado da arte original em volta do assunto de cada estação (esquerda, cima, direita, baixo).
QUADRANTES = {
    'seco': (130, 100, 606, 576),
    'chuvas': (650, 100, 1126, 576),
    'camaru': (104, 640, 580, 1116),
    'aulas': (660, 640, 1136, 1116),
}
SUPER = 2  # desenho com suavização


def caixa_do_conteudo(img: Image.Image):
    """Centro e raio da roda: o que não é branco no fundo."""
    rgb = img.convert('RGB')
    claro = rgb.point(lambda v: 255 if v < 245 else 0).convert('L')
    esq, cima, dir_, baixo = claro.getbbox()
    return ((esq + dir_) / 2, (cima + baixo) / 2), (dir_ - esq) / 2


def ilustracao_do_dia_normal(lado: int) -> Image.Image:
    """Céu azul claro, sol sorridente discreto, nuvens brancas e colinas verdes."""
    n = lado * SUPER
    img = Image.new('RGB', (n, n))
    d = ImageDraw.Draw(img)
    for y in range(n):
        t = y / n
        d.line([(0, y), (n, y)], fill=(int(96 + 120 * t), int(176 + 66 * t), int(236 + 14 * t)))
    brilho = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    bd = ImageDraw.Draw(brilho)
    cx, cy, r = n * 0.3, n * 0.3, n * 0.12
    for k in range(6, 0, -1):
        bd.ellipse([cx - r * (1 + k * 0.45), cy - r * (1 + k * 0.45), cx + r * (1 + k * 0.45), cy + r * (1 + k * 0.45)], fill=(255, 238, 150, 28))
    img.paste(brilho, (0, 0), brilho)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 218, 72))
    d.ellipse([cx - r * 0.86, cy - r * 0.86, cx + r * 0.86, cy + r * 0.86], fill=(255, 232, 110))

    def nuvem(x, y, e):
        for dx, dy, rx, ry in ((0, 0, 1.0, 0.6), (-0.8, 0.15, 0.7, 0.45), (0.85, 0.12, 0.75, 0.5), (0.1, -0.35, 0.6, 0.5)):
            d.ellipse([x + (dx - rx) * e, y + (dy - ry) * e, x + (dx + rx) * e, y + (dy + ry) * e], fill=(255, 255, 255))

    nuvem(n * 0.68, n * 0.26, n * 0.11)
    nuvem(n * 0.45, n * 0.44, n * 0.08)
    d.ellipse([-n * 0.3, n * 0.62, n * 0.75, n * 1.5], fill=(112, 196, 92))
    d.ellipse([n * 0.3, n * 0.7, n * 1.4, n * 1.6], fill=(84, 172, 76))
    d.ellipse([-n * 0.1, n * 0.82, n * 0.7, n * 1.5], fill=(70, 156, 66))
    # uma árvore pequena
    d.rectangle([n * 0.69, n * 0.66, n * 0.715, n * 0.76], fill=(120, 82, 46))
    d.ellipse([n * 0.63, n * 0.54, n * 0.775, n * 0.69], fill=(46, 130, 60))
    return img.resize((lado, lado), Image.LANCZOS)


def main() -> None:
    orig = Image.open(ENTRADA).convert('RGB')
    (cx, cy), raio = caixa_do_conteudo(orig)
    tam = orig.width
    interno = raio * 0.885  # as ilustrações vão até aqui; dali para fora é o aro com as lâmpadas
    miolo = Image.new('RGB', (tam, tam), (255, 255, 255))
    fontes = {}
    for nome, caixa in QUADRANTES.items():
        fontes[nome] = orig.crop(caixa).resize((int(interno * 1.3), int(interno * 1.3)), Image.LANCZOS)
    fontes['normal'] = ilustracao_do_dia_normal(int(interno * 1.3))

    fatia = 360 / len(ORDEM)
    for i, nome in enumerate(ORDEM):
        theta = i * fatia
        peca = fontes[nome].convert('RGBA').rotate(-theta, resample=Image.BICUBIC, expand=True)
        px = cx + math.sin(math.radians(theta)) * interno * 0.55
        py = cy - math.cos(math.radians(theta)) * interno * 0.55
        mascara = Image.new('L', (tam, tam), 0)
        ImageDraw.Draw(mascara).pieslice(
            [cx - interno, cy - interno, cx + interno, cy + interno], start=270 + theta - fatia / 2, end=270 + theta + fatia / 2, fill=255,
        )
        camada = Image.new('RGBA', (tam, tam), (0, 0, 0, 0))
        camada.paste(peca, (int(px - peca.width / 2), int(py - peca.height / 2)), peca)
        miolo.paste(camada.convert('RGB'), (0, 0), mascara)

    # divisas douradas entre as fatias e o cubo central da arte original
    ouro = (228, 170, 40)
    d = ImageDraw.Draw(miolo)
    for i in range(len(ORDEM)):
        a = math.radians(i * fatia + fatia / 2)
        d.line([(cx, cy), (cx + math.sin(a) * interno, cy - math.cos(a) * interno)], fill=ouro, width=11)
    cubo = int(raio * 0.085)
    miolo.paste(orig.crop((int(cx - cubo), int(cy - cubo), int(cx + cubo), int(cy + cubo))), (int(cx - cubo), int(cy - cubo)))

    # aro original (lâmpadas e ouro) por cima, só da coroa externa
    coroa = Image.new('L', (tam, tam), 0)
    cd = ImageDraw.Draw(coroa)
    cd.ellipse([cx - raio, cy - raio, cx + raio, cy + raio], fill=255)
    cd.ellipse([cx - interno, cy - interno, cx + interno, cy + interno], fill=0)
    miolo.paste(orig, (0, 0), coroa.filter(ImageFilter.GaussianBlur(1.2)))

    final = miolo.convert('RGBA')
    recorte = Image.new('L', (tam, tam), 0)
    ImageDraw.Draw(recorte).ellipse([cx - raio, cy - raio, cx + raio, cy + raio], fill=255)
    final.putalpha(recorte)
    final = final.crop((int(cx - raio), int(cy - raio), int(cx + raio), int(cy + raio))).resize((768, 768), Image.LANCZOS)
    os.makedirs(os.path.dirname(SAIDA), exist_ok=True)
    final.save(SAIDA, 'WEBP', quality=84, method=6)
    print(SAIDA, final.size, round(os.path.getsize(SAIDA) / 1024), 'KB')


main()
