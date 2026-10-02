"""Converte dado-faces.png e roleta.png em WebP leves para a mesa 3D (packages/client/public/arte/mesa)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

RAIZ = Path(__file__).resolve().parents[2]
PECAS = RAIZ / "assets" / "raw" / "pecas"
SAIDA = RAIZ / "packages" / "client" / "public" / "arte" / "mesa"
SAIDA.mkdir(parents=True, exist_ok=True)

# Células da folha (esquerda, topo) de cada face; a folha tem 1254 px e cada dado ~395 px.
CELULAS = {1: (20, 197), 2: (432, 197), 3: (838, 197), 4: (20, 637), 5: (432, 637), 6: (838, 637)}
LADO, RECORTE_INTERNO = 395, 34

folha = Image.open(PECAS / "dado-faces.png").convert("RGB")
faces = {}
for valor, (x, y) in CELULAS.items():
    # Corta para dentro do contorno escuro, para as quinas brancas da folha não aparecerem no cubo.
    face = folha.crop((x + RECORTE_INTERNO, y + RECORTE_INTERNO, x + LADO - RECORTE_INTERNO, y + LADO - RECORTE_INTERNO))
    faces[valor] = face.resize((256, 256), Image.LANCZOS)


def disco(centro: tuple[int, int], raio: int) -> Image.Image:
    """Máscara redonda de borda suave."""
    mascara = Image.new("L", (256, 256), 0)
    cx, cy = centro
    ImageDraw.Draw(mascara).ellipse((cx - raio, cy - raio, cx + raio, cy + raio), fill=255)
    return mascara.filter(ImageFilter.GaussianBlur(3))


def face_um() -> Image.Image:
    """A folha traz um sol no lugar do 1. Aqui o 1 vira um pontinho igual aos outros: o fundo vem da face 2
    (os dois pontos dela são apagados com o lado oposto, espelhado) e o ponto vem do centro da face 5."""
    fundo = faces[2].copy()
    espelho = fundo.transpose(Image.FLIP_LEFT_RIGHT)
    for centro in ((60, 58), (192, 195)):
        fundo.paste(espelho, mask=disco(centro, 46))
    fundo.paste(faces[5], mask=disco((128, 128), 46))
    return fundo


faces[1] = face_um()
for valor, face in faces.items():
    face.save(SAIDA / f"dado-{valor}.webp", quality=82, method=6)

# A arte tem a ordem seco, chuvas, aulas, camaru no sentido horário, com os setores nas diagonais.
# Gira 45 graus no sentido horário para os setores ficarem em cima, direita, embaixo e esquerda (como a roda 3D espera).
roleta = Image.open(PECAS / "roleta.png").convert("RGB")
roleta = roleta.rotate(-45, resample=Image.BICUBIC, fillcolor=(255, 255, 255))
roleta.resize((768, 768), Image.LANCZOS).save(SAIDA / "roleta.webp", quality=82, method=6)
