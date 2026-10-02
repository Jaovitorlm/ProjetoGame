"""Converte dado-faces.png e roleta.png em WebP leves para a mesa 3D (packages/client/public/arte/mesa)."""
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
PECAS = RAIZ / "assets" / "raw" / "pecas"
SAIDA = RAIZ / "packages" / "client" / "public" / "arte" / "mesa"
SAIDA.mkdir(parents=True, exist_ok=True)

# Células da folha (esquerda, topo) de cada face; a folha tem 1254 px e cada dado ~395 px.
CELULAS = {1: (20, 197), 2: (432, 197), 3: (838, 197), 4: (20, 637), 5: (432, 637), 6: (838, 637)}
LADO, RECORTE_INTERNO = 395, 34

folha = Image.open(PECAS / "dado-faces.png").convert("RGB")
for valor, (x, y) in CELULAS.items():
    # Corta para dentro do contorno escuro, para as quinas brancas da folha não aparecerem no cubo.
    face = folha.crop((x + RECORTE_INTERNO, y + RECORTE_INTERNO, x + LADO - RECORTE_INTERNO, y + LADO - RECORTE_INTERNO))
    face.resize((256, 256), Image.LANCZOS).save(SAIDA / f"dado-{valor}.webp", quality=82, method=6)

# A arte tem a ordem seco, chuvas, aulas, camaru no sentido horário, com os setores nas diagonais.
# Gira 45 graus no sentido horário para os setores ficarem em cima, direita, embaixo e esquerda (como a roda 3D espera).
roleta = Image.open(PECAS / "roleta.png").convert("RGB")
roleta = roleta.rotate(-45, resample=Image.BICUBIC, fillcolor=(255, 255, 255))
roleta.resize((768, 768), Image.LANCZOS).save(SAIDA / "roleta.webp", quality=82, method=6)
