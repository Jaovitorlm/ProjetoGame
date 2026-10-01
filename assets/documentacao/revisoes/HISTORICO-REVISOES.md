# Histórico consolidado de referências e revisões

Registro reunido dos documentos de trabalho. O inventário canônico das seleções é `ASSETS-MANIFEST.json`; imagens permanecem em `raw/`.

## AEROPORTO-2026-QA-PROMPT

QA visual: v2 reproduz prédio baixo cinza/branco, duas bandas de vidro e estrutura preta do terminal novo, finger e avião à direita. Removidos torre inventada, montanha/Pão de Açúcar e telhado de madeira do original. Sem marcas/textos. As pessoas no pátio e o avião são elementos narrativos de jogo, não representação de fluxo operacional real. Céu saiu azul como o tile anterior apesar da indicação creme no prompt; composição segue cores cartoon, sombras suaves e contornos escuros, com área superior limpa.

Gerador: ferramenta integrada image_gen; original preservado; usar `raw/casas/15-aeroporto-v2.png`. Manifest e galeria não alterados.

## Confirmação temporal

Data desta pesquisa: 01/10/2026. Fonte primária da operadora Aena, nota de 07/07/2026, confirma início das operações nessa data, novo terminal 14,6 mil m², dois fingers, acesso Av. Sideral 463: https://www.aenabrasil.com.br/sites/Satellite?c=Prensa_FA&cid=1575212059356&p=1575139479562&pagename=Passageiros%2FPrensa_FA%2FDetalleNoticia . Texto/data obtidos no índice de busca; abertura direta da página resultou timeout. Outra nota primária de 02/07/2026 confirma inauguração institucional e abertura operacional posterior em 7 de julho: https://www.aena.es/sites/Satellite?c=Prensa_FA&cid=1575211945972&p=1575139479562&pagename=Passageiros%2FPrensa_FA%2FDetalleNoticia . Portanto a indicação julho/2026 do PROMPTS.md está confirmada, não foi inferida.

## Referência visual

Foto publicada em 14/07/2026 às 13:51 no Patrocínio Online, baixada e inspecionada localmente: `raw/casas/referencias/aeroporto-2026-foto-fonte.jpg`. Página: https://www.patrocinioonline.com.br/noticia/saiba-como-chegar-no-novo-terminal-do-aeroporto-de-uberlandia-que-agora-tem-capacidade-para-receber-215-milhoes-de-passageiros-por-ano-86854.html . A página tem texto reaproveitado no futuro ('entrará no próximo 7') apesar da publicação em 14/07; para o status operacional prevalece a nota primária Aena de 07/07. Fotógrafo e dia de captura não identificados, portanto certeza da publicação em julho alta, certeza de captura no próprio dia não estabelecida. Não afirmar fotografia feita em outubro. Foto mostra terminal novo retangular baixo cinza/branco com vidro escuro em dois níveis e ponte de embarque; não utilizar terminal amarelo antigo das fotos anteriores a julho/2026.

## Prompt final

Use case: stylized-concept. Image 1 PRIMARY reference is the ACTUAL NEW terminal of Uberlândia Airport Tenente Coronel Aviador César Bombonato, opened July 7 2026, photograph published July 14 2026. Image 2 is old generic cartoon tile for style/people reference only; its airport roof, tower and mountain are INCORRECT and must not be retained. Draw a new portrait 2:3 cartoon board-game tile depicting the real terminal from image 1. Architecture must be clearly faithful: low long RECTANGULAR regional airport building, flat white thick roof fascia, gray metal rectangular wall panels, two horizontal stories/bands of DARK smoked glass windows, dark black vertical/diagonal steel columns, ordinary doors at ground level, a WHITE BOX-SHAPED enclosed boarding bridge extending out toward RIGHT on supporting structure. View from apron at slightly elevated front three-quarter angle so two-story glass facade and finger are obvious, one small white commercial aircraft docked at finger on right (unbranded, generic narrow-body plane), a few tiny travelers near doors or modest ground crew, clean paved apron with simple colored guidance stripes. No invented control tower, swooping wood roof, huge international airport, white architectural sails, mountains, Sugarloaf/Cristo, coastal setting. Ground and horizon completely FLAT inland Uberlândia, only low greenery at far edge. Simplify the real photographed proportions rather than redesigning the building. Translate into flat 2D Brazilian printed board-game cartoon, thick clean dark outlines #24211c, rounded simple readable shapes, warm vibrant colors, soft CEL shading, cream paper #fbf5e6 sky, top area simple. NOT photo, archviz or 3D render. No names, letters, words, numbers, airline logos or Aena mark anywhere, no border/frame/watermark.

## AUDITORIA-INTEGRACAO

Leitura em 2026-10-01, sem alteração fora de `assets/`.

O app em `../packages/client/` ainda usa arte provisória. `src/mesa/texturas.ts:71` cria as casas desenhando texto, emojis e faixas em canvas; `:119` cria o centro com textos e duas pilhas de cartas, também por canvas. `src/mesa/tabuleiro3d.ts:59` e `:84` chamam essas funções. `src/componentes/Tabuleiro.svelte` usa texto/emoji e um fundo CSS no centro. `public/` contém apenas ícone SVG e manifest da PWA. Não há consumo dos PNGs selecionados do inventário nesse app.

`../prototipos/conceito-3d.html` também não referencia arquivos PNG/WebP/JPG de assets. Portanto não foi encontrado um conjunto de PNGs antigos integrado ao app nessa árvore; a eventual página apontada pelo dono precisa ser identificada.

`GALERIA.html` referencia as variantes selecionadas e deixa os conceitos anteriores ocultos por padrão. Criado `TABULEIRO-PREVIEW.html` com 40 posições reais de `../packages/shared/src/data/board.json`, escolha por `ASSETS-MANIFEST.json.jobs[].selectedFile`, centro selecionado, títulos, preços e links aos PNGs. É um snapshot: regenerar após mudar seleções.

Para integrar no app, copiar ou gerar derivados das imagens escolhidas para um diretório público do cliente, publicar um mapa de posição → URL e carregar imagens antes de compor `texturaDaCasa`/`texturaDoCentro`, conservando rótulos e faixas no canvas. O componente Svelte precisa consumir o mesmo mapa. Nunca selecionar pela mera presença de `file`, pois `selectedFile` pode apontar a uma variante. Arquivos de partida são `mesa/texturas.ts`, `mesa/tabuleiro3d.ts`, `componentes/Tabuleiro.svelte` e `public/`; alteração fora de assets depende da permissão do agente principal.

GLBs e respectivos rigs/clips continuam uma etapa separada.

## BAIRROS-QA-PROMPTS

Ferramenta integrada image_gen, originais preservados. Manifest e galeria não alterados.

QA visual: Luizote v2 mantém todos os personagens e comércio, sem baía ou Pão de Açúcar. Umuarama v3 reproduz volumes, faixas e marquise do novo HC-UFU conforme foto enviada pelo dono; sem Cristo, caminhão de obra e texto. Karaíba e Morada têm horizonte interior urbano baixo, piscina construída, nenhum litoral, pico ou vila colonial. Estes dois ficaram com acabamento ilustrado mais detalhado que os demais tiles; registrar para harmonização de estilo caso necessário.

## Umuarama — fonte

Foto enviada pelo dono: `raw/casas/referencias/umuarama-hospital-usuario.png`, usada como referência arquitetônica primária. Fonte oficial pesquisada antes: https://www.gov.br/hubrasil/pt-br/hospitais-universitarios/regiao-sudeste/hc-ufu/acesso-a-informacao/institucional/sobre . Download da foto oficial não disponível por resposta HTTP do servidor. `26-umuarama-v2.png` é conceito anterior descartado; USAR v3.

## 06-luizote-de-freitas-v2.png

Use case: precise-object-edit. Edit the existing Luizote de Freitas board tile of Uberlândia, Minas Gerais. Keep foreground people, children flying kite, fruit stall, dog, colorful modest single-story homes and street composition unchanged. Replace ONLY entire distant scenery above and behind roofs: remove all bay/water/coast and Sugarloaf-shaped granite mountain and hillside packed homes/church. New background is the FLAT inland urban horizon of Uberlândia: ordinary one-story masonry neighborhood homes, occasional simple low-rise concrete building and street trees on level or gently undulating ground. No ocean, lake, river, beach, coastal scenery, steep hills, mountains, granite peaks, Cristo monument. Keep the tile's flat 2D Brazilian cartoon style, bold dark outlines #24211c, cream paper #fbf5e6, warm vibrant print colors, cel shading, portrait 2:3. No text, letters, numbers, frame, watermark.

## 26-umuarama-v3.png

Use case: stylized-concept. Input image 1 is the REAL new Hospital de Clínicas UFU in Umuarama, Uberlândia, photo provided by game owner; it is the PRIMARY architectural identity reference. Input image 2 is the existing board tile style/foreground reference only. Produce a portrait 2:3 board-game tile illustration clearly depicting the exact hospital from image 1 in simplified affectionate cartoon. Preserve recognizable tall joined rectangular volumes and their offset/L-shaped corner, flat roofs, distinctive MANY alternating horizontal tan, ochre, beige and brown facade strips, small narrow dark horizontal windows in regular bands, broad beige horizontal entrance canopy with glazed doors beneath, a plain vertical entrance signpost with ZERO letters or logos. Hospital must occupy upper middle/right of the illustration, visually dominant and recognizable to owner. Bottom foreground include the 3 friendly white-coat health students from image 2, modest garden walkway and a small white ambulance with red cross at side. Remove construction dump truck, construction workers, parked construction cars, scaffolding from the photograph; depict finished welcoming hospital entrance. FLAT inland urban land, distant ordinary low-rise buildings and street trees; no hills or mountains, no Cristo/Sugarloaf or ocean/bay/beach. Style ONLY flat 2D Brazilian board-game cartoon, bold clean #24211c outlines, soft cel shading, warm saturated print colors, cream paper #fbf5e6 sky, simple readable shapes, top area simple. Do not reproduce photo texture; draw an illustrated architectural interpretation with correct volumes and facade colors. No words/letters/numbers/logos/border/frame/watermark anywhere. Do not substitute generic white/glass hospital.

## 37-jardim-karaiba.png

Use case: stylized-concept. Asset: printed board illustration. Output: PNG, portrait 2:3, 1024x1536.
An upscale gated residential community in Brazil, modern elegant houses with large glass walls, manicured lawns, palm trees, a swimming pool, a security gatehouse at the entrance, clean and luxurious, golden hour.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.
Geographic constraint: specifically Jardim Karaíba, Uberlândia, Triângulo Mineiro, inland Brazil. Contemporary residential streets and modern low-rise houses on FLAT ground with only gently rolling low terrain, sparse inland city buildings visible far away, local street trees and some palms. No coast, ocean, bay, beach, lake, riverfront, mountain, granite peak, cliff, steep hillside, Cristo statue, Sugarloaf/Pão de Açúcar, colonial village or Rio architecture. The swimming pool is a contained man-made residential pool, never a natural water horizon. Modern condominium gatehouse on a local asphalt street. Avoid monumental fantasy villas.

## 39-morada-da-colina.png

Use case: stylized-concept. Asset: printed board illustration. Output: PNG, portrait 2:3, 1024x1536.
Luxurious modern mansions on a very gently elevated low urban plateau overlooking a Brazilian city skyline, infinity pool, tall palm trees, a fancy car in the driveway, dramatic sunset sky, the most expensive address in town.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.
Geographic constraint: specifically Morada da Colina, Uberlândia, Triângulo Mineiro, inland Minas Gerais. Contemporary high-end residential district with boxy modern Brazilian houses, flat roofs, ordinary low- and mid-rise inland urban skyline, only subtle gentle slope or very low rolling terrain. Scene luxury neighborhood exists within the urban fabric, never perched on a mountain. No coast/ocean/bay/beach/lake/riverfront, mountains/granite peaks/cliffs/steep slopes, Cristo/Sugarloaf/Pão de Açúcar, colonial villages or Rio scenery. Infinity pool is a small contained man-made residential pool with clear concrete edges, never a natural water horizon. Trees typical of street gardens; houses with modern concrete/glass facade and garage on paved local street. No fantasy monumental palace.

## COMPLEMENTOS-PROMPTS

QA visual concluída em todos os 12 arquivos: assuntos presentes, estilo coerente, nenhum texto espúrio. Cantos quadrados, especiais verticais. Cenários são interpretações ilustradas, sem precisão arquitetônica documental. Kit chuva recebeu revisão v2 para eliminar gotas destacadas e simplificar a reconstrução 3D: usar `raw/construcoes/kit-chuva-referencia-v2.png`.

Prompt da revisão chuva: Use case: precise-object-edit. Edit this toy puddle reference for image-to-3D. Remove all FOUR small detached blue droplet islands outside the main puddle (left upper, right upper, right lower and bottom center). Replace them with matching flat light gray background. Preserve main contiguous puddle shape, bright blue painted-plastic glossy material, lighting, perspective, scale and framing exactly. A single shallow low-profile blue puddle only; no detached objects, no text or watermark.

Gerados com ferramenta integrada image_gen conforme ASSETS-MANIFEST.json; PNGs originais, sem alteração de tamanho ou compressão. Manifest e scripts compartilhados não editados.

## casas/00-marco-zero.png

Fonte gerada: C:\Users\João Vitor\.codex\generated_images\01a0f8c3-cd98-7882-8a1f-53a995e44442\exec-baf21644-bf3f-4533-b07c-4f1c8d84ec92.png

Prompt:

Use case: stylized-concept. Asset: printed board illustration. Output: PNG, square 1024x1024.
A small charming historic town square in a Brazilian city, a stone marker monument as the city's point zero in the center, old colonial houses with colorful facades around it, cobblestone pavement, trees, a big friendly arrow on the ground pointing forward as a starting point, sunny morning.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.

## casas/10-cadeia.png

Fonte gerada: C:\Users\João Vitor\.codex\generated_images\01a0f8c3-cd98-7882-8a1f-53a995e44442\exec-4a657202-e4a3-4194-b407-1bb38934588f.png

Prompt:

Use case: stylized-concept. Asset: printed board illustration. Output: PNG, square 1024x1024.
A cute cartoon small-town jail building with thick bars on a window, a sad but funny cartoon prisoner in striped clothes holding the bars, and a cheerful visitor outside waving with a basket of pao de queijo, humorous and light, corner composition.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.

## casas/20-parque-do-sabia.png

Fonte gerada: C:\Users\João Vitor\.codex\generated_images\01a0f8c3-cd98-7882-8a1f-53a995e44442\exec-f88bbd9d-167d-4c2a-ad64-889a7b067b35.png

Prompt:

Use case: stylized-concept. Asset: printed board illustration. Output: PNG, square 1024x1024.
A big lush green city park in Brazil with a calm lake, tall trees, walking paths, people relaxing on the grass, a rufous-bellied thrush bird singing on a branch in the foreground, a football stadium roof peeking in the background, peaceful sunny afternoon.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.

## casas/30-va-para-a-cadeia.png

Fonte gerada: C:\Users\João Vitor\.codex\generated_images\01a0f8c3-cd98-7882-8a1f-53a995e44442\exec-e55af3a0-1693-44a2-ad14-3007e4266d28.png

Prompt:

Use case: stylized-concept. Asset: printed board illustration. Output: PNG, square 1024x1024.
A funny cartoon police officer in a light blue Brazilian uniform blowing a whistle and pointing firmly to the side, a small police car with blinking lights behind, comic and friendly, not scary, corner composition.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.

## casas/sorte-ou-reves.png

Fonte gerada: C:\Users\João Vitor\.codex\generated_images\01a0f8c3-cd98-7882-8a1f-53a995e44442\exec-678a7a0a-78fa-4fba-98bc-72f9979437c0.png

Prompt:

