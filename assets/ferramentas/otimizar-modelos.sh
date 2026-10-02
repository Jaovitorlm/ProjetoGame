#!/bin/sh
# Otimiza os GLB do Tripo (assets/raw/glb/*.glb, de 9 a 16 MB, 200 a 400 mil triangulos) para o jogo:
# reduz para ~10 a 25 mil triangulos, comprime a malha (meshopt) e as texturas (WebP).
# Uso: sh assets/ferramentas/otimizar-modelos.sh "<arquivo.glb>" <nome-de-saida> [tamanho-da-textura]
# O resultado vai para packages/client/public/modelos/<nome-de-saida>.glb (mesa/modelos.ts lista os nomes aceitos).
set -e
ENTRADA="$1"
SAIDA="packages/client/public/modelos/$2.glb"
TEXTURA="${3:-1024}"
mkdir -p packages/client/public/modelos
npx --yes @gltf-transform/cli@latest optimize "$ENTRADA" "$SAIDA" \
  --compress meshopt --simplify-ratio 0.05 --simplify-error 0.01 \
  --texture-compress webp --texture-size "$TEXTURA"
