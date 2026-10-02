"""Converte a ilustracao de uma casa para WebP, recortada na proporcao da casa do tabuleiro 3D.

Uso: python assets/ferramentas/converter-casa.py <entrada.png> <saida.webp> [largura]
A casa comum mede LARGURA_CASA x CANTO (0,9 x 1,45); o recorte e centralizado.
"""
import sys
from PIL import Image

PROPORCAO = ((11 - 2 * 1.45) / 9) / 1.45  # largura / altura da casa comum


def main() -> None:
    entrada, saida = sys.argv[1], sys.argv[2]
    largura = int(sys.argv[3]) if len(sys.argv) > 3 else 384
    img = Image.open(entrada).convert('RGB')
    w, h = img.size
    if w / h > PROPORCAO:
        novo = round(h * PROPORCAO)
        img = img.crop(((w - novo) // 2, 0, (w - novo) // 2 + novo, h))
    else:
        novo = round(w / PROPORCAO)
        img = img.crop((0, (h - novo) // 2, w, (h - novo) // 2 + novo))
    img = img.resize((largura, round(largura / PROPORCAO)), Image.LANCZOS)
    img.save(saida, 'WEBP', quality=82, method=6)
    print(saida, img.size)


main()