Use case: stylized-concept. Asset: printed board illustration. Output: PNG, portrait 2:3, 1024x1536.
A big playful three-dimensional question mark in bright orange (#f0892f), surrounded by flying coins, a four-leaf clover on one side and a banana peel on the other side, symbol of luck and bad luck, fun and dynamic.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.

## casas/previsao-do-tempo.png

Fonte gerada: C:\Users\João Vitor\.codex\generated_images\01a0f8c3-cd98-7882-8a1f-53a995e44442\exec-82d0accf-1f9d-4d7f-af37-76f99eb56deb.png

Prompt:

Use case: stylized-concept. Asset: printed board illustration. Output: PNG, portrait 2:3, 1024x1536.
A cheerful weather symbol composition in light blue (#7fb6e6): a sun, a rain cloud, a festive firework and a school backpack arranged in a circle like a spinning wheel, a weather vane in the center, playful and magical.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.

## casas/04-iptu.png

Fonte gerada: C:\Users\João Vitor\.codex\generated_images\01a0f8c3-cd98-7882-8a1f-53a995e44442\exec-5702de82-1326-4a4e-abbe-ebd84b1c165d.png

Prompt:

Use case: stylized-concept. Asset: printed board illustration. Output: PNG, portrait 2:3, 1024x1536.
A funny cartoon scene of a person receiving a long property tax payment booklet that unrolls to the floor, a little house with a worried face, a calculator and coins flying away, humorous not stressful.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.

## casas/38-camaru.png

Fonte gerada: C:\Users\João Vitor\.codex\generated_images\01a0f8c3-cd98-7882-8a1f-53a995e44442\exec-41ee561c-8e9c-4d40-8b3a-ab47cb19c802.png

Prompt:

Use case: stylized-concept. Asset: printed board illustration. Output: PNG, portrait 2:3, 1024x1536.
A big agricultural and livestock fair in Brazil, white Nelore cattle in exhibition pens, a rodeo arena, a Ferris wheel and colorful tents, food stands, cowboy hats, festive lights, coins and money falling like confetti, joyful.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.

## construcoes/kit-seco-referencia.png

Fonte gerada: C:\Users\João Vitor\.codex\generated_images\01a0f8c3-cd98-7882-8a1f-53a995e44442\exec-cfa24f77-106f-4014-9658-d2f0e5727556.png

Prompt:

Use case: stylized-concept. Asset: 3D season accessory reference. Output: PNG, square 1024x1024.
A tuft of dry yellow grass with a dusty rock.
Style: cute toy-like 3D miniature figure, chibi proportions, vibrant saturated colors, rounded soft polished shapes, glossy painted plastic look, soft studio lighting, gentle shading. Single subject, full body, front view, centered, whole subject visible with margin around it, plain flat light gray background (#d9d9d9), no ground shadow, no props unless described, no text, no logo, no watermark.

## construcoes/kit-chuva-referencia.png

Fonte gerada: C:\Users\João Vitor\.codex\generated_images\01a0f8c3-cd98-7882-8a1f-53a995e44442\exec-735cb021-7232-4c32-bca6-fa2757f37fd5.png

Prompt:

Use case: stylized-concept. Asset: 3D season accessory reference. Output: PNG, square 1024x1024.
A shallow blue rain puddle with a glossy surface.
Style: cute toy-like 3D miniature figure, chibi proportions, vibrant saturated colors, rounded soft polished shapes, glossy painted plastic look, soft studio lighting, gentle shading. Single subject, full body, front view, centered, whole subject visible with margin around it, plain flat light gray background (#d9d9d9), no ground shadow, no props unless described, no text, no logo, no watermark.

## construcoes/kit-camaru-referencia.png

Fonte gerada: C:\Users\João Vitor\.codex\generated_images\01a0f8c3-cd98-7882-8a1f-53a995e44442\exec-2541cbba-be16-44c4-b7e8-09883e99e828.png

Prompt:

Use case: stylized-concept. Asset: 3D season accessory reference. Output: PNG, square 1024x1024.
A short string of colorful triangle bunting flags on two tiny poles.
Style: cute toy-like 3D miniature figure, chibi proportions, vibrant saturated colors, rounded soft polished shapes, glossy painted plastic look, soft studio lighting, gentle shading. Single subject, full body, front view, centered, whole subject visible with margin around it, plain flat light gray background (#d9d9d9), no ground shadow, no props unless described, no text, no logo, no watermark.

## construcoes/kit-aulas-referencia.png

Fonte gerada: C:\Users\João Vitor\.codex\generated_images\01a0f8c3-cd98-7882-8a1f-53a995e44442\exec-68f6cd60-c641-488f-be6f-a0b8ce9c0809.png

Prompt:

Use case: stylized-concept. Asset: 3D season accessory reference. Output: PNG, square 1024x1024.
A small clothesline with a backpack and a t-shirt.
Style: cute toy-like 3D miniature figure, chibi proportions, vibrant saturated colors, rounded soft polished shapes, glossy painted plastic look, soft studio lighting, gentle shading. Single subject, full body, front view, centered, whole subject visible with margin around it, plain flat light gray background (#d9d9d9), no ground shadow, no props unless described, no text, no logo, no watermark.

## GERACAO-CENTRO-V2

Arquivo: `raw/casas/centro-tabuleiro-v2.png`. Geração integrada `image_gen`, uma chamada, preservando o original. Saída efetiva: 1254 × 1254 (pedido: 2048 × 2048).

Referências de identidade:

- `raw/casas/referencias/teatro-diario.jpg`: [Diário de Uberlândia](https://diariodeuberlandia.com.br/noticia/30591/inscricoes-para-uso-do-teatro-municipal-de-uberlandia-terminam-nesta-quinta-3), teatro diurno inteiro, 800 × 533.
- `raw/casas/referencias/umuarama-hospital-usuario.png`: fotografia enviada pelo dono, hospital HC-UFU atual, torre com faixas douradas.
- `raw/casas/referencias/praca-tubal-mrv.webp`: [MRV](https://sonharemorar.mrv.com.br/o-que-fazer-em-uberlandia/), praça real com árvores colunares, espelho/busto e prédio cilíndrico, 1024 × 683.

Prompt aplicado:

```text
Use case: stylized-concept. NEW square PNG 2048x2048 artwork for center of Uberlandia board game. A cheerful warm cartoon city-landmark composition around a LARGE EMPTY CREAM CENTRAL AREA (45 percent width and height) reserved for game logo, no text. This is an artistic collage, NOT a geographic map; do not invent street connections or geographic positions. Reference1 defines REAL Teatro Municipal: two white flat-roof cylindrical volumes, tall broad rear cylinder and lower front cylinder, low horizontal oval entrance canopy and angular ramp. Preserve exact architectural identity in a vignette on right. Reference2 defines CURRENT HC-UFU hospital: tall rectangular tan/gold facades with horizontal staggered stripe cladding, blocky stepped wings and projecting low entrance canopy; preserve this recognizable actual hospital on upper left, remove all lettering/logos, no old low white hospital. Reference3 defines REAL Praça Tubal Vilela: narrow tall evergreen trees, palms, rectangular reflecting pool and bust, distinctive cylindrical mid-rise; a vignette lower left with these shapes, no enormous acoustic shell. Fill remaining perimeter with restrained ordinary Uberlandia tiled-roof neighborhoods, flat avenues, cerrado trees and a small green park lake, simple and secondary. One inland gentle flat city, no mountain peaks, ocean, canyon, monumental bridges, Rio skyline, enormous river or reservoir encircling city. No generic invented theater shell, no triangular glass theater facade. Main landmarks from photos above must be recognizable and consistent. Style: flat 2D cartoon printed board illustration, bold clean outlines #24211c, soft cel shading, warm vibrant print colors, cream #fbf5e6 paper backdrop, cheerful readable simplified forms. No text, letters, numbers, labels, border, frame or watermark. All signboards blank.
```

Inspeção visual: teatro com cilindros e entrada oval, hospital com torre listrada, praça com espelho e árvores reconhecíveis. Retirados a fachada teatral inventada e relevo rochoso do conceito antigo; água fica em lago pequeno de parque. Área central creme livre. Nenhuma letra legível. A paisagem de bairros é simbólica; composição não tem precisão cartográfica.

Esta revisão não inclui UFU Santa Mônica ou fachada do Praia Clube, pois não eram necessárias para substituir os marcos desatualizados do centro e uma fachada genérica seria contraproducente.

## GERACAO-COMPANHIAS

Ferramenta integrada image_gen. Prompts de ASSETS-MANIFEST.json. Arquivos existentes nao sao sobrescritos.

Entrega: as oito imagens foram geradas, copiadas do diretório padrão do Codex para `raw/casas/` e inspecionadas visualmente. As sete companhias medem 1024 × 1536; o centro 1254 × 1254 (abaixo dos 2048 solicitados). Sem texto, números, moldura ou watermark visível. Acréscimo ao prompt do Terminal: “Clock face uses simple tick marks only, no digits.”

As companhias seguem os conceitos simbólicos do documento; fachadas e skyline não são reproduções verificadas dos locais reais. O centro é um mapa imaginado, sem pretensão cartográfica. Não foram usadas fotografias de referência externa.

## raw/casas/05-transporte-coletivo.png

`	ext
Use case: stylized-concept. Asset: printed board illustration. Output: PNG, portrait 2:3, 1024x1536.
A big central city bus terminal in Brazil, large covered platforms, several blue city buses with white stripes lined up, crowds of commuters with backpacks, a big clock on the wall, busy morning rush hour.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.
`

## raw/casas/15-aeroporto.png

`	ext
Use case: stylized-concept. Asset: printed board illustration. Output: PNG, portrait 2:3, 1024x1536.
A brand new modern regional airport terminal in Brazil, sleek glass and steel building, a commercial airplane taking off over it, a control tower, travelers with suitcases, clear blue sky.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.
`

## raw/casas/35-rodoviaria.png

`	ext
Use case: stylized-concept. Asset: printed board illustration. Output: PNG, portrait 2:3, 1024x1536.
A busy intercity bus station in a Brazilian city, big long-distance coaches parked at numbered platforms (no numbers visible), travelers with suitcases and bags, a snack kiosk selling pao de queijo, warm travel atmosphere.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.
`

## raw/casas/12-cemig.png

`	ext
Use case: stylized-concept. Asset: printed board illustration. Output: PNG, portrait 2:3, 1024x1536.
An electric power substation with tall transmission towers and power lines, a giant glowing light bulb as a symbol, little sparks of electricity, a bright city at night in the background, energetic and friendly.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.
`

## raw/casas/25-algar-telecom.png

`	ext
Use case: stylized-concept. Asset: printed board illustration. Output: PNG, portrait 2:3, 1024x1536.
A tall telecommunications tower with antennas sending colorful signal waves, fiber optic cables glowing in rainbow colors, a smartphone and a vintage telephone floating as icons, a city in the background, modern tech vibe.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.
`

## raw/casas/28-dmae.png

`	ext
Use case: stylized-concept. Asset: printed board illustration. Output: PNG, portrait 2:3, 1024x1536.
A big water tower and treatment plant with clean blue water, a friendly water drop character, a garbage collection truck in the foreground, a faucet pouring clear water, green and blue fresh palette.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.
`

## raw/casas/36-praia-clube.png

`	ext
Use case: stylized-concept. Asset: printed board illustration. Output: PNG, portrait 2:3, 1024x1536.
A big sports and leisure club in a Brazilian city without a beach, a huge swimming pool with blue water and umbrellas, a volleyball court with a match happening, palm trees, a beach-like atmosphere far from the sea, sunny and fun.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.
`

## raw/casas/centro-tabuleiro.png

`	ext
Use case: stylized-concept. Asset: printed board illustration. Output: PNG, square 2048x2048.
A charming illustrated map of a Brazilian countryside city seen from above, green cerrado around, a big park with a lake, a university campus, a modernist white theater, avenues and colorful neighborhoods, a river and a reservoir at the edge, the center left as an empty cream area for a logo.
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.
`

## GERACAO-SANTA-MONICA-V2

Entrega: `raw/casas/27-santa-monica-v2.png`, geração integrada image_gen, 1024 × 1536. UFU Santa Mônica (posição 29) não foi alterada.

Foto de identidade: `raw/casas/referencias/santa-monica-belarmino-olx.jpg`, 964 × 1280. [Anúncio com endereço Av. Belarmino Cotta Pacheco, Santa Mônica](https://mg.olx.com.br/regiao-de-uberlandia-e-uberaba/comercio-e-escritorio/equipamentos/passo-o-ponto-comercial-localizado-na-av-belarmino-cotta-pacheco-no-santa-monica-1428572299); [imagem original](https://img.olx.com.br/images/14/142539436653722.jpg). Foto inspecionada antes da geração: esquina de comércio térreo e pequenos edifícios residenciais em terreno plano. A foto é de anúncio, sem garantia da data exata do registro, mas identifica a rua e bairro específicos.

```text
Use case: stylized-concept. Create a NEW portrait2:3 PNG1024x1536 illustration of the ACTUAL Santa Monica NEIGHBORHOOD in Uberlandia, not the university campus. Reference photo is Av.Belarmino Cotta Pacheco commercial corner within Santa Monica; use it as local streetscape identity. Preserve the ordinary FLAT wide asphalt intersection, white pedestrian crossing, single-storey cream corner shop with dark green fascia and warm brick lower facade, adjacent modest blue and red local storefronts, behind them cream/beige 3-4storey residential apartment buildings with rectangular windows and small balconies. Overhead utility cables simplified, standard street lamp/pole, modest parked cars, a few friendly pedestrians. Slightly closer viewpoint than photo so shops occupy lower-middle and everyday architecture is readable, simple cream sky upper quarter. Remove foreground roof overhang from photo, remove all words/logos/numbers from shop signs and plates; signboards are blank color rectangles. Do not make buildings Mediterranean, colonial tourist village, or colorful hillside favela. No hills, mountain skyline, ocean, university campus, UFU entrance, oversized monument or invented plaza. Match warm clean board artwork with bold dark outlines #24211c, soft cel shading, vibrant warm print colors, cream paper #fbf5e6, simple readable cartoon forms. No border, frame, lettering, watermark, photorealism. Specific real ordinary neighborhood identity, cheerful everyday Brazilian city mood.
```

Inspeção: desenho reproduz esquina comercial com faixa verde, fachada de tijolos, prédios modestos e via plana; céu simples para rótulos. Letras e marcas da fotografia removidas. Mantido o original anterior para histórico; somente a v2 deve orientar esta revisão.

## JOAO-NAVES-PRAIA-QA-PROMPTS

QA visual concluído: João Naves mantém desenho distintivo da estação azul baixa e palmeiras da foto, com faixa zebra e ônibus, sem torres fantasiosas. Praia mantém cúpula branca, geometria das piscinas de lazer e competição e ponte sobre Uberabinha da foto, sem resort genérico/litoral. Ambos sem palavras espúrias, proporção vertical 2:3, contornos escuros/cores quentes. Ilustrações simplificam os locais, não constituem planta documental.

Ferramenta integrada image_gen; uma geração por asset; versões sem sobrescrever originais. Manifest e galeria intactos.

## Fontes

João Naves: foto Daniel Nunes, notícia https://www.carrijo.com.br/noticias/avenida-joao-naves-de-avila-contara-com-passarela-de-pedestres/ . Arquivo `raw/casas/referencias/joao-naves-foto-fonte.jpg`, uso somente referência. Foto histórica de 2011, não valida alterações recentes de mobiliário urbano.

Praia Clube: foto divulgação do próprio clube reproduzida na LNF https://lnfoficial.com.br/noticias/praia-clube-celebra-90-anos-como-patrimonio-de-uberlandia/ . Arquivo `raw/casas/referencias/praia-clube-foto-fonte.jpg`, uso somente referência.

## Prompts finais

### 23-av-joao-naves-de-avila-v2.png

Use case: stylized-concept. Image 1 PRIMARY actual Avenida João Naves de Ávila, Uberlândia, photo Daniel Nunes from municipal councillor Carrijo's 2011 news. Image 2 old tile for color/style only, its Manhattan-like towers and enormous red lanes are WRONG. Make new faithful illustrated board-game tile of this actual flat inland avenue, street-level slightly elevated three-quarter view. Focus on distinctive central BRT station from photo: low RECTANGULAR blue steel corner columns/frame, dark gray horizontal louvers, simple flat low roof, glass boarding windows with dark horizontal bars, ramp and metal pedestrian railing. A single ordinary blue local city bus alongside station, few small cars on normal asphalt traffic lanes, wide white zebra crossing at foreground, tall slender palms spaced along median, street trees and simple low buildings along avenue. Urban dimensions human-scale, not grand futuristic glass boulevard. No row of skyscrapers, no mountains, no coastline or ocean, no monumental architecture. Keep location's actual visual identity from photo, but no words/letters/numbers or logos. Style flat 2D printed board-game cartoon, BOLD thick clean dark outlines #24211c, soft cel shading only (not photoreal/3D), warm vibrant print colors, cream paper sky #fbf5e6, simple readable forms, cheerful daily commute, top area simple. Portrait 2:3, no border/frame/watermark.

### 36-praia-clube-v2.png

Use case: stylized-concept. Image 1 PRIMARY architectural/layout reference is actual Praia Clube sports/leisure complex Uberlândia, aerial photo credited Divulgação Praia Clube via LNF. Image 2 old tile is for cartoon colors only; generic resort composition is WRONG and must be replaced. Create new faithful portrait 2:3 bird's-eye three-quarter illustrated board-game tile of actual club, recognizable via three major features: large wide white circular shallow domed gym pavilion upper-left; connected polygonal leisure pools with colorful low children's splash toys and short red/yellow/blue slides near center foreground; huge rectangular turquoise competition swimming pool with clearly visible dark lane stripes lower-right/side. Include paved pool terraces, palm-lined walkways, green lawns, a few tiny cheerful visitors, low sports buildings, and the narrow muddy-brown Rio Uberabinha crossing horizontally behind pavilion/pools with trees along banks and small pedestrian bridge. Composition simplify photo's real layout, not imaginary hotel. Strictly inland urban club on flat terrain, no sea, coastline, beach landscape, granite mountains or monumental skyscrapers. Make dome and different pool shapes clearly visible and readable. A sports sand court if small, but swimming complex is primary. No brands/signs/text/letters/numbers/logos. Style flat 2D printed Brazilian board-game cartoon with BOLD dark outlines #24211c, simple readable shapes, soft CEL shading, warm vibrant colors, cream #fbf5e6 paper sky/background, cheerful. Not photographic detail or 3D render, no frame/border/watermark. Top area kept simple.

## QA-ENTREGA

Snapshot inicial em 2026-10-01. A produção está em andamento; arquivos ausentes neste relatório são pendências do momento, não falhas definitivas. `MAPA-ASSETS.json` relaciona os arquivos às posições reais de `../packages/shared/src/data/board.json`.

## Cobertura

- 40 posições do tabuleiro usam 37 ilustrações únicas. Sorte ou Revés compartilha a mesma imagem nas posições 2, 17 e 33; Previsão do Tempo nas posições 7 e 22.
- O centro do tabuleiro é uma imagem opcional, separada das 37.
- Seis opções de peão requerem seis modelos: Periquitão, Alexandre Pires, Grande Otelo, Victor & Léo, Viola caipira e Sabiá. Pela decisão mais recente do dono, Victor e Léo ficam juntos em uma referência e um GLB `victor-e-leo.glb`. As referências individuais anteriores são superadas para entrega.
- Pabllo Vittar foi retirada pelo dono e não integra o mapa.
- PNG de referência não é GLB. A conversão no Tripo, rig, animações e integração continuam pendentes.

## Verificação técnica inicial

Cabeçalhos PNG conferidos por leitura binária, sem modificar os originais. As referências presentes medem 1254 × 1254; casas piloto 1024 × 1536; versos de carta 1060 × 1484; logo 1536 × 1024. Essas proporções correspondem a 1:1, 2:3, 5:7 e 3:2 respectivamente.

O logo tem largura menor que os 2048 solicitados. O texto está correto e legível, mas deve-se registrar a resolução disponível antes da exportação final. Ampliar a imagem não recupera detalhes.

## Inspeção visual desta revisão

| Arquivo | Resultado |
| --- | --- |
| `raw/logo/logo.png` | Texto “BANCO IMOBILIÁRIO” e “UBERLÂNDIA” correto, incluindo acentos; composição inteira. |
| `raw/peoes/alexandre-pires-referencia.png` | Corpo inteiro, braços separados, sem letras indevidas; referência de conceito. Semelhança por fotografia não foi validada nesta revisão. |
| `raw/peoes/grande-otelo-referencia.png` | Corpo inteiro, braços separados, figurino e expressão consistentes com o prompt; sem letras indevidas. Semelhança por fotografia não foi validada nesta revisão. |
| `raw/estacoes/matinho-seco-referencia.png` | Vegetação e solo inteiros, margem suficiente e sem letras. |
| `raw/estacoes/boi-rodeio-referencia.png` | Boi e cavaleiro inteiros, pose e cores coerentes; sem letras. Conversão exige conferir o verso e a geometria composta. |
| `raw/estacoes/palco-sertanejo-referencia.png` | Palco e dois cantores genéricos inteiros; instrumentos e caixas presentes, sem letras. A geometria composta exige conferência no Tripo. |
| `raw/estacoes/poste-cemig-referencia.png` | Cabos cortados nas duas bordas. Revisar referência antes do Tripo para terminar os cabos dentro do quadro ou removê-los. |

Casas piloto e cartas estão com o agente `revisar_cartas_lugares`; Victor, Léo e Sabiá com `revisar_peoes`. Os pareceres desses agentes complementam este snapshot.

## Para entregar os modelos e integrar

1. Selecionar a referência aprovada de cada modelo, preservando originais e variantes.
2. Exportar GLB com textura embutida. Peões precisam de esqueleto e clips `parado`, `pulando`, `comemorando` e `triste` (ou arquivos separados com esses sufixos).
3. Conferir frente, costas, mãos, instrumentos e limites do objeto na visualização 3D; parâmetros sugeridos: 10 a 30 mil polígonos e texturas 1024 ou 2048.
4. Produzir derivados WebP e GLB comprimido na integração; conservar os PNGs de `raw/`.
5. Testar leitura das casas em escala de tabuleiro e das notas/cartas em tela pequena. Nome, preço e faixa de cor das casas são desenhados pelo jogo.
6. Conferir fundos de telas em retrato e paisagem, mantendo áreas livres para textos, QR e controles.

Este mapa não altera o tabuleiro, o cliente ou as regras do projeto.

## Prompt de correção do poste

Usar a referência existente como entrada, preservando identidade e aparência de brinquedo:

> Edit this toy miniature Brazilian streetlight reference. Keep the concrete pole, sad unlit lamp, small puddle, gray background, proportions and materials. Replace the power cables that run off both image edges with two very short cable sections ending visibly beside the insulators, entirely inside the image. Center the whole miniature with at least 10 percent clear margin on every side. No cable, lamp, puddle or other part may touch or cross the image edge. No text, logo, watermark or ground shadow. Square PNG.

O agente principal executará a correção ao concluir a fila. Preservar o original e registrar variante revisada.

## Atualização: companhias e centro entregues

Geradas e conferidas: Terminal (05), Aeroporto (15), Rodoviária (35), CEMIG (12), Algar (25), DMAE (28), Praia Clube (36) e centro opcional. Sete imagens 1024 × 1536 e centro 1254 × 1254 (abaixo dos 2048 solicitados), todas PNG com proporção correta e sem letras/números visíveis. Relógio do Terminal usa marcas sem dígitos; o centro conserva uma área creme livre para logo. Registro dos prompts em `GERACAO-COMPANHIAS.md`.

Estas imagens são interpretações simbólicas dos serviços e lugares conforme os prompts; skyline, pontes e fachadas não foram validados como reprodução arquitetônica de Uberlândia. O centro é um mapa ilustrativo imaginado.

O mapa foi atualizado para preferir variantes `-v2`/`-v3` presentes. Para o estudante, a direção atual é menino pré-adolescente nerd brasileiro com óculos, cabelo curto comum, camiseta verde musgo e mochila; preferir `estudante-referencia-v3.png` quando disponível. A menina inicial e a v2 considerada anime pelo dono são conceitos superados.

## Marcos reconhecíveis: Tibery e Afonso Pena revisados

`raw/casas/19-tibery-v2.png` substitui o teatro inventado do conceito inicial. Referências visuais diurnas: [Diário de Uberlândia](https://diariodeuberlandia.com.br/noticia/30591/inscricoes-para-uso-do-teatro-municipal-de-uberlandia-terminam-nesta-quinta-3), arquivo `raw/casas/referencias/teatro-diario.jpg` (800 × 533, prédio inteiro em três quartos); [MRV](https://sonharemorar.mrv.com.br/o-que-fazer-em-uberlandia/), `raw/casas/referencias/teatro-mrv.webp` (1000 × 667, apoio de alturas/volumes). A foto noturna anterior rejeitada não foi usada. O portal da Prefeitura bloqueou download direto das fotos com Access Denied; a [página oficial](https://www.uberlandia.mg.gov.br/prefeitura/secretarias/cultura-e-turismo/equipamentos-culturais/) confirma o equipamento e endereço no Tibery.

Prompt aplicado: nova ilustração cartoon Bloco B, retrato 2:3, com identidade arquitetônica das duas fotos; cilindro branco grande e alto atrás, cilindro menor e baixo à frente, entrada oval horizontal e rampa angular; rua com faixa, gramado e palmeiras; céu creme simples para rótulos. Proibidos arco inventado, fachada triangular, montanhas rochosas, skyline carioca, mar, lago e ponte monumental; sem texto ou moldura. Inspeção confirma os cilindros e entrada reconhecíveis e terreno urbano plano.

`raw/casas/24-av-afonso-pena-v3.png` usa a foto clara `raw/casas/referencias/praca-tubal-mrv.webp` (1024 × 683), da mesma página MRV. A [Prefeitura](https://www.uberlandia.mg.gov.br/prefeitura/secretarias/cultura-e-turismo/patrimonio-historico/bens-tombados-e-registrados/praca-tubal-vilela/) confirma que existe concha acústica, mas a concha monumental da primeira imagem era uma interpretação não validada. A revisão escolhe o ponto de vista da foto: espelho retangular com busto, árvores colunares e palmeiras, caminhos geométricos e prédio cilíndrico ao fundo.

Prompt aplicado: nova ilustração Bloco B, 2:3, preservando piscina rasa retangular, busto em pedestal com placa vazia, árvores altas estreitas, palmeiras, caminhos listrados, bancos, pombos, pedestres e edifício cilíndrico reconhecível; avenida lateral e terreno plano. Sem inventar concha enorme, montanhas, skyline do Rio, mar, ponte monumental, letras ou moldura. A interpretação é cartoon, mantendo os marcos reconhecíveis da referência.


## Snapshot consolidado

Manifest registra 75/75 conceitos raster gerados. MAPA-ASSETS.json usa selectedFile do manifest no snapshot e orienta reler essa fonte na integra??o. A posi??o 30 usa `raw/casas/30-va-para-a-cadeia-v2.png`; revis?o conclu?da pelo agente principal contra a foto enviada pelo dono, com uniforme caqui PMMG e carro branco com faixas azul, amarela e vermelha. Estudante selecionado ? v4, conforme manifest. GLBs, anima??es, compress?o e integra??o permanecem pendentes.

Afonso Pena v3 removeu marcas de letras da loja ? esquerda copiadas da refer?ncia. Edi??o integrada image_gen com mudan?a ?nica: manter todos os detalhes e preencher a placa de vermelho liso sem escrita. Inspe??o final: sem letras, formato retrato correto. Tibery v2 e Afonso v3 medem 1024 ? 1536.

Snapshot final: 75/75 conceitos raster presentes, 96 PNGs de originais e variantes conforme invent?rio consolidado do agente principal. N?o h? gera??o raster pendente nesta entrega. Modelos GLB e integra??o permanecem pendentes.

## Revisao posterior: centro e consumo da arte

O centro original continha teatro inventado e geografia rochosa inadequada. Criada raw/casas/centro-tabuleiro-v2.png, com teatro real, HC-UFU atual e Praca Tubal Vilela a partir de fotografias, sem rio monumental/chapadas. Fontes, prompt exato e limitacoes em GERACAO-CENTRO-V2.md. Saida 1254 x 1254; composicao urbana com area creme para logo, sem precisao cartografica.

Criado TABULEIRO-PREVIEW.html com as 40 posicoes e variantes selecionadas do inventario. AUDITORIA-INTEGRACAO.md distingue esse preview do app, que ainda usa canvas, emojis e fundos provisorios em ../packages/client/. Nenhum arquivo fora de assets foi alterado.

## REVISAO-ALGAR-V2

Gerada em01/10/2026 pela ferramenta integrada imagegen; inspecionada visualmente antes de entrega. Arquivo `raw/casas/25-algar-telecom-v2.png`, PNG1024×1536 (2:3). Originais preservados; manifest e galeria não alterados.

## Fontes e referência

[MinhaOperadora,31/08/2020](https://www.minhaoperadora.com.br/2020/08/queremos-ser-a-primeira-escolha-do-cliente-diz-algar-telecom.html), legenda expressa 'Sede da Algar Telecom emUberlândia/MG'. [JPEG1536×1024](https://www.minhaoperadora.com.br/wp-content/uploads/2020/08/Algar-Telecom_Uberlandia-1536x1024.jpg), cópia `raw/casas/referencias/algar-telecom-uberlandia-2020.jpg`.

Referência exclusivamente de estilo: `raw/casas/28-dmae-v2.png`, céu/nuvens creme, contorno escuro e acabamento urbano2D. Foto de cada edifício inspecionada e enviada separadamente, sem intercambiar fachadas.

## Inspeção e limites

Mantém volume retangular com revestimento cinza horizontal, caixilhos brancos térreos, entrada/marquise plana, árvores e estacionamento em perspectiva3/4 real. Retira torre, telefones flutuantes, cabos arcoíris, rio e ponte. Fachada distinta da DMAE e da Cemig. Nenhum texto, watermark ou números legíveis encontrados. 2020 é data da publicação, não captura comprovada. A vista não é vistoria atual nem identifica todas as áreas da sede. AlgarTelecom distinta do campus AlgarTech; nenhuma mistura arquitetônica. Letreiro removido por regra semtexto; identificação do título é responsabilidade da interface.

## Prompt integral

```text
Create one portrait 2:3 boardgame tile illustration of the REAL Algar TELECOM headquarters in Uberlândia Brazil. First input is exact ARCHITECTURE reference, second is STYLE ONLY DMAE game illustration, never copy DMAE red screen or cream frame. Show street-level three-quarter view of the photographed rectangular two-storey headquarters: large boxy upper volume clad in closely spaced horizontal silver gray metal ribs, clean straight flat roof and sharp square corner; lower floor white framed broad rectangular window grids and glass entry with a modest projecting white flat entrance canopy near right. Preserve the photographed actual proportions and distinctive metal cladding, do not use AlgarTech campus or futuristic tower. Surrounding ordinary broadleaf green trees and small palm near left, paved parking/street foreground with two to three compact white/silver cars, small practical sidewalk. Large warm cream/light blue sky with cream clouds in upper third, building middle and lower region at recognizable street scale. A blank white rectangular facade sign may remain without text or logo. Fresh clean detailed 2D urban illustration, dark crisp warm outlines #24211c, warm cream #fbf5e6 highlights, restrained soft cel shading, moderate details matching STYLE reference. Human figures if present tiny with normal proportions. No sci-fi, antennas added, floating phones, glowing cables, rainbow ribbons, giant symbols, rivers, mountains, bridges, imaginary skyline. NO letters, company names, numbers, logos, signatures, watermarks or text anywhere. Fill entire portrait canvas without border or title.
```

## REVISAO-CADEIA-JACY

Pedido do dono: ajustar somente a casa 10, mantendo a casa 30 com policial e viatura mineiros já aceita. Pesquisar o presídio conhecido na cidade.

Referência escolhida provisoriamente: entrada do Presídio Professor Jacy de Assis, identificada no Diário de Uberlândia. Foto publicada em 2020, não apresentada como captura atual de 2026. Arquivo `raw/casas/referencias/jacy-assis-fachada.jpg`.

Fonte: https://diariodeuberlandia.com.br/noticia/27259/presidio-jacy-de-assis-isola-bloco-com-caso-suspeito-de-covid-19

Saída: `raw/casas/10-cadeia-v2.png`, quadrada. Ferramenta integrada image_gen. Referência de estilo: Pacaembu v2. Inspeção confirmou muros claros, portão, torre salmão, postes, visitantes em roupas comuns e arquitetura próxima da fotografia. Novo desenho prioriza fachada real e escala humana próxima das demais casas, sem vila medieval e trajes europeus. A casa 30 com policial e viatura foi preservada.

Prompt:

Use case: illustration-story. Create a NEW square PNG board-game corner illustration for 'Cadeia, só visitando', based on the attached REAL entrance photo of Presidio Professor Jacy de Assis, Uberlandia Minas Gerais. Image1 identity: maintain broad low off-white/gray concrete perimeter wall, pedestrian doorway left, main centered gray metal vehicle gate, terracotta low roofs visible behind wall and a plain salmon rectangular guard tower behind right of gate, ordinary concrete utility poles and overhead wires, asphalt street in foreground with subtle red-earth shoulder. Simplify the actual photograph for a cheerful board-game visual. View entrance in three-quarter street-level composition with whole facade comfortably framed. A few orange cones and simple yellow-black low barriers at entrance, not dominant. A small everyday Brazilian visitor couple in ordinary contemporary casual T-shirt/jeans/clothing, standing on sidewalk left, one carrying a modest basket of pao de queijo. Architecture is main subject, people small and realistically proportioned cartoon like other neighborhood street images, no giant caricature foreground heads. THIS IS NOT medieval stone jail, European village, striped comic convict scene or folk costume. No police officer, no police vehicle, no weapons. Art style matching current Uberlandia neighborhood illustrations: clean dark brown-black ink outlines #24211c, warm cream paper undertone #fbf5e6, flat 2D illustrated city scene, softly simplified cel shading, limited realistic texture, warm sunlit color palette, readable architecture, no 3D renders or anime/chibi faces. Upper15percent quiet cream-tinted sky for title overlay. Blank name signs: no typography letters numbers prices logos or watermarks, no border. Square1024x1024orhigher. Use reference only for publicly visible facade identity, not an exact map or interior.

## REVISAO-CANAA-V2

Entrega: `raw/casas/08-jardim-canaa-v2.png`, PNG 1024 × 1536. Ferramenta integrada image_gen, uma chamada, preservando o conceito inicial.

Referência de identidade usada: [Ivan Negócios, área 53122 no Jardim Canaã](https://www.ivannegocios.com.br/alugar/Uberlandia/Terreno/Area/Jardim-Canaa/53122), foto do anúncio identificada em 25/03/2025, arquivo `raw/casas/referencias/canaa-ivan-53122.webp`, 1400 × 1050. Inspecionada antes da geração: entroncamento asfaltado, ilha baixa gramada, casas térreas, muro, esquina com lote gramado e rua em declive leve. Não se conhece o nome exato da via; a identificação de bairro vem do anúncio.

Também pesquisada e arquivada a foto do [Terminal Canaã no Diário do Transporte](https://diariodotransporte.com.br/2022/04/02/entrou-em-funcionamento-neste-sabado-02-o-novo-terminal-de-onibus-canaa-em-uberlandia-mg/), publicada em 02/04/2022: `raw/casas/referencias/canaa-terminal-diario.jpg`, 1024 × 683. Inspeção confirma cobertura branca e fachadas azuis. Não utilizada na geração para não inventar proximidade espacial entre terminal e a esquina da foto residencial.

Prompt aplicado:

```text
Use case: stylized-concept. NEW portrait2:3 PNG1024x1536 printed board illustration of JARDIM CANAA NEIGHBORHOOD in Uberlandia. Actual identified neighborhood street photo is architectural identity reference. Preserve ordinary broad paved intersection/roundabout with low grass traffic island in foreground, a gently descending side street on left (modest slope, NOT a hillside village), single-storey simple red/cream/gray homes with low tile roofs and white metal gates, a small grassy corner lot and low concrete walls, concrete utility poles with simplified cables, a few modest shade trees and palms behind houses. Same local streetscape configuration, not an invented monument or university. Two small pedestrians and a parked compact car. Improve cleanliness and warm cheerful daylight without making neighborhood luxurious. Detailed urban FLAT 2D cartoon like recent Santa Monica27/Marta Helena14: bold clean dark outlines #24211c, soft cel shading, warm print palette on cream #fbf5e6, simple cream sky upper quarter for labels. No photorealistic texture, no 3D toy render, no fantasy Mediterranean houses, no rocky mountains, no river, no skyscraper skyline, no rural dirt roads. All signboards are blank, no letters, logos, numbers, watermark, frame or border. Do not copy rental advertisement text.
```

Inspeção final: rua asfaltada, canteiro baixo, casario térreo e muros reconhecíveis como interpretação da referência. Contornos e céu creme compatíveis com as últimas revisões urbanas. Sem letras visíveis, montanhas ou vila fantasiosa. A imagem é uma interpretação cartoon e não um levantamento urbano. Seleção no inventário fica com o agente principal.

## REVISAO-CEMIG-V2

Gerada em01/10/2026 pela ferramenta integrada imagegen; inspecionada visualmente antes de entrega. Arquivo `raw/casas/12-cemig-v2.png`, PNG1024×1536 (2:3). Originais preservados; manifest e galeria não alterados.

## Fontes e referência

[Diário de Uberlândia, 15/02/2018](https://diariodeuberlandia.com.br/noticia/15631/campanha-de-negociacao-da-cemig-termina-nesta-sexta), foto identificada da agência Av.João Pinheiro1373, Reprodução/Street View. [JPEG](https://diariodeuberlandia.com.br/images/noticias/15631/15022018190844_Cemig_Uber.jpg), cópia `raw/casas/referencias/cemig-uberlandia-diario-2018.jpg`,763×385. Endereço corroborado pelo [PortalMG](https://www.mg.gov.br/instituicao_unidade/agencia-de-atendimento-588) e [portfólio oficial Cemig2021](https://www.cemig.com.br/wp-content/uploads/2021/04/anexo-e-portifolio-de-imoveis-28-04-21.pdf).

Referência exclusivamente de estilo: `raw/casas/28-dmae-v2.png`, céu/nuvens creme, contorno escuro e acabamento urbano2D. Foto de cada edifício inspecionada e enviada separadamente, sem intercambiar fachadas.

## Inspeção e limites

Mantém agência térrea creme, fascia metálica horizontal, janela ampla à esquerda/entrada direita, poste e escala de rua. Retira lâmpada gigante, torres de transmissão, rio e skyline imaginados. Pessoas e carro normais, contornos escuros e nuvens creme coerentes com DMAEv2. Nenhum texto, watermark ou números legíveis encontrados. Foto antiga e data de captura não determinada; endereço documentado não comprova fachada imutável em2026. Trata-se da agência local, não sede corporativa emBelo Horizonte nem subestação. Orelhão antigo omitido. Pequeno símbolo verde é um detalhe gráfico neutro, sem lettering oficial.

## Prompt integral

```text
Create a single portrait 2:3 illustration of the real CEMIG customer agency on Avenida João Pinheiro 1373 in Uberlândia Brazil. First input is ARCHITECTURE reference, second input is STYLE ONLY (DMAE), do not copy DMAE facade. Eye-level street view of the modest one-storey pale yellow cream agency: very broad horizontal silver ribbed fascia across top, broad dark glazed storefront window to left, recessed dark glass entry on right, square pale structural columns and shallow flat canopy. Blank white signboard centered on silver fascia with a small plain green geometric patch but NO lettering. Normal flat paved sidewalk, narrow planted strip with small shrubs, ordinary utility pole and intact overhead wires, one compact white car parked at curb and two small ordinary people approaching entrance. Portrait composition broad warm cream/light blue sky and cream clouds upper third, actual low agency central/lower region, street foreground. Architectural proportions faithfully derived from photo, not highrise headquarters. Clean detailed urban 2D illustration matching style input, dark warm crisp outlines #24211c, warm cream highlights #fbf5e6, soft cel shading, moderate urban detail, no photorealism or 3D. No sci-fi, giant bulbs, pylons, mountains, river, skyline, bridges, symbolic floating objects. No text, numbers, letters, logos or watermark anywhere; remove all photo text. Do not replicate obsolete payphone as a landmark. Fill portrait canvas, no border/title.
```

## REVISAO-DMAE-SEDE

Saída: `raw/casas/28-dmae-v2.png`, portrait 2:3. Original preservado.

Fonte institucional recente: [Prefeitura, 03/12/2025](https://www.uberlandia.mg.gov.br/2025/12/03/dmae-sedia-reuniao-ordinaria-do-cdn-assemae-hoje-3-e-amanha-4/), foto FOTO-SEDE-DMAE-2025. O servidor negou download da foto original; arquivo de tentativa não é referência válida. A busca de imagens confirma sede da Av. Rondon Pacheco 6400, Tibery, painel superior vermelho perfurado, base cinza e janela de moldura branca.

Referência realmente baixada e inspecionada: foto G1 hospedada no CDN, [republicação Rastro101](https://www.rastro101.com.br/noticia/25184/por-suspeita-de-fraudes-em-licitacoes--operacao-contra-quadrilha-cumpre-mandados-na-sede-do-dmae-em-uberlandia), caminho CDN com /2023/, data exata de captura não estabelecida. Local: `raw/casas/referencias/dmae-sede-foto-2023.jpeg`. É a mesma sede e identidade de fachada constatada na fonte municipal de 2025; não afirmamos captura em 2026.

Referência de estilo: `raw/casas/27-santa-monica-v2.png`. Ferramenta imagegen integrada, uma chamada.

Prompt:

Create a portrait 2:3 finished board-game architectural illustration of the actual DMAE administrative headquarters, Avenida Rondon Pacheco 6400, Tibery, Uberlândia Brazil. First reference is real photographed facade: faithfully reproduce its long low rectangular volume, upper rust-red perforated metal/brise-soleil screening with visible regular cutouts, gray irregular rectangular stone-panel lower facade, ONE striking large projecting white rectangular frame around dark glazed window above midline, shallow grassy landscaped bank with ornamental grasses. Three-quarter low pedestrian view lets characteristic facade fill middle of portrait, with warm cream clouds/light blue sky above and sidewalk/grass in foreground. Remove ALL lettering, DMAE sign, blue award ribbon plaques, logos and text, leaving blank gray wall; game provides labels. Include maybe two very small casually dressed pedestrians near distant entrance for scale. Do not invent water towers, sewage treatment tanks, mascot droplets, giant faucets, dump trucks or pipes; this is the real distinctive administrative headquarters. Second reference is style only: sophisticated 2D Brazilian urban architecture illustration, clean dark ink outlines, warm cream paper highlights, cel-shaded rust red/gray/green, measured details, sunny daytime. Do not copy storefronts. NO 3D render, rural village, mountains, coast, fantasy building, numbers, borders or captions. Edge to edge portrait PNG.

Limites: interpretação ilustrada de fachada, sem precisão de levantamento arquitetônico. Letras e placas omitidas conforme padrão do jogo; identidade vem da arquitetura.

QA visual concluído: composição 2:3, fachada vermelha perfurada e base de painéis cinza correspondem à fotografia, moldura branca saliente claramente preservada, sem textos ou adereços industriais genéricos. Estilo coerente com Santa Mônica v2.

## REVISAO-JOAO-NAVES-V4

Arquivo: `raw/casas/23-av-joao-naves-de-avila-v4.png`.

Referência inspecionada: `raw/referencias/joao-naves-pampulha2024.jpg`, fotografia de Cleiton Borges/Secretaria de Governo e Comunicação da Prefeitura de Uberlândia, publicada na matéria de 16/04/2024 [ViaTrolebus](https://viatrolebus.com.br/2024/04/urberlandia-recupera-pavimento-para-onibus/). A matéria identifica a primeira intervenção no corredor João Naves na estação13 Pampulha, perto da Avenida João Balbino. A fotografia mostra avenida ampla, canteiro gramado com árvores, estação ao fundo e comércio baixo à direita. Não é fotografia de2026.

Imagem original: https://viatrolebus.com.br/wp-content/uploads/2024/04/Obras-recapeamento-estacoes-corredor-Joao-Naves-inicio-15-04-2-1536x1024-1.jpg

Correção de identidade: o dono rejeitou o enquadramento anterior perto do CenterShopping por remeter à Rondon. A geração dessa proposta está arquivada em `raw/referencias/joao-naves-center-variante-descartada.png`; não deve ser selecionada como casa23.

Prompt: criar ilustração vertical2:3 da avenida usando estritamente a fotografia fornecida; manter avenida reta larga, canteiro gramado e arborizado à esquerda, pista oposta além do canteiro, pequenos estabelecimentos claros à direita, estação metálica discreta ao fundo e postes curvos. Remover máquinas, trabalhadores, cones, faixas e publicidade das obras. Acrescentar ônibus azul pequeno e dois carros como interpretação de funcionamento cotidiano. Sem CenterShopping, marcos inventados, montanhas, torres grandes ou palmeiras inventadas. Cartoon2D coeso, contornos escuros limpos, formas simples, cel shading suave, cores quentes, papel creme, topo simples, sem texto, números, moldura ou textura fotográfica.

Limite: reconstrução artística de trecho documentado em2024 sem obras, não registro literal do estado de2026. Ônibus/carros são composição ilustrativa, não objetos da foto original.

## REVISAO-JOAO-PINHEIRO

Arquivo selecionado: `raw/casas/21-av-joao-pinheiro-v2.png`.

Referência escolhida pelo dono, captura de Street View fornecida na conversa e preservada em `raw/casas/referencias/joao-pinheiro-usuario.png`. Mantidos esquina azul, torre bege e salmão, comércio de veículos à direita, faixa de pedestres e perspectiva da rua. Removidas marcas, nomes das lojas e interface do mapa. Inspeção visual confirmou esses elementos e enquadramento 2:3; a estilização saiu mais detalhada que um cartoon simples.

Geração pela ferramenta integrada image_gen. Prompt:

Use case: illustration-story. Create a NEW portrait 2:3 board-game tile illustration of Avenida Joao Pinheiro, Uberlandia, Minas Gerais, using attached USER STREETVIEW photo as the exact place-identity reference. Preserve recognizable street-level composition: straight nearly level ordinary urban asphalt road receding into center, foreground zebra crossing; on LEFT a distinctive low blue-painted corner commercial building with white barred windows, corrugated awning and adjacent blue storefronts, behind it a tall beige apartment tower with terracotta salmon-colored vertical strip and balconies; on RIGHT a long dark charcoal auto dealership warehouse with open glazed bays and several parked cars, sidewalk; ordinary concrete utility poles and overhead wires, a leafy tree further along, low mixed buildings into distance. This is inland Uberlandia's lived-in commercial avenue. No monumental avenue, colonial town, skyscraper metropolis, beach, rocky mountains or fabricated landmark. Translate photo into cohesive flat 2D Brazilian board-game cartoon: bold dark outlines #24211c, simplified readable shapes, warm saturated paint palette, cream #fbf5e6 paper, light cel shading. Warm daylight, not cinematic photorealism. Retain architectural proportions and placement enough to recognize the actual reference. Recompose photo into portrait with top15percent quiet cream-tinted sky for title overlay. No typography at all: remove dealership names, streetview road labels, Google watermarks/UI and numbers; use blank signs. No borders. Output PNG1024x1536.

## REVISAO-LUIZOTE-V3

Selecionar `raw/casas/06-luizote-de-freitas-v3.png`. Ferramenta integrada image_gen, uma call, originais/v2 preservados. Manifest e galeria intactos.

## Foto real e certeza

Foto de imóvel comercial explicitamente no bairro Luizote de Freitas, Uberlândia, referência Ivan Negócios63871: https://www.ivannegocios.com.br/alugar/Uberlandia/Comercial/Comodo/Luizote-de-Freitas/63871 . Página indexada identifica bairro; abertura via web teve erro de decodificação. Foto baixada da URL exposta pelo image search e inspecionada: `raw/casas/referencias/luizote-comercio-foto.webp`. A URL contém10/03/2023, porém data exata da captura e fotógrafo não confirmados. Uso apenas referência, não redistribuir foto como asset final.

Av.José Fonseca e Silva confirmada no bairro por fonte municipal01/09/2026: https://www.uberlandia.mg.gov.br/2026/09/01/settran-informa-interdicao-parcial-em-trecho-de-via-no-bairro-luizote-de-freitas-a-partir-desta-quarta-2/ e notícia do cruzamento com ruaPauloLuísRotelli29/06/2022 https://www.uberlandia.mg.gov.br/2022/06/29/settran-implementa-melhorias-no-transito-do-bairro-luizote-de-freitas/ . Foto municipal não baixável (servidorAccessDenied). Não afirmamos que imóvel63871 se situa nessa avenida, só bairro identificado. Fonte usada é esquina comercial do bairro, não outra cidade.

## Direção e QA

Direção ilustrada urbana de Santa Mônica v2, sem vila colonial/casinhas rurais. Foto preserva edifício branco de esquina doisandares, sacada, portasazuis/toldoverde e fiação; entorno simplificado para jogo, não panorama documental. Texto/marcas da loja removidos.

## Prompt final

Use case: stylized-concept. Image1 PRIMARY real architectural reference: commercial street corner property explicitly identified in Luizote de Freitas neighborhood, Uberlândia, Brazil. Image2 STYLE reference approved Santa Mônica v2 urban illustrated architecture. Replace previous rural/colonial imagined Luizote look with contemporary real URBAN neighborhood. Portrait2:3 board-game illustration, street-level diagonal corner view widening the photo slightly. Main subject is photo's ordinary two-storey white/cream rectangular corner masonry building with modest upper balcony metal rail, dark trim at ground level, blue roller shutter, green awning, neighboring one-storey shop bays with simple blue/yellow fascia, concrete sidewalks with accessible ramp at corner, normal asphalt intersection/zebra crossing, overhead electrical cables and actual plain utility poles. Clean moderately cared-for everyday appearance, not dilapidated, not luxury. Add a few small contemporary pedestrians shopping on sidewalk, one modest fruit display inside a neighboring commercial doorway, compact cars at curb; humans subordinate to architecture like style reference. Keep street flat and urban, buildings continue on level ground behind, a few street trees. No rural cottages, colonial church, cobblestones, rooftop terracotta village, hills, bay/coast/ocean, Sugarloaf/mountains, kite children or folkloric costumes. Preserve real photo building silhouette and shop shapes, do not invent monument. STYLE match input2: clean 2D Brazilian urban architectural illustration, readable dark contours #24211c, simplified cel shading, warm cream/pale ochre buildings, vibrant blue/green accents, cream paper #fbf5e6 atmospheric sky with soft blue clouds, generous quiet upper area. No 3D, photo texture or anime. Remove every word/number/sign logo from real photo; commercial fascias blank, do not show rental adverts, phone numbers, battery-brand names, letters, text or watermark. No frame/border.

## REVISAO-RODOVIARIA-V3

Arquivo gerado: `raw/casas/35-rodoviaria-v3.png`. Originais preservados. Manifest e galeria não alterados.

Referência inspecionada: `raw/casas/referencias/rodoviaria-foto-fonte.jpg`, fotografia de Fernando Stankuns [no Flickr](https://www.flickr.com/photos/stankuns/50351368178), captura declarada27/11/2019, publicação17/09/2020, conforme registro preexistente RODOVIARIA-QA-PROMPT.md. A foto pequena500x333 mostra cobertura de conchas de concreto, pilares retangulares e baias do Terminal Rodoviário Presidente Castelo Branco em Uberlândia. Não é fotografia recente nem de2026.

Pesquisa de apoio encontrou fotografia Kelvin Silva Caovila Santos de24/06/2023, [ÔnibusBrasil11730927](https://onibusbrasil.com/kelvincaovila/11730927), e Jonas Miranda de09/10/2024 [ÔnibusBrasil12473235](https://onibusbrasil.com/belempa/12473235), com estrutura correspondente. Downloads recusados: não entraram como imagens de geração. Fonte municipal [Como chegar](https://www.uberlandia.mg.gov.br/prefeitura/secretarias/cultura-e-turismo/turismo/como-chegar/) também identifica o terminal, mas o download da foto oficial foi bloqueado. `rodoviaria-operadora-foto.jpg` é foto aérea do estádio, inspecionada e descartada como referência.

Prompt: redesenhar a fotografia real como casa vertical2:3; manter conchas amplas mas discretamente curvas de concreto, pilares retangulares cinza e perspectiva diagonal moderada das baias, pavimentação simples; três ônibus, amarelo/verde, branco/azul e branco/laranja; cinco ou seis passageiros pequenos de proporção cotidiana com bagagem. Arquitetura principal, sem personagens enormes ou multidão. Reduzir exagero da cobertura da v2. Topo creme simples, contornos escuros marcados, paleta creme quente, cel shading e detalhe moderado, cartoon urbano2D; sem textura fotográfica, render, arquitetura futurista, torre de relógio, ponte, morros, barracas decorativas, letras, números, logotipos ou moldura.

Limite: reconstrução artística a partir de referência arquitetônica de2019, não documentação literal do estado2026. Cores e quantidade de ônibus/pessoas são composição ilustrativa. Foto original permanece somente como referência, com direitos do fotógrafo preservados.

## REVISAO-ROOSEVELT-PARIS

Arquivo: `raw/casas/11-presidente-roosevelt-v3.png`. Imagem quadrada, inspecionada visualmente.

Fonte local: [TV Integração/Globoplay](https://globoplay.globo.com/v/13624435/), reportagem “Paris no Roosevelt?”. Descrição confirma quadra esportiva, academia ao ar livre e pista de skate. Quadro baixado de https://s01.video.glbimg.com/x720/13624435.jpg, salvo em `raw/casas/referencias/roosevelt-praca-paris-tv.jpg`. Data exata de gravação não estabelecida. A foto mostra aparelhos verde/amarelo, caminhos avermelhados, árvores adultas e mureta azul da quadra; esses elementos foram preservados na interpretação. Não se pretende planta cadastral da praça; pista de skate não ficou destacada no enquadramento.

Ferramenta: imagegen integrado, uma chamada. Referência de estilo: Santa Mônica v2. Original Roosevelt v2 preservado.

Prompt:

Create a SQUARE 1:1 board-game illustration of the real Praça Paris (Praça Clarinda de Freitas) in Presidente Roosevelt, Uberlândia, Brazil. First reference is the actual location from TV: preserve the modest local park, green-and-yellow tubular outdoor exercise/play equipment on reddish paved pads, broad mature trees, gently sloping grass, blue painted low sports court wall with chain-link fence, plain residential buildings behind and regular utility poles. Remove TV overlays, reporter and all writing. Show a welcoming daytime scene from pedestrian height with park paths and a few small casually dressed residents exercising/walking; blue court visible in background. Skate area may be a small ordinary concrete ramp at side, no elaborate invented stadium. Real inland Uberlândia environment, flat low urban horizon. SECOND reference is STYLE ONLY: polished 2D illustrated Brazilian urban architecture, dark clean contours, cel shading, warm paper cream highlights, muted greens, terracotta and blue, restrained detail and cream sky with some pale blue. Do not copy its storefront scene. This replaces the third reference church entirely, using real park instead. NO Paris France, Eiffel tower, European architecture, monumental fountain, water/ocean, mountains, 3D rendered village, letters, captions, logos, numbers, frame or border. Square composition edge-to-edge, finished PNG.

QA: sem texto, logos, monumentos franceses, litoral ou relevo montanhoso. Equipamentos e quadra coerentes com foto real; ilustração urbana 2D com contornos escuros e tons creme.


## Correção de proporção — v4

A casa 11 é um imóvel de tabuleiro em proporção 2:3, e não um canto. Por isso `11-presidente-roosevelt-v3.png` (quadrado) foi superado por `raw/casas/11-presidente-roosevelt-v4.png`, recomposto em retrato, mantendo a referência real e a identidade da Praça Paris. V3 permanece como histórico.

Prompt v4 (imagegen integrado, uma chamada de edição):

Recompose the FIRST illustration as a VERTICAL PORTRAIT image exactly 1024x1536 pixels, aspect ratio 2:3, for a board-game property tile. Preserve this real Praça Paris in Presidente Roosevelt Uberlândia, its recognizable yellow-and-green tubular equipment and seesaw in foreground, tree on right, red-brown paths, modest grassy bank, blue low sports court wall with wire fence to right, residents and low urban buildings. Second reference is actual place for identity only, remove its TV text and reporter. Do not crop the equipment off, fit key scene naturally in vertical composition by moving its elements closer and extending scene vertically. Upper third should have warm paper-cream sky and cream clouds with restrained pale blue, mature canopy at upper right, clean dark ink architectural outlines and 2D cel-shaded urban illustration consistent with current art. No Paris France symbols, Eiffel tower, European architecture, text/logos/labels/borders, mountains or sea. Output must be PORTRAIT 2:3 1024x1536, never square. Preserve location rather than introduce new buildings.

QA v4: dimensões verificadas 1024 × 1536 (2:3); equipamentos completos, quadra azul e árvores reconhecíveis. Céu azul com nuvens creme; identidade mantida e composição vertical inspecionada. Sem textos ou símbolos franceses.

## Nova fotografia do usuário — v5 selecionada

Opção mais recente: `raw/casas/11-presidente-roosevelt-v5.png`. V4 permanece como histórico e foi superada pela revisão baseada na nova foto fornecida pelo usuário, identificada por ele como Praça Paris. Não foi estabelecida data de captura nem metadado independente de localização dessa fotografia.

A nova referência destaca amplo gramado, palmeiras altas à esquerda, caminho avermelhado e pista de skate com módulos azuis e rampas amarelo-azul. A revisão prioriza esses elementos e omite quadra e academia, que não aparecem nessa foto. Geração realizada pelo agente principal com imagegen integrado e a fotografia recente anexada (`num_last_images_to_include: 1`), em retrato 2:3 solicitado como 1024 × 1536. O agente principal inspecionou a saída e confirmou fidelidade visual às rampas/skatepark.

Prompt exato v5:

Create a polished portrait 2:3 board-game tile illustration, exact 1024x1536 pixels, using the attached user-provided photograph as the precise place reference for Praça Paris (Praça Clarinda de Freitas) in Presidente Roosevelt, Uberlândia, Brazil. Faithfully preserve the prominent skatepark layout: broad green lawn in foreground and left, tall palms on the left, reddish paved walking path curving across the lawn, central skate area with blue side walls and a yellow-and-blue pair of curved ramps, small low residential buildings and trees across the horizon, open inland Brazilian neighborhood park. Keep this same grounded camera angle and recognizable relationship between elements; omit the camera watermark/icon and any signs/text. Reinterpret as the recent assets' 2D illustrated urban style: clean dark ink outlines, measured cel shading, warm cream highlights and cream-tinted puffy clouds over restrained blue sky, natural greens and terracotta; clear readable shapes, friendly sunny afternoon. Portrait crop may extend the sky and foreground lawn but do not crop the ramps or palm trees. This is a contemporary city park, not a European plaza. No sports court, no outdoor gym equipment, no invented monuments, fountains, beach, mountains, dramatic skyline, labels, logos, frame, border or watermark.

## REVISAO-TERMINAL-CENTRAL-V2

Gerada e inspecionada em 01/10/2026 com a ferramenta integrada imagegen. Arquivo: `raw/casas/05-transporte-coletivo-v2.png`, PNG 1024×1536 (2:3). Original preservado; manifest e galeria não alterados por este agente.

## Referências e identidade

Foto principal: [Veja Nóis, publicação de 08/11/2024](https://vejanois.com/2024/11/08/uberlandia-mulher-da-a-luz-a-bebe-em-banheiro-do-terminal-central-bombeiros-foram-acionados/), [JPEG original](https://vejanois.com/wp-content/uploads/2024/11/783d5486-7beb-4167-a69e-397f20f06f45.jpeg). Cópia `raw/casas/referencias/terminal-central-interior-2024.jpg`, 1360×765. Vista clara da plataforma interna, ônibus amarelo à esquerda, azul/branco adiante, pilares retangulares, teto baixo de vigas escuras, luminárias lineares, bancos e postes metálicos com cabos. Data de captura não comprovada; 2024 é a data da publicação.

Confirmação recente: [reportagem reproduzida pela Nossa FM, foto G1 de 2026](https://www.nossafmradio.com.br/news-mais-de-70-dos-onibus-da-autotrans-param-apos-salarios-parcelados%3B-terminal-central-fica-lotado-em-uberlandia). Cópia `raw/casas/referencias/terminal-central-interior-2026.jpg`, 1920×1080. A imagem mostra a mesma tipologia de cobertura, vigas e iluminação, porém a lotação esconde a plataforma, portanto foi referência secundária. Não representa registro arquitetônico completo nem prova de ausência de alterações em todas as áreas.

Referência de estilo: `raw/casas/27-santa-monica-v2.png`, exclusivamente acabamento urbano 2D, contorno escuro, cores quentes e proporções humanas comuns.

## QA visual

A nova imagem preserva o interior reconhecível da foto principal: cobertura plana e baixa, pilares, plataforma larga, faixa amarela/piso tátil, bancos, ônibus locais amarelo e azul/branco. Retira ponte estaiada, relógio gigante, cobertura arqueada e skyline inventados da primeira versão. Não foram encontrados textos, nomes de linha, logos ou marcas d'água. Pessoas subordinadas à arquitetura; composição cotidiana sem reproduzir a lotação excepcional da greve. É uma interpretação ilustrada da vista fotografada, sem pretensão de planta ou levantamento exato.

## Prompt integral

```text
Create one portrait 2:3 board-game tile illustration of the REAL INTERIOR of Terminal Central, Uberlândia, Brazil. Input1 is the PRIMARY architecture/location photograph, input2 is a 2026 corroborating photo of the same covered terminal, input3 is STYLE ONLY, a matching recent game illustration. Draw a fresh clean detailed 2D cartoon using dark warm outlines #24211c, warm cream #fbf5e6 highlights, restrained soft cel shading and moderate urban detail, not photorealistic and not 3D. Show eye-level perspective looking along the wide concrete boarding platform as in input1, a LOW FLAT roof of repetitive dark exposed horizontal steel beams overhead, long linear white fluorescent ceiling fixtures, pale rectangular concrete support pillars to the right, yellow platform curb and tactile strip to left, thin stainless posts joined by slim cables guarding the curb, simple metal waiting benches on the right. A yellow conventional city bus occupies the left lane and a blue-and-white city bus farther ahead, seen from the rear/side, matching ordinary local transit vehicles. Include about six ordinary Brazilian passengers waiting or sitting, normal small human proportions subordinate to architecture, relaxed everyday boarding rather than overcrowded strike. Daylight visible at the far open end. Architecture must be based on the reference photographs, not a grand invented station. No arched roof, no enormous clock, no cable-stayed bridge, no city skyline, no mountains, no palm promenade. NO TEXT, letters, numbers, route names, route displays, company logos, signatures or watermarks anywhere: use blank colored signage and unmarked buses while preserving yellow and blue-white color schemes. Illustration fills the entire portrait canvas, no border or title. Preserve practical real terminal proportions and wide clear pedestrian space.
```

## REVISÕES-BAIRROS-NOVAS

## Presidente Roosevelt

Entrega: raw/casas/11-presidente-roosevelt-v2.png. Ferramenta image_gen integrada; original preservado. Referência visual identificada: fachada da Paróquia São Judas Tadeu, Praça Lincoln, em reportagem MGTV/G1 de2024. Foto referência baixada e inspecionada: raw/referencias/roosevelt-sao-judas-g1.jpg.

Fonte reportagem: https://globoplay.globo.com/v/13045983/
Imagem: https://s04.video.glbimg.com/x720/13045983.jpg
Localização confirmada pela Prefeitura: https://www.uberlandia.mg.gov.br/2025/02/20/busao-social-fica-no-bairro-presidente-roosevelt-ate-amanha-21/

QA: fachada moderna retangular, vitrais verticais, pilares escuros, grade geométrica e cores neutras preservados. Sem igreja colonial inventada, morros ou litoral. Iluminação transformada para dia; praça e pedestres simplificados são composição ilustrativa, não levantamento integral da Praça Lincoln. QuadroG1 não mostra toda a cobertura: ilustração evita torre fictícia. Sem banners ou texto.

### Prompt exato

Use case: style-transfer. Create corrected vertical2:3 1024x1536 boardgame tile illustration for Presidente Roosevelt neighborhood in Uberlandia. Faithfully depict the specific Paróquia São Judas Tadeu facade from provided G1 news photograph as dominant recognizable landmark, not generic colonial church. Main building MUST be modern broad rectilinear grey/cream facade, flat stepped roofline with raised central volume, dark slim vertical structural columns, four tall narrow vertical stained glass window strips (two each side) with small square panes in muted blue yellow green, broad central upper glass doorway/windows, lower entrance with black geometrical grille panels, broad raised brick/concrete terrace on left and low wall. Do NOT invent bell tower, pointed spire, dome, baroque ornament, European architecture. Translate nighttime to warm daylight keeping architecture visible and preserving geometry. Foreground small simple flat paved square with mature shade tree and a few ordinary local pedestrians, modest flat neighborhood edges but no invented panorama. No mountains, cliffs, beach, lake, colonial colorful street, pink trees. Flat2D cartoon printed board tile, bold clean dark outlines#24211c, soft cel shading, warm print colors, cream paper sky#fbf5e6, top area simple. Remove all screenshot TV overlays, logos, textual signs and news banners; image contains NO text letters numbers border frame watermark.

## Pacaembu — pesquisa inicial (pendência resolvida abaixo)

Na pesquisa inicial nenhuma versão foi gerada. Fotos identificadas da Praça Vicente de Paulo Pires (playground) e do cruzamento Avenida Constelação/Rua Paulo de Társo foram localizadas no site municipal, mas o download retorna AccessDenied. A revisão foi posteriormente concluída com fotografia alternativa comercial identificada, descrita abaixo.

Fontes identificadas:
https://www.uberlandia.mg.gov.br/2021/06/14/quinto-play-kids-e-montado-e-entregue-aos-moradores-do-bairro-pacaembu-nesta-segunda-feira-14/
https://www.uberlandia.mg.gov.br/2022/05/06/novo-semaforo-e-instalado-no-bairro-pacaembu/

Resultados falsos descartados: artigo praça Hermenegildo Vieira pertence a outro município; fotografias da Pacaembu Construtora são empreendimentos imobiliários e não evidência do bairroPacaembu. Arquivo raw/referencias/pacaembu-hermenegildo.jpg é referência descartada, não deve orientar a arte. raw/casas/13-pacaembu.png preserva a versão original.

## Pacaembu — concluído com referência alternativa

Entrega: raw/casas/13-pacaembu-v2.png, image_gen integrada, original preservado. Fotografia de rua identificada no anúncio Ivan Negócios código48649, Pacaembu, Uberlândia/MG, baixada e inspecionada: raw/referencias/pacaembu-ivan-2022.jpg. O nome da foto indica30/09/2022: não afirmar retrato atual.

Fonte: https://www.ivannegocios.com.br/alugar/Uberlandia/Comercial/Loja/Pacaembu/48649
Confirmação indexável: https://www.ivannegocios.com.br/alugar/uberlandia/comercial?pag=63

QA: garagem creme/telha à esquerda, loja cinza com porta preta no centro, comércio amarelo com toldo branco à direita. Rua quase plana e sem praça fictícia. Marcas/anúncios retirados. Prateleiras estilizadas de comércio cotidiano; sem rótulos de álcool identificáveis. Fotografia documenta um trecho do bairro, não panorama completo nem marco exclusivo.

### Prompt exato da v2

Use case: style-transfer. Create improved vertical2:3 1024x1536 boardgame tile illustration for Pacaembu neighborhood Uberlandia, faithfully based on supplied actual local street storefront photo. This represents ordinary mixed residential and commercial street, NOT an invented famous landmark. Preserve photographed architecture: LEFT cream residential garage with wide pale corrugated metal gate and terracotta roof behind, CENTER compact single-story charcoal-grey storefront with closed dark rolling shutter and projecting white rectangular cornice, RIGHT small yellow neighborhood shop with broad plain yellow fascia and rolled/low white awning over open goods shelves, two tiny sidewalk planters. Straight close frontal streetscape, flat concrete sidewalk sloping only gently toward curb, grey asphalt street foreground, sparse overhead utility wires. Extend canvas with modest cream sky, show whole row clearly. Remove ALL advertising, brands, price labels, rental sign and photo watermark. Yellow fascia entirely blank. Add only two neighbors chatting on sidewalk for cheerful ordinary daily life, not a festival. No invented park, church, colonial mansion, palm-lined avenue, pink flowering trees, lake, hills, mountains, sea. Flat2D cartoon printed boardgame tile, bold clean dark outlines#24211c, soft cel shading, warm print colors, cream paper sky#fbf5e6, simple readable forms, top area simple, no text letters numbers border frame watermark.

## REVISOES-CARTAS-LUGARES

Ferramenta: image_gen integrada, sem CLI. Originais preservados. Arquivos finais em raw/. Inspeção visual feita em todos os resultados.

## Revisões recomendadas

- raw/cartas/verso-sorte-v2.png: quatro folhas em forma de coração confirmadas; sol, borda e composição mantidos.
- raw/casas/29-ufu-campus-santa-monica-v2.png: biblioteca real com fachada de tijolos vazados, pilotis e entrada; substitui campus genérico de vidro.
- raw/cartas/escritura-moldura-v2.png: carta plana ocupa todo o canvas, sem paisagem exterior, área central livre e faixa branca recolorível.

## Fontes de pesquisa

UFU oficial: https://bibliotecas.ufu.br/unidades-organizacionais/biblioteca-central-santa-monica-recepcao
Foto oficial guardada em raw/referencias/ufu-biblioteca-oficial.jpg: https://bibliotecas.ufu.br/sites/bibliotecas.ufu.br/files/media/imagem/2013-04-16_14.05.21_1.jpg
Tapuirama, Prefeitura: https://www.uberlandia.mg.gov.br/2022/11/10/prefeitura-conclui-melhorias-na-praca-said-jorge-em-tapuirama/
Tubal Vilela, Prefeitura: https://www.uberlandia.mg.gov.br/2019/08/22/praca-tubal-vilela-recebe-mais-uma-edicao-do-procon-movel-2/

## Avaliação das ilustrações existentes

24-av-afonso-pena.png mantida: corresponde à linguagem e aos elementos do prompt (avenida, concha, fonte, palmeiras e praça). Skyline e geometria são ilustrações estilizadas, não documentação arquitetônica.
03-tapuirama.png mantida como interpretação do prompt original. A composição coloca a igreja diretamente junto à represa e exagera falésias; fidelidade local não confirmada. A fonte municipal confirma praça Said Jorge e igreja, mas download da fotografia foi negado pelo servidor. Não tratar esta ilustração como reprodução fiel da praça real.
logo/logo.png conferido: grafia BANCO IMOBILIÁRIO UBERLÂNDIA correta e acentos legíveis.

## QA dos novos arquivos

Dados: grid 3×2 com valores 1–6 corretos, sol substituindo ponto de1. Roleta: quatro quadrantes iguais com estação seca, chuva, festa e escola. Cartas sem texto. Telas: seis versões, áreas úteis livres para sobreposição. Nas notas1/5/10/20/50/100/500: valores e BANCO DO TRIÂNGULO legíveis e corretos, paletas e símbolos esperados. A nota50 é ilustração de viola com várias tarraxas, não referência mecânica detalhada. Nota100 caricaturiza boi branco com traços Nelore. Nota500 usa concha ilustrativa, sem afirmar réplica exata.

## Prompts de revisão

### Sorte v2

Edit this exact board game card. Change ONLY the big central clover: exactly FOUR separate heart-shaped leaves, upper left, upper right, lower left, lower right, around one central joining point, and one curved stem below. Replace the whole six-leaf clover with clearly countable traditional four-leaf clover. Keep gold-yellow metallic color, dark green edges, position and size. Keep smiling sun, coins, orange sunburst background, cream border and bottom village unchanged. Vertical5:7 PNG, no text.

### UFU v2

Use case: style-transfer. Corrected vertical2:3 board game illustration of Universidade Federal de Uberlandia Campus Santa Monica. Original campus illustration only supplies warm cream paper cartoon STYLE; official library photo supplies ARCHITECTURE. Recreate long rectangular terracotta brick building, two upper floors of perforated brick lattice square openings in geometric diamond motifs, narrow horizontal ribbon slot dividing stories, dark concrete lower edge, open shaded ground floor on slender columns and glass entry, flat roof. Main recognizable facade in three-quarter view, small grass foreground, concrete benches, university students with books, yellow ipe. No pond, invented gate or tower. Flat2D cartoon, dark outlines#24211c, soft cel shading, warm print colors, cream paper#fbf5e6 sky. No text, border or watermark.

### Escritura v2

Correct property deed card asset for direct UI use: actual flat card artwork edge-to-edge occupying full vertical5:7 canvas. Remove all exterior village scenery. Keep cream paper#fbf5e6, thin dark ornamental border, blank white band near top and wide empty central area. Small house-and-key emblem at bottom. No exterior background, perspective, shadows, text, letters, numbers, watermark.

## Prompts dos novos arquivos

### raw/pecas/dado-faces.png

Use case: stylized-concept. Asset: board game graphic. Output: PNG, square 2048x2048.
A texture sheet with six square dice faces in a 3 by 2 grid, each face cream white (#fffdf6) with rounded corners, pips from 1 to 6 in dark ink (#24211c), the 1 pip shaped like a small orange sun, clean flat design, plain white background.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.

### raw/pecas/roleta.png

Use case: stylized-concept. Asset: board game graphic. Output: PNG, square 2048x2048.
A top-down circular prize wheel divided into four equal slices: dry season slice in orange (#d98a4e) with a cracked earth and sun icon, rainy season slice in dark blue (#26364a) with a rain cloud and lightning icon, countryside fair season slice in deep purple (#2b1f3d) with bunting flags and fireworks icon, back to school slice in sky blue (#8ec5e8) with a backpack and bus icon, golden rim with light bulbs, no text, plain white background, perfectly centered and flat.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.

### raw/cartas/escritura-moldura.png

Use case: stylized-concept. Asset: board game graphic. Output: PNG, portrait 5:7, 1000x1400.
An empty property deed card frame for a board game, vertical, cream paper (#fbf5e6) with a fine ornamental border in dark ink, an empty colored band at the top left as plain white (it will be recolored), a small house and key emblem at the bottom, lots of empty space in the middle for text, subtle paper texture, no text.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.

### raw/telas/espera-paisagem.png

Use case: stylized-concept. Asset: game screen background. Output: PNG, landscape 16:9, 1920x1080.
A cozy wooden game table seen from above at a slight angle, a closed board game box, scattered toy houses, dice and colorful cards, a city skyline of a Brazilian countryside town through a window in warm sunset light, inviting mood, large empty area in the center for a room code and QR code, no text.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.

### raw/telas/espera-retrato.png

Use case: stylized-concept. Asset: game screen background. Output: PNG, portrait 9:16, 1080x1920.
A cozy wooden game table seen from above at a slight angle, a closed board game box, scattered toy houses, dice and colorful cards, a city skyline of a Brazilian countryside town through a window in warm sunset light, inviting mood, large empty area in the center for a room code and QR code, no text.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.

### raw/telas/vitoria-paisagem.png

Use case: stylized-concept. Asset: game screen background. Output: PNG, landscape 16:9, 1920x1080.
A festive celebration scene on a board game table, a golden trophy shaped like a house in the center, confetti, fireworks, flying banknotes and coins, a stage with warm spotlights, joyful, large empty area at the top for the winner's name, no text.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.

### raw/telas/vitoria-retrato.png

Use case: stylized-concept. Asset: game screen background. Output: PNG, portrait 9:16, 1080x1920.
A festive celebration scene on a board game table, a golden trophy shaped like a house in the center, confetti, fireworks, flying banknotes and coins, a stage with warm spotlights, joyful, large empty area at the top for the winner's name, no text.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.

### raw/telas/falencia-paisagem.png

Use case: stylized-concept. Asset: game screen background. Output: PNG, landscape 16:9, 1920x1080.
A funny bittersweet board game scene, an empty wallet with a moth flying out, a toy house with a "sold" style tag (blank), a small rain cloud over an empty chair, a cup of coffee and a pao de queijo as consolation, humorous and gentle, large empty area for text, no text.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.

### raw/telas/falencia-retrato.png

Use case: stylized-concept. Asset: game screen background. Output: PNG, portrait 9:16, 1080x1920.
A funny bittersweet board game scene, an empty wallet with a moth flying out, a toy house with a "sold" style tag (blank), a small rain cloud over an empty chair, a cup of coffee and a pao de queijo as consolation, humorous and gentle, large empty area for text, no text.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.

### raw/dinheiro/nota-1.png

Use case: stylized-concept. Asset: board game banknote. Output: PNG, landscape 2:1, 1600x800.
A cartoon board game banknote, horizontal, main color white and light gray, ornamental guilloche border, a triangle emblem on the left, a cute illustration of a pao de queijo in an oval on the right, a large clear number "1" in the corners and center, small text "BANCO DO TRIÂNGULO" at the top, playful and clean.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.
This is a flat banknote artwork itself, not a photograph or scene of a banknote. Edge-to-edge 2:1 layout with narrow blank cream margins. Text must read exactly BANCO DO TRIÂNGULO, keep circumflex Â. No invented extra lettering.

### raw/dinheiro/nota-5.png

Use case: stylized-concept. Asset: board game banknote. Output: PNG, landscape 2:1, 1600x800.
A cartoon board game banknote, horizontal, main color pink (#e66fb4), ornamental guilloche border, a triangle emblem on the left, a cute illustration of a pequi fruit in an oval on the right, a large clear number "5" in the corners and center, small text "BANCO DO TRIÂNGULO" at the top, playful and clean.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.
This is a flat banknote artwork itself, not a photograph or scene of a banknote. Edge-to-edge 2:1 layout with narrow blank cream margins. Text must read exactly BANCO DO TRIÂNGULO, keep circumflex Â. No invented extra lettering.

### raw/dinheiro/nota-10.png

Use case: stylized-concept. Asset: board game banknote. Output: PNG, landscape 2:1, 1600x800.
A cartoon board game banknote, horizontal, main color yellow (#f5d327), ornamental guilloche border, a triangle emblem on the left, a cute illustration of a yellow ipe tree in an oval on the right, a large clear number "10" in the corners and center, small text "BANCO DO TRIÂNGULO" at the top, playful and clean.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.
This is a flat banknote artwork itself, not a photograph or scene of a banknote. Edge-to-edge 2:1 layout with narrow blank cream margins. Text must read exactly BANCO DO TRIÂNGULO, keep circumflex Â. No invented extra lettering.

### raw/dinheiro/nota-20.png

Use case: stylized-concept. Asset: board game banknote. Output: PNG, landscape 2:1, 1600x800.
A cartoon board game banknote, horizontal, main color light blue (#7fd3f7), ornamental guilloche border, a triangle emblem on the left, a cute illustration of a rufous-bellied thrush bird in an oval on the right, a large clear number "20" in the corners and center, small text "BANCO DO TRIÂNGULO" at the top, playful and clean.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.
This is a flat banknote artwork itself, not a photograph or scene of a banknote. Edge-to-edge 2:1 layout with narrow blank cream margins. Text must read exactly BANCO DO TRIÂNGULO, keep circumflex Â. No invented extra lettering.

### raw/dinheiro/nota-50.png

Use case: stylized-concept. Asset: board game banknote. Output: PNG, landscape 2:1, 1600x800.
A cartoon board game banknote, horizontal, main color orange (#f39237), ornamental guilloche border, a triangle emblem on the left, a cute illustration of a viola caipira guitar in an oval on the right, a large clear number "50" in the corners and center, small text "BANCO DO TRIÂNGULO" at the top, playful and clean.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.
This is a flat banknote artwork itself, not a photograph or scene of a banknote. Edge-to-edge 2:1 layout with narrow blank cream margins. Text must read exactly BANCO DO TRIÂNGULO, keep circumflex Â. No invented extra lettering.

### raw/dinheiro/nota-100.png

Use case: stylized-concept. Asset: board game banknote. Output: PNG, landscape 2:1, 1600x800.
A cartoon board game banknote, horizontal, main color green (#2fa84f), ornamental guilloche border, a triangle emblem on the left, a cute illustration of a white Nelore bull in an oval on the right, a large clear number "100" in the corners and center, small text "BANCO DO TRIÂNGULO" at the top, playful and clean.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.
This is a flat banknote artwork itself, not a photograph or scene of a banknote. Edge-to-edge 2:1 layout with narrow blank cream margins. Text must read exactly BANCO DO TRIÂNGULO, keep circumflex Â. No invented extra lettering.

### raw/dinheiro/nota-500.png

Use case: stylized-concept. Asset: board game banknote. Output: PNG, landscape 2:1, 1600x800.
A cartoon board game banknote, horizontal, main color dark blue (#2b4fa8), ornamental guilloche border, a triangle emblem on the left, a cute illustration of a modernist acoustic shell stage in an oval on the right, a large clear number "500" in the corners and center, small text "BANCO DO TRIÂNGULO" at the top, playful and clean.
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.
This is a flat banknote artwork itself, not a photograph or scene of a banknote. Edge-to-edge 2:1 layout with narrow blank cream margins. Text must read exactly BANCO DO TRIÂNGULO, keep circumflex Â. No invented extra lettering.

## REVISOES-CUSTODIO-SEGISMUNDO

Pedido: aproximar as duas casas do estilo urbano das últimas revisões. Geração pela ferramenta integrada image_gen, duas chamadas distintas. Referência de estilo comum: Pacaembu v2.

QA concluído nas duas saídas: retrato 2:3, fachadas urbanas correspondentes às fotos, vias planas, árvores e pedestres de proporções comuns, sem relevo ou edifícios monumentais inventados. Placas e marcas retiradas. O asfalto preserva uma textura ilustrativa, coerente com as últimas cenas urbanas.

## Custódio Pereira

Referência: fotografia de apartamento de esquina identificado na listagem do bairro, preservada em `raw/casas/referencias/custodio-pereira-imovelweb.jpg`. Fonte: https://www.imovelweb.com.br/apartamentos-venda-custodio-pereira.html. Data de captura não informada; não alegar foto atual de 2026.

Saída: `raw/casas/16-custodio-pereira-v2.png`.

Use case: illustration-story. New board tile for CUSTODIO PEREIRA neighborhood, UBERLANDIA MG. Image1 is verified local RESIDENTIAL STREET reference from a listing in this neighborhood, preserve its recognizable ordinary flat urban corner: beige two-story apartment block behind a pale masonry perimeter wall with diagonally barred gates, terracotta roof, two tall leafy sidewalk trees in front, asphalt intersection and zebra crossing, utility cables, a few simple parked ordinary cars and two small pedestrians. Recompose existing building and street into a pleasant everyday city scene, not a rural village, not hills, not a Mediterranean plaza. Whole corner architecture in three-quarter street-level view, daylight with warm gentle shading. Retain street-level scale and wall/gate pattern. No new monumental buildings or landmarkclaim. Style reference image2 ONLY: match drawing language of the updated Uberlandia city board tiles: flat2D illustrated streetscape with clean dark brown-black contours #24211c, warm saturated painted colors, gentlecelshading and cream paperundertone #fbf5e6. Moderately detailed architecturalillustration, ordinary humans with natural cartoon proportions, no bigchibi heads, no3Drender, no photorealism. Clean simplified shapes readable at boardtiles scale. Portrait2:3 PNG1024x1536, top15percent quiet cream-tinted sky for game labels. No letters numbers logos prices watermark or border. Remove signs/licenceplates/watermarks from photo, blank signpanels instead.

## Segismundo Pereira

Referência: Condomínio Metrópole II, identificado pelo QuintoAndar como bairro Segismundo Pereira em Uberlândia. Foto preservada em `raw/casas/referencias/segismundo-metropole.jpg`. Fonte: https://www.quintoandar.com.br/condominio/metropole-ii-segismundo-pereira-uberlandia-dzqsgyj0yd. Data de captura não informada.

Saída: `raw/casas/18-segismundo-pereira-v2.png`.

Use case: illustration-story. New board tile for SEGISMUNDO PEREIRA neighborhood, UBERLANDIA MG. Image1 is verified Condomínio Metrópole II residential streetscape reference from this neighborhood. Preserve its place identity: ordinary off-white four-story boxy apartment blocks with recessed balcony stacks and shuttered windows, dark metal perimeter fence and pedestrian gate, low cream guardhouse left, entrance paving, rows of round leafy street trees, asphalt road and ordinary compact parked cars, overhead utilities. Compose an inviting lived-in everyday residential urban street scene, local Brazilian concrete architecture, moderate detail, whole buildings and sidewalk visible from three-quarter street-level view. Warmdaylight. No colonial village, chapel, fantasy towers, rural hills or distant rocky skyline. Building proportions and placement anchored to photo, not luxurycondominium. A few small pedestrians with ordinary clothing. Style reference image2 ONLY: match drawing language of the updated Uberlandia city board tiles: flat2D illustrated streetscape with clean dark brown-black contours #24211c, warm saturated painted colors, gentlecelshading and cream paperundertone #fbf5e6. Moderately detailed architecturalillustration, ordinary humans with natural cartoon proportions, no bigchibi heads, no3Drender, no photorealism. Clean simplified shapes readable at boardtiles scale. Portrait2:3 PNG1024x1536, top15percent quiet cream-tinted sky for game labels. No letters numbers logos prices watermark or border. Remove signs/licenceplates/watermarks from photo, blank signpanels instead.

## REVISOES-FINAIS-ROOT

## Estudante v4

Selecionado `raw/estacoes/estudante-referencia-v4.png`: menino pré-adolescente, cabelo curto, óculos retangulares e olhos pretos simples. Corpo inteiro, sem aparência de anime.

Prompt integrado:

Use case: stylized-concept. Make a NEW character design for a board-game toy reference: a nerdy Brazilian preteen boy from Uberlandia, Minas Gerais, as a simple hand-painted resin miniature with the visual language of classic Brazilian children's comic strips. Everyday local schoolboy: ordinary very short dark cropped hair with a simple flat rounded silhouette, thick RECTANGULAR black glasses, SMALL black oval cartoon eyes behind the glasses (no detailed irises, no enormous sclera or sparkly eyes), a rounded little button nose, friendly modest toothy grin, warm medium-brown skin, slightly prominent ears. Simple green cotton T-shirt, ordinary blue jeans, basic canvas sneakers, chunky blue backpack, yellow spiral notebook in one hand at his side. Moderate cartoon proportions, entire body about4heads tall, limbs chunky rather than skinny doll limbs. Straight FRONT view A-pose with arms separated from torso and angled45degrees downward, legs slightly apart, head upright. Painted plastic/resin surfaces matte-satin, simplified smooth sculpted hair and clothes, no realistic fabric pores. Cheerful friendly Brazilian cartoon rather than an anime character or a cinematic doll. One subject only, square PNG 1024x1024 or larger, full body with generousmargin. Uniform flat light gray background #d9d9d9, soft studio light, no ground shadow, no pedestal, no scenery, no typography, no logos. Avoid anime, manga, chibi doll proportions, fancy swooping hair, giant eyes, sparkle-eye aesthetic. Do not use previous student renders as identity references: this is a new simplified design.

## Rondon Pacheco

Referência: https://educadora909.com.br/noticias/atualidades/av-rondon-pacheco-tem-problemas-com-sistema-de-semaforo/

Arquivo: `raw/casas/34-av-rondon-pacheco.png`. Vista urbana baseada em fotografia real, sem litoral ou relevo carioca.

Use case: illustration-story. Generate a portrait 2:3 PNG (1024x1536) board-game tile illustration of AVENIDA RONDON PACHECO in UBERLANDIA, Minas Gerais, using the attached real local aerial photograph as geographic and street-layout reference. Preserve the recognizable broad avenue and concrete overpass crossing a nearly flat inland urban landscape, ordinary low-rise commercial blocks with a few medium/high-rise apartment buildings, palms and green median. Recompose for a cheerful board-game card, late afternoon approaching evening with warm restaurant lights and a few people dining on sidewalks near low-rise restaurants. A few small road puddles subtly evoke rainy weather. The photo is an identity/layout reference only, no need to copy each car. Flat 2D cartoon printed on cream board paper #fbf5e6, clean bold dark ink outlines #24211c, warm saturated print palette, simple readable shapes, light cel shading. Upper15percent simple cream-tinted sky for title overlays. No text, numbers, logos, borders or watermark. No ocean, no bay, no dramatic rocky mountains, no Rio landmarks, no exposed river cutting the middle of the road. Uberlandia's actual urban character, not an imagined coastal or colonial hillside city.

## REVISOES-LOCAIS-COMPLEMENTO

Gerados com image_gen integrada. Originais preservados. Estes resultados usam referências locais identificadas, com cenário quase plano e sem os morros/paisagem marítima de outras cidades.

## Arquivos e QA

- raw/casas/32-fundinho.png: Museu Municipal/Palácio dos Leões e coreto da Praça Clarimundo Carneiro reconhecíveis, terreno plano, apartamentos urbanos no fundo; corresponde à foto identificada. Fonte: https://revistasoberana.com.br/2021/06/19/museu-municipal-aberto/ Foto salva raw/referencias/fundinho-museu.jpg.
- raw/casas/31-patrimonio.png: Igreja Nossa Senhora da Abadia do Patrimônio, fachada conforme foto oficial da própria paróquia; não foi criada a torre fictícia do prompt original. Fonte e localização: https://www.abadiadopatrimonio.com.br/ Fotografia salva raw/referencias/patrimonio-abadia-fachada.jpg; URL original https://static.wixstatic.com/media/cad1cf_4807f889e3c84ec5bc75671d09e8f43e~mv2.jpg.
- raw/casas/03-tapuirama-v2.png: removidos represa imensa e escarpas. Igreja de Nossa Senhora da Abadia com torre central, arcos e detalhes azuis conforme projeto arquitetônico identificado. Fonte: https://epocaarquitetura.blogspot.com/2019/11/projeto-de-interiores-da-igreja-de.html Referência salva raw/referencias/tapuirama-igreja-projeto.jpg. Atenção: referência é visualização de projeto de remodelação de2019, não fotografia atual. Composição da praça/vizinhança estilizada; fonte municipal confirma igreja na Praça Said Jorge, mas foto municipal bloqueada. A v2 é mais fundamentada que original e não deve ser apresentada como reprodução documental da praça.

## Prompts exatos

### 32-fundinho.png

Use case: style-transfer. Create vertical2:3 1024x1536 PNG tile illustration of Fundinho in Uberlandia based faithfully on the supplied actual Praça Clarimundo Carneiro photo. Recognizable main subjects MUST match photograph: cream and peach Palácio dos Leões municipal museum, two stories, green shutters, ornate pale columns, two curved raised front corners and balustrade; adjacent octagonal cream wooden bandstand with ornate metal railings, colored diamond glass trim and distinctive small onion-curved cap. Keep flat paved square and mature shade trees, modest modern residential apartment towers behind as in photo. Pedestrians add life. Flat terrain, no mountains, cliffs, sea, bridge, steep streets or invented baroque churches. Style flat2D cartoon board-game print, bold dark clean outlines#24211c, soft cel shading, warm print colors, cream paper#fbf5e6 sky, simple readable shapes. Top quarter mostly simple cream sky. No letters text numbers border frame watermark.

### 31-patrimonio.png

Use case: style-transfer. Create vertical2:3 1024x1536 PNG boardgame tile of Patrimonio neighborhood Uberlandia featuring its real Igreja Nossa Senhora da Abadia do Patrimonio, architecture based faithfully on supplied official parish facade photo. Recreate simple cream-white broad facade: central slightly taller shallow gabled front with cross on top, rectangular stone-bordered mosaic of Our Lady above the central dark metal-gated door, simple lower side wings, short front steps and wheelchair ramp, young slim shrubs at sides. NO invented bell tower, NO cathedral. Omit the temporary red hanging fabrics in photo. Change nighttime to sunny warm afternoon. Surround with modest single-story URBAN neighborhood houses and one large old shade tree. Ground is almost flat street and paving, no mountain backdrop, no sea or reservoir, no OuroPreto steep streets, no European colonial fantasy. Small chatting neighbors. Flat2D cartoon printed tile, dark clean outlines#24211c, soft cel shading, warm print colors, cream paper#fbf5e6 sky and simple readable shapes, top quarter kept simple. No text, lettering, numbers, border, frame or watermark.

### 03-tapuirama-v2.png

Use case: style-transfer. Replace invented scenery in original Tapuirama tile with an authentic rural district square in Tapuirama Uberlandia. Image1 is style reference ONLY; completely REMOVE giant lake, cliffs, rocky mountains and colonial-yellow chapel. Image2 is specifically identified architectural project of Igreja Nossa Senhora da Abadia Tapuirama. Main church architecture must match image2: low white broad rectilinear church, single square central clock tower topped by simple white pyramidal spire and small cross, front porch with FOUR rounded arches, vertical blue azulejo strips on the arch supports and facade corners, arched side windows, low front steps and simple accessible ramp. Set in modest Praça Said Jorge with flat paved square, green low lawns, mature shade trees, benches, a few small colorful ordinary single-story district houses, quiet rural street, a couple of chatting neighbors. Distant land flat or very gently rolling cerrado farmland, NO body of water, NO boats, no escarpment, no towers apart from church, no ornate baroque invented church. Vertical2:3 PNG 1024x1536. Style flat2D cartoon boardgame print, bold clean dark outlines#24211c, soft cel shading, warm print colors, cream paper tone#fbf5e6, readable shapes, sunny day, top quarter simple. No text letters numbers borders frame watermark.

## REVISOES-LOCAIS-OUTUBRO

Pedido do dono: refazer João Pinheiro, João Naves de Ávila, Presidente Roosevelt, Pacaembu, Praia Clube e centro do tabuleiro por falta de semelhança. Referências antigas também devem ser removidas da composição central.

Pedido adicional: revisar Aeroporto César Bombonato e Parque do Sabiá usando referências recentes de 2026 quando disponíveis. Pacaembu foi concluído com referência identificada de comércio local em 2022; não representa uma vistoria atual do bairro.

A seleção de produção é `ASSETS-MANIFEST.json.jobs[].selectedFile`. O campo `file` é o nome do conceito inicial, não necessariamente o arquivo escolhido. Não integrar variantes iniciais quando existir revisão selecionada.

João Pinheiro: foto fornecida pelo dono. Fontes e prompt em `REVISAO-JOAO-PINHEIRO.md`.

João Naves e Praia Clube: `JOAO-NAVES-PRAIA-QA-PROMPTS.md`.

Roosevelt e pendência de Pacaembu: `REVISÕES-BAIRROS-NOVAS.md`.

Centro: `GERACAO-CENTRO-V2.md`. Todas as novas imagens foram geradas pela ferramenta integrada image_gen e salvas em `raw/casas/`.

Aeroporto: `AEROPORTO-2026-QA-PROMPT.md`, referência publicada em julho de 2026 do terminal novo. Distinguir publicação e data de captura, quando esta não for informada.

Parque do Sabiá: `REVISOES-PARQUE-SABIA.md`, referência visual publicada em 2025 e informações oficiais de 2026. Versão selecionada v3 mantém o letreiro físico e retira o veleiro inventado.

Rodoviária, Santa Mônica (posição 27), João Naves e Cadeia (posição 10). A casa 30 com policial foi aprovada e preservada. Santa Mônica: `GERACAO-SANTA-MONICA-V2.md`. Cadeia: `REVISAO-CADEIA-JACY.md`.

João Naves: o dono rejeitou a abordagem com Center Shopping porque representa o encontro com a Rondon Pacheco. Usar trecho afastado desse complexo. O conceito v3 desse caminho foi arquivado e não deve ser integrado.

João Naves final desta rodada: v4, trecho Pampulha, fontes em `REVISAO-JOAO-NAVES-V4.md`. Rodoviária: v2, cobertura curva de concreto identificada, fontes em `RODOVIARIA-QA-PROMPT.md`.

Última solicitação: Planalto, Marta Helena, Custódio Pereira e Segismundo Pereira no mesmo estilo de cenas urbanas das últimas casas. Registros: `REVISOES-CUSTODIO-SEGISMUNDO.md` e `REVISOES-PLANALTO-MARTA.md`.

Incluídos também Luizote de Freitas e Jardim Canaã na revisão para cenas urbanas. Fontes e prompts em `REVISAO-LUIZOTE-V3.md` e `REVISAO-CANAA-V2.md`.

Revisões recentes: 05 Transporte Coletivo a partir de foto de dentro do Terminal Central (`REVISAO-TERMINAL-CENTRAL-V2.md`); 35 Rodoviária (`REVISAO-RODOVIARIA-V3.md`); Roosevelt inspirado na Praça Paris, com correção de proporção retrato v4 (`REVISAO-ROOSEVELT-PARIS.md`); e 28 DMAE baseado na sede característica (`REVISAO-DMAE-SEDE.md`).

Roosevelt: a inspiração Praça Paris é a Praça Clarinda de Freitas no bairro Presidente Roosevelt, Uberlândia. A imagem revisada seleciona equipamentos públicos documentados na praça, não elementos de Paris na França.

Centro: substituir o teatro imaginário pelos volumes cilíndricos do Teatro Municipal; usar hospital HC-UFU novo quando representado e retirar montanhas, penhascos e rio monumental inventados. Composição decorativa, sem alegar cartografia fiel.

Visualização das 40 posições: `TABULEIRO-PREVIEW.html`. Consumo no aplicativo descrito em `AUDITORIA-INTEGRACAO.md`.

Pedido atual: rever CEMIG e Algar no mesmo estilo urbano e arquitetônico da sede do DMAE. CEMIG deve retratar a agência local da Av. João Pinheiro, não a sede em Belo Horizonte; Algar deve retratar a sede Algar Telecom em Uberlândia, sem confundir com Algar Tech. Referências, versões e limitações em `REVISAO-CEMIG-V2.md` e `REVISAO-ALGAR-V2.md`.

Avenida Afonso Pena (posição 24) foi restaurada para a versão v3, que já estava aprovada. Somente a peça 00 Marco Zero mudou para v2 com a fotografia do usuário.

## Correção de posição — 00 Marco Zero

A primeira arte `casas/00-marco-zero.png` era genérica (obelisco e seta) e não correspondia à foto. A peça correta é `raw/casas/00-marco-zero-v2.png`, imagem quadrada selecionada na posição 00 e atualizada no preview. Base: fotografia do Marco Zero de Uberlândia fornecida pelo usuário; data de captura não informada. A revisão preserva o medalhão radial em primeiro plano e as fachadas históricas ao fundo; não inclui obelisco nem seta.

Prompt v2 (imagegen integrado):

```text
Create a SQUARE 1:1 board-game property illustration, 1024x1024 pixels, for the start/Marco Zero tile. Of the reference images supplied, use the USER-PROVIDED REAL PHOTOGRAPH of Uberlândia's Marco Zero as the location and composition reference: it is the image showing the large round radial compass pavement medallion in front, and two historic buildings in the distance (ornate pale pink/white facade with small domed towers on the left, warm ochre building with paired dark domes near center). Ignore the other location image showing a skatepark; any prior illustrations are style examples only. Faithfully preserve the actual Marco Zero compass medallion and its relationship to the historic facades; this is not an obelisk plaza. Frame the circular medallion prominent at lower center, both historic facades fully visible behind it, plaza paving between them. Include modest palms and low city buildings at right, sunny open Brazilian inland downtown. Reinterpret as the established board-game city art: polished 2D urban illustration, clean dark ink outlines, warm cream highlights, cel shading, softened but recognizable facade geometry, pale stone and warm ochre/terracotta/green colors. Remove screenshot rounded corners and all readable signage, writing, watermark or interface marks. No obelisk, no stone pillar, no ground arrow, no church square, no Eiffel Tower, no European plaza, no river, no sea, no mountains, no invented skyscrapers, no frame, no border, no text. Fill square edge-to-edge.
```

## REVISOES-PARQUE-SABIA

Entrega recomendada: raw/casas/20-parque-do-sabia-v3.png. Originais e v2 preservados. Ferramenta image_gen integrada.

Referência visual baixada e inspecionada: raw/referencias/parque-lago-publicado2025.jpg, publicada em2025, não afirmar tomada fotográfica2026. Lago, pista reta com corrimãos brancos, postes regulares, talude gramado com letras físicas PARQUE DO SABIÁ, mata e horizonte urbano quase plano reproduzidos de forma cartoon. A v3 mantém letreiro físico real e remove barco à vela criado na v2. Não foram inventadas montanhas/estádio/castelo. A v3 não inclui pedalinho, pois não havia referência visual recente específica acessível para reproduzir sua forma fielmente; lago calmo sem veleiro é solução consistente.

Fonte fotografia: https://paranaibamais.com.br/turismo/turismo-em-uberlandia-principais-atracoes-roteiros-e-dicas-para-visitantes/
Imagem publicada2025: https://paranaibamais.com.br/wp-content/uploads/2025/01/parque-do-sabia.jpg

Evidência oficial recente da represa/deck/atividades: https://www.uberlandia.mg.gov.br/2026/09/04/prefeitura-passa-a-oferecer-passeios-gratuitos-de-trenzinho-e-pedalinhos-no-parque-do-sabia-aos-sabados-domingos-e-feriados/ publicada4set2026; e https://www.uberlandia.mg.gov.br/2026/08/27/prefeitura-retoma-passeios-do-trenzinho-do-parque-do-sabia-neste-sabado-29/ publicada27ago2026. Estas fontes confirmam represa e embarque próximo ao deck. Não demonstram que a fotografia foi feita em2026.

Tentativas indisponíveis: álbum municipal Flickr11maio2026 retornou erro, fotografia municipal dos pedalinhos2025 AccessDenied, fotografia AlôUberlândia abril2026 retornou404. Foto de deck publicada2017 baixada para pesquisa mas NÃO usada na geração atual.

## Prompt v2

Use case: style-transfer. Create corrected SQUARE1:1 1536x1536 PNG boardgame corner tile Parque do Sabia Uberlandia using the supplied real lake aerial photograph published2025 as strict geography reference. This must depict the recognizable park lake and straight lakeside promenade: broad blue artificial lake across left and middle; long straight paved walking/running track across near bank from lower left to upper right with low continuous WHITE railings on both sides, regularly spaced slim white lampposts and small planted trees; wide green gently sloped grassy bank below track; dense mostly green mature tree belt on opposite bank; flat ordinary Uberlandia urban horizon with modest buildings beyond, not mountain landscape. Preserve lake outline and relationship of track bank tree belt from reference. Daylight reinterpretation, families casually walking on track. Optional small sabiá bird perched on thin branch in lower left only, not giant subject, lake and track remain primary. REMOVE photographed large white hillside letters, keep that area lawn because tile labels come from game code. No text letters numbers border frame watermark. No invented stadium roof, suspension bridge, rocky mountains, palm-lined beach, castle, fantastical architecture. Style flat2D cartoon printed boardgame tile, bold clean dark outlines#24211c, soft cel shading, vibrant warm print colors, cream paper#fbf5e6 sky tone, readable shapes. Aerial oblique perspective faithfully simplified from photo with top sky kept simple.

## Prompt v3

Use case: precise-object-edit. Image1 is illustration edit target. Image2 actual Parque do Sabia photo is location reference. Make exactly TWO targeted corrections while keeping all other scene composition and cartoon style unchanged. 1. Add the REAL PHYSICAL white hillside lettering 'PARQUE DO SABIÁ' across the empty grassy slope below the promenade matching placement/perspective in photo. These are large individual white concrete letters lying on grassy bank, viewed aerially in perspective, NOT a caption or graphic title. Correct accented Á in SABIÁ. No other words. 2. Remove the small sailboat on lake; calm lake without boat. Preserve lake geometry, straight track, white railings, people, lights, trees, bird, flat city skyline, colors and 1:1 square canvas. No new buildings, no mountains. No banner, price, borders or watermark.

## REVISOES-PLANALTO-MARTA

Ferramenta integrada image_gen; uma chamada por peça. Originais preservados. Ambas saídas PNG 1024 × 1536, retrato 2:3.

## Planalto, posição 09

Entrega: `raw/casas/09-planalto-v2.png`.

Referência: [Ivan Negócios, imóvel 73965 no Planalto](https://www.ivannegocios.com.br/comprar/Uberlandia/Terreno/Padrao/Planalto/73965), foto identificada no anúncio de 2025, `raw/casas/referencias/planalto-ivan-73965.webp` (1400 × 1050). Inspeção: avenida asfaltada com canteiro verde, comércio baixo, muro com mural e árvore amarela. A referência identifica o bairro, sem registrar nome da avenida. Não foi usada foto de outro terminal: buscas do Terminal Planalto retornaram imagens de terminais diferentes e mapas.

Prompt aplicado: nova ilustração urbana 2D retrato, mesma disposição da avenida plana, canteiro verde e árvores à esquerda, imóveis de um/dois pavimentos à direita, muro creme com mural abstrato sem letras, carros pequenos estacionados, poste/cabos simplificados, placa com pictograma sem escrita, árvore com flores amarelas e pequenos pedestres. Contornos escuros #24211c, paleta quente em papel #fbf5e6, cel shading suave e céu creme livre no topo. Proibidos vila colonial/rural, relevo rochoso, terminal inventado, skyline exagerado, plástico 3D, letras, logos, números e moldura.

## Marta Helena, posição 14

Entrega: `raw/casas/14-marta-helena-v2.png`.

Referência: [Ivan Negócios, casas no Marta Helena](https://www.ivannegocios.com.br/comprar/Uberlandia/Casa/Padrao/Marta-Helena), imóvel 80028, foto identificada em março de 2026, `raw/casas/referencias/marta-helena-ivan-80028-ampla.webp` (1372 × 1824). Inspeção: sobrado azul de esquina, parede inferior curva, portão branco e árvore junto à esquina. Não se encontrou foto ampla confiável de via comercial; foi escolhida esta identidade residencial inequívoca do bairro. A marca da agência pertence à foto de referência; a entrega é um novo desenho arquitetônico, sem sobreposição gráfica.

Prompt aplicado: nova ilustração urbana 2D retrato de rua plana, preservando forma/proporção do sobrado azul real, canto inferior curvo, volume superior retangular, janelas gradeadas brancas, portão branco à esquerda, telhado baixo e árvore. Casas térreas modestas adjacentes, calçada e postes/cabos simplificados, carro pequeno e pedestres; tampa de bueiro sem escrita. Paleta quente, contorno #24211c, papel #fbf5e6 e cel shading, céu creme livre para rótulos. Proibidos vila mediterrânea, montanhas, marcos inventados, render 3D, letras, números, logos, overlay, watermark e moldura.

Inspeção das entregas: identidade das ruas preservada, contornos e tons quentes compatíveis com as últimas revisões urbanas. Sem texto visível ou geografia montanhosa. O agente principal seleciona as versões no inventário.

## REVISOES-PMMG

## Entrega

raw/casas/30-va-para-a-cadeia-v2.png, gerada com image_gen integrada. Original preservado. Inspeção visual confirmou uniforme caqui, boina/colete/cinto/botas pretos, picape branca com faixas azul, amarela e vermelha, decalques POLÍCIA e POLÍCIA MILITAR DE MINAS GERAIS legíveis. Policial apitando e apontando, tom amigável, sem armas. Brasões simplificados graficamente, não reprodução heráldica oficial exata.

## Fonte visual e decisão

O usuário enviou e escolheu uma foto exibida em G1–Globo com policiais mineiros e picape branca PMMG. Referência preservada em raw/casas/referencias/pmmg-usuario.png a partir de C:/Users/JOOVIT~1/AppData/Local/Temp/codex-clipboard-KOv4tW.png. O recorte não inclui URL original; não foi inferida uma atribuição de fotógrafo nem uma página específica. O arquivo de referência contém interface do visualizador, que não foi incorporada à arte.

Pesquisa anterior havia apontado identidade caqui/preto de novas viaturas2025, porém o usuário escolheu explicitamente o padrão branco/azul/amarelo/vermelho da fotografia. Essa preferência foi aplicada. Nenhuma variante de SUV caqui/preto foi gerada.

## Casa10

raw/casas/10-cadeia.png inspecionada: ilustração apenas do prédio, preso e visitante, sem policiais ou viatura. Mantida; não há uniforme policial/decalque a ajustar nela.

## Prompt exato

Use case: precise-object-edit. Correct image1 square boardgame corner tile while preserving its cheerful cartoon composition, blowing-whistle officer pointing right and car behind. Image2 is USER-CHOSEN authoritative visual reference for Minas Gerais PMMG uniforms and vehicle, overriding every generic police design. Officer wears KHAKI BEIGE shirt and cargo pants, BLACK beret, BLACK tactical vest, BLACK belt and BLACK boots. Small simplified Minas Gerais police crest sleeve patch inspired by image2; no American star badge, no blue uniform. Friendly face, no mask necessary, no weapons. Replace generic blue/white sedan with WHITE DOUBLE-CAB PICKUP identical style to image2 (small white Brazilian police pickup), black bumpers, side upper broad BLUE stripe, narrow YELLOW stripe below and RED stripe below yellow, rear black police equipment, roof emergency red light bar. Large clear BLUE 'POLÍCIA' decal along lower side door. Smaller black stacked door decal 'POLÍCIA MILITAR' with 'DE MINAS GERAIS' below. These vehicle decals ONLY are allowed text. Do not add lettering to tile/background, no sign, no website lettering, no190 numbers, no license plate text. Keep flat2D cartoon boardgame print style, bold clean dark outlines#24211c, soft cel shading, cream paper background#fbf5e6, warm cheerful colors, full officer visible, square1:1 PNG, no border/frame/watermark. Pickup recognizable and decals coherent though simplified.

## RODOVIARIA-QA-PROMPT

QA visual aprovado: cobertura larga curvada sobre colunas domina o quadro, baias/ônibus presentes, figuras pequenas, topocreme e contornos escuros coerentes com Parquev3. Sem texto, marcas, litoral ou morro. A vista exterior foi reconstituída a partir de foto tirada sob a cobertura; detalhes de configuração/quantidade dos módulos são interpretação, não levantamento arquitetônico. Para maior exatidão de fachada externa, foto do usuário é a melhor referência adicional.

Ferramenta integrada image_gen, original preservado, novo selecionado `raw/casas/35-rodoviaria-v2.png`; manifest/galeria intactos.

## Fontes

Identidade confirmada pela Prefeitura de Uberlândia: https://www.uberlandia.mg.gov.br/prefeitura/secretarias/cultura-e-turismo/turismo/como-chegar/ , que identifica o Terminal Rodoviário Presidente Castelo Branco e apresenta fotografia de módulos de cobertura curva. Download municipal foi recusado pelo servidor; não foi usado como imagem local.

Foto local usada: Fernando Stankuns, https://www.flickr.com/photos/stankuns/50351368178 . Captura declarada 27/11/2019, publicação17/09/2020. `raw/casas/referencias/rodoviaria-foto-fonte.jpg`, somente referência arquitetônica, direitos do fotógrafo preservados, não redistribuir como asset final. Mostra enormes conchas de concreto sobre colunas e baias, fotografia confirmada como terminal de Uberlândia, projetistas Fernando Graça, Flávio Almada e Ivan Cupertino. Fotos mais recentes encontradas no Ônibus Brasil (2023/2024) confirmam continuidade dos elementos, mas download recusado; não se afirma captura 2026 da referência. Página da própria rodoviária identifica inauguração1976 e nome local: https://rodoviariauberlandia.com.br/default.aspx . Foto1 da galeria era estádio, descartada como referência. Outros terminais municipais de Uberlândia e da cidade Presidente Castelo Branco não foram usados.

## Prompt

Use case: stylized-concept. Input 1 PRIMARY architecture is real Terminal Rodoviário Presidente Castelo Branco in Uberlândia, photographed by Fernando Stankuns Nov27 2019. Input 2 approved Parque do Sabiá cartoon is STYLE reference only. Create portrait 2:3 board game illustration of THIS actual intercity terminal, not generic shed nor other city's terminal. Make its memorable brutalist concrete canopy the MAIN architectural subject: massive smooth curved concrete shell canopies with broad flared umbrella-like undersides and rounded outward-curving overhanging edges, supported on dark stout concrete columns in regular row; repeat these curved roof modules to create distinctive rolling/wavy silhouette over bus bays, not flat rectangular warehouse roofing. Front three-quarter exterior vantage from outside bus apron, slightly elevated so the characteristic curves of the roof edge and curved undersides are readable, five brightly colored modern unbranded intercity coaches underneath, some buses face camera. Concrete terminal roof natural pale warm gray, columns slightly darker. Small travelers with suitcases and backpacks near bays, one modest snack kiosk lower corner, trimmed hedges/palms and simple paved access road foreground. Daylight, flat inland urban horizon, only distant simple low buildings and trees, NO ocean/sea/beach/mountains/Christ/Sugarloaf and no generic gigantic skyline. Preserve architectural structure of primary photo, do not create a fantastical wave sculpture; real 1970s concrete umbrella canopy repeated modularly. STYLE match input2 exactly: printed flat 2D Brazilian cartoon, very bold clean dark outlines #24211c, simple readable rounded forms, warm vibrant print colors, soft CEL shading, cream paper #fbf5e6 sky, top area quiet, cheerful human daily travel. No photorealism, render, detailed archviz, letters/numbers/brand logos/text anywhere, blank small platform markers, no border/frame/watermark. Whole canopy silhouette visible across upper-middle.


