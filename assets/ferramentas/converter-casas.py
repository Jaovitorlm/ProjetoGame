"""Converte as ilustracoes das 40 casas para WebP em packages/client/public/arte/casas/NN.webp.

Uso: python assets/ferramentas/converter-casas.py [largura_comum] [qualidade]
Le o campo "arquivo" de cada item de "posicoes" em assets/MAPA-ASSETS.json (a variante escolhida).
Casas comuns sao recortadas na proporcao LARGURA_CASA / CANTO (mesa/geometria.ts); cantos ficam quadrados.
A proporcao e o recorte precisam bater com arteCasas.ts.
"""
import json
import sys
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
SAIDA = RAIZ / 'packages' / 'client' / 'public' / 'arte' / 'casas'
CANTO = 1.45
LARGURA_CASA = (11 - 2 * CANTO) / 9
PROPORCAO = LARGURA_CASA / CANTO


def recortar(img: Image.Image, proporcao: float) -> Image.Image:
    w, h = img.size
    if w / h > proporcao:
        novo = round(h * proporcao)
        x = (w - novo) // 2
        return img.crop((x, 0, x + novo, h))
    novo = round(w / proporcao)
    y = (h - novo) // 2
    return img.crop((0, y, w, y + novo))


def main() -> None:
    largura = int(sys.argv[1]) if len(sys.argv) > 1 else 320
    qualidade = int(sys.argv[2]) if len(sys.argv) > 2 else 80
    mapa = json.loads((RAIZ / 'assets' / 'MAPA-ASSETS.json').read_text(encoding='utf-8'))
    SAIDA.mkdir(parents=True, exist_ok=True)
    total = 0
    for item in mapa['posicoes']:
        pos = item['pos']
        img = Image.open(RAIZ / 'assets' / item['arquivo']).convert('RGB')
        if pos % 10 == 0:
            img = img.resize((448, 448), Image.LANCZOS)
        else:
            img = recortar(img, PROPORCAO)
            img = img.resize((largura, round(largura / PROPORCAO)), Image.LANCZOS)
        destino = SAIDA / f'{pos:02d}.webp'
        img.save(destino, 'WEBP', quality=qualidade, method=6)
        total += destino.stat().st_size
        print(destino.name, img.size, destino.stat().st_size)
    print('total', total)


main()
