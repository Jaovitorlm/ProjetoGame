"""Converte ilustracoes em figuras de papelao (recorte com contorno branco) em WebP com transparencia.

Uso: python assets/ferramentas/converter-figuras.py
Peoes: le assets/raw/peoes/ (fundo cinza liso) e grava packages/client/public/arte/peoes/<peao>.webp.
Cenario: le assets/raw/estacoes/ e grava packages/client/public/arte/cenario/<nome>.webp.
Os nomes dos peoes sao os de Peao em packages/shared/src/tipos.ts; mesa/modelos.ts lista os que existem.
"""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

RAIZ = Path(__file__).resolve().parents[2]
ORIGEM = RAIZ / 'assets' / 'raw' / 'peoes'
ORIGEM_DO_CENARIO = RAIZ / 'assets' / 'raw' / 'estacoes'
ARTE = RAIZ / 'packages' / 'client' / 'public' / 'arte'

ARQUIVOS = {
    'periquito': 'periquito-referencia-v2.png',
    'alexandre_pires': 'alexandre-pires-referencia.png',
    'grande_otelo': 'grande-otelo-referencia.png',
    'victor_leo': 'victor-e-leo-referencia.png',
    'viola': 'viola-caipira-referencia.png',
}
# Caricaturas ja recortadas (PNG com transparencia, vindas do ChatGPT): usam o canal alfa em vez do fundo cinza.
ARQUIVOS_RECORTADOS = {
    'joao': 'joao-referencia.png',
    'esposa': 'esposa-referencia.png',
    'amiga_esquerda': 'amiga-esquerda-referencia.png',
    'amigo_centro': 'amigo-centro-referencia.png',
    'amigo_segundo': 'amigo-segundo-referencia.png',
}
LIMIAR_ALFA = 100
CENARIO = {
    'palco': 'palco-sertanejo-referencia.png',
    'boi': 'boi-rodeio-referencia.png',
    'onibus': 'onibus-sit-referencia.png',
    'estudante': 'estudante-referencia-v4.png',
    'matinho': 'matinho-seco-referencia.png',
}
LADO_DE_TRABALHO = 700
ALTURA_FINAL = 512
TOLERANCIA_DO_FUNDO = 26
# A dupla tem sombra no chao entre os dois: precisa de mais tolerancia para sair junto com o fundo.
TOLERANCIA_POR_PEAO = {'victor_leo': 48}
CONTORNO = 7
MARCA = (255, 0, 255)


def recortar(origem: Path, arquivo: str, tolerancia: int) -> Image.Image:
    img = Image.open(origem / arquivo).convert('RGB')
    img.thumbnail((LADO_DE_TRABALHO, LADO_DE_TRABALHO), Image.LANCZOS)
    w, h = img.size
    # O fundo e cinza liso: pinta de magenta tudo que e parecido com ele e liga a borda da imagem.
    sementes = [(x, 0) for x in range(0, w, 20)] + [(x, h - 1) for x in range(0, w, 20)]
    sementes += [(0, y) for y in range(0, h, 20)] + [(w - 1, y) for y in range(0, h, 20)]
    for ponto in sementes:
        if img.getpixel(ponto) != MARCA:
            ImageDraw.floodfill(img, ponto, MARCA, thresh=tolerancia)
    fundo = img.point(lambda v: 0).convert('L')
    px_img, px_fundo = img.load(), fundo.load()
    for y in range(h):
        for x in range(w):
            if px_img[x, y] == MARCA:
                px_fundo[x, y] = 255
    figura = ImageChops.invert(fundo).filter(ImageFilter.MinFilter(3))
    figura = figura.filter(ImageFilter.MaxFilter(3))
    miolo = figura.filter(ImageFilter.GaussianBlur(0.8))
    contorno = figura.filter(ImageFilter.MaxFilter(2 * CONTORNO + 1)).filter(ImageFilter.GaussianBlur(1.2))
    base = Image.new('RGBA', (w, h), (255, 255, 255, 0))
    base.paste((255, 255, 255, 255), mask=contorno)
    base.paste(img.convert('RGBA'), mask=miolo)
    caixa = contorno.point(lambda v: 255 if v > 8 else 0).getbbox()
    return base.crop(caixa)


def recortar_com_alfa(origem: Path, arquivo: str) -> Image.Image:
    """Figura que ja tem transparencia: o alfa vira a mascara, e o brilho que sobrou fora da figura some."""
    img = Image.open(origem / arquivo).convert('RGBA')
    img.thumbnail((LADO_DE_TRABALHO, LADO_DE_TRABALHO), Image.LANCZOS)
    figura = img.getchannel('A').point(lambda v: 255 if v > LIMIAR_ALFA else 0)
    figura = figura.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    miolo = figura.filter(ImageFilter.GaussianBlur(0.8))
    contorno = figura.filter(ImageFilter.MaxFilter(2 * CONTORNO + 1)).filter(ImageFilter.GaussianBlur(1.2))
    base = Image.new('RGBA', img.size, (255, 255, 255, 0))
    base.paste((255, 255, 255, 255), mask=contorno)
    base.paste(img.convert('RGB').convert('RGBA'), mask=miolo)
    return base.crop(contorno.point(lambda v: 255 if v > 8 else 0).getbbox())


def converter(itens: dict[str, str], origem: Path, saida: Path) -> None:
    saida.mkdir(parents=True, exist_ok=True)
    for nome, arquivo in itens.items():
        if arquivo in ARQUIVOS_RECORTADOS.values():
            figura = recortar_com_alfa(origem, arquivo)
        else:
            figura = recortar(origem, arquivo, TOLERANCIA_POR_PEAO.get(nome, TOLERANCIA_DO_FUNDO))
        w, h = figura.size
        figura = figura.resize((round(w * ALTURA_FINAL / h), ALTURA_FINAL), Image.LANCZOS)
        destino = saida / f'{nome}.webp'
        figura.save(destino, 'WEBP', quality=85, method=6)
        print(f'{nome}: {figura.size[0]}x{figura.size[1]} {destino.stat().st_size // 1024} KB')


def main() -> None:
    converter({**ARQUIVOS, **ARQUIVOS_RECORTADOS}, ORIGEM, ARTE / 'peoes')
    # O sabia deixou de ser peao (03/10/2026), mas os passaros da Volta as aulas ainda usam a ilustracao.
    converter({'passaro': 'sabia-referencia-v2.png'}, ORIGEM, ARTE / 'cenario')
    converter(CENARIO, ORIGEM_DO_CENARIO, ARTE / 'cenario')


if __name__ == '__main__':
    main()
