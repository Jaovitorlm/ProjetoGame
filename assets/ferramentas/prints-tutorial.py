"""Tira os prints do tutorial "Como jogar" e mede as marcações no próprio jogo.

Cada marcação é a caixa de um elemento da página (botão, cartão), medida na hora do print,
então ela cai certinha em cima do que aponta. Rode de novo sempre que a interface mudar.

Uso (com o cliente gerado e servido):
    pnpm --filter @bi/client build
    pnpm --filter @bi/client exec vite preview --port 5199
    python assets/ferramentas/prints-tutorial.py [--conferir PASTA]

Saída:
    packages/client/public/tutorial/<print>.webp
    packages/client/src/lib/tutorialMarcas.json   ({ print: { marca: [esquerda, topo, largura, altura] em % } })
    --conferir PASTA: os prints com as marcações desenhadas por cima, para olhar se caíram no lugar.
"""
import argparse
import io
import json
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[2]
PASTA_PRINTS = RAIZ / 'packages/client/public/tutorial'
ARQUIVO_MARCAS = RAIZ / 'packages/client/src/lib/tutorialMarcas.json'
L, A = 390, 844
FOLGA = 4  # px de respiro em volta do elemento marcado
ESCALA_DO_PRINT = 1.5  # o print sai com 1,5x a tela (585 x 1266), nítido sem pesar


def caixa(pg, seletor: str) -> list[float]:
    loc = pg.locator(seletor).first
    b = loc.bounding_box()
    if not b:
        raise SystemExit(f'Não achei na página: {seletor}')
    x0, y0 = max(0, b['x'] - FOLGA), max(0, b['y'] - FOLGA)
    x1, y1 = min(L, b['x'] + b['width'] + FOLGA), min(A, b['y'] + b['height'] + FOLGA)
    return [round(x0 / L * 100, 1), round(y0 / A * 100, 1), round((x1 - x0) / L * 100, 1), round((y1 - y0) / A * 100, 1)]


def fotografar(pg, nome: str, marcas: dict[str, str], todas: dict) -> None:
    todas[nome] = {id_: caixa(pg, sel) for id_, sel in marcas.items()}
    img = Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
    img = img.resize((round(L * ESCALA_DO_PRINT), round(A * ESCALA_DO_PRINT)), Image.LANCZOS)
    img.save(PASTA_PRINTS / f'{nome}.webp', 'WEBP', quality=82, method=6)
    # Mede de novo depois do print: se algo andou (animação), avisa.
    for id_, sel in marcas.items():
        if caixa(pg, sel) != todas[nome][id_]:
            print(f'Atenção: {nome}.{id_} mudou de lugar durante o print; aumente a espera.')


def desenhar_conferencia(pasta: Path, todas: dict) -> None:
    pasta.mkdir(parents=True, exist_ok=True)
    for nome, marcas in todas.items():
        img = Image.open(PASTA_PRINTS / f'{nome}.webp').convert('RGB')
        d = ImageDraw.Draw(img)
        for k, (x, y, w, h) in enumerate(marcas.values()):
            sx, sy = img.width / 100, img.height / 100
            d.rectangle([x * sx, y * sy, (x + w) * sx, (y + h) * sy], outline=(255, 60, 200), width=3)
            d.text((x * sx + 4, y * sy + 2), str(k + 1), fill=(255, 60, 200))
        img.save(pasta / f'{nome}.png')


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default='http://localhost:5199')
    ap.add_argument('--conferir', type=Path)
    args = ap.parse_args()
    url = args.url
    PASTA_PRINTS.mkdir(parents=True, exist_ok=True)
    todas: dict = {}
    with sync_playwright() as p:
        nav = p.chromium.launch(headless=True, channel='chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        ctx = nav.new_context(viewport={'width': L, 'height': A}, device_scale_factor=2, is_mobile=True, has_touch=True)
        ctx.add_init_script("localStorage.setItem('bi.tutorialVisto', '1')")
        pg = ctx.new_page()

        pg.goto(f'{url}/?demo=lobby')
        pg.wait_for_timeout(3000)
        fotografar(pg, 'sala', {
            'codigo': '.cartao.topo',
            'bot': 'button:has-text("Adicionar bot")',
            'comecar': 'button:has-text("Começar partida")',
        }, todas)

        pg.locator('section:has(h2:has-text("Regras da partida"))').evaluate("e => e.scrollIntoView({block: 'start'})")
        pg.wait_for_timeout(800)
        fotografar(pg, 'regras', {
            'tempo': 'label:has-text("Fim por tempo")',
            'falencia': '.regra:has-text("primeira falência")',
            'incorporadora': '.regra:has-text("Incorporadora")',
        }, todas)

        pg.goto(f'{url}/?demo=rolar')
        pg.wait_for_timeout(7000)
        fotografar(pg, 'mesa', {
            'rolar': '.principais .btn',
            'dinheiro': '.dinheiro-chip',
            'estacao': '.topo .estacao',
        }, todas)

        pg.goto(f'{url}/?demo=compra')
        pg.wait_for_timeout(7000)
        fotografar(pg, 'compra', {
            'carta': '.carta-tam',
            'comprar': 'button:has-text("Comprar por")',
            'nao': 'button:has-text("Não comprar")',
        }, todas)

        pg.goto(f'{url}/?demo=construir')
        pg.wait_for_timeout(7000)
        fotografar(pg, 'construir', {
            'licenca': '.folha .aviso-compra',
            'construir': 'button:has-text("Construir")',
        }, todas)

        pg.goto(f'{url}/?demo=roleta')
        pg.wait_for_timeout(13000)
        fotografar(pg, 'roleta', {
            'roleta': '.roleta-tela .cartaz',
            'estacao': '.topo .estacao',
        }, todas)
        nav.close()

    ARQUIVO_MARCAS.write_text(json.dumps(todas, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    if args.conferir:
        desenhar_conferencia(args.conferir, todas)
    print(json.dumps(todas, ensure_ascii=False))


if __name__ == '__main__':
    main()
