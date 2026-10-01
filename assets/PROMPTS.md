# Prompts de arte: Banco Imobiliário Uberlândia

Este arquivo tem um prompt pronto para cada peça de arte do jogo. Você gera fora do projeto (Leonardo.ai, Gemini, ChatGPT para imagens 2D; Tripo para modelos 3D) e salva tudo em `assets/raw/`, com os nomes sugeridos. Os prompts estão em inglês porque as ferramentas respondem melhor assim; as explicações estão em português.

Como usar cada prompt: copie o texto do item e cole no fim o **bloco de estilo** indicado (A, B ou C). Se a imagem sair boa, use ela como referência (imagem de entrada) nas próximas, para manter o mesmo traço.

Revisões de identidade dos locais: consulte `REVISOES-LOCAIS-OUTUBRO.md` e os documentos de fontes e prompts indicados ali. Para integrar ou visualizar, use `ASSETS-MANIFEST.json.jobs[].selectedFile`, que aponta à variante revisada. Os nomes sem versão abaixo identificam o conceito inicial; não substituem as referências reais selecionadas pelo dono. Não gerar fachadas ou geografia genéricas quando houver foto de identidade disponível.

---

## 1. Guia de estilo

**Clima geral:** miniaturas 3D com cara de brinquedo de mesa, cores vivas, formas arredondadas e polidas (plástico pintado, madeira envernizada), iluminação suave de estúdio, sombras macias. Nada realista, nada sombrio. Alegre, caloroso, com humor mineiro.

**Ilustrações 2D das casas:** cartoon simples, contorno escuro e limpo, sombreado leve, com cara de impresso em papel creme no tabuleiro. Sem texto na imagem: o jogo escreve nome e preço por cima (as IAs erram letras).

**Fidelidade local (reforçada pelo dono durante a produção):** as artes precisam lembrar Uberlândia. Para marcos reconhecíveis, usar fotografias claras do lugar real, com a fachada e a forma arquitetônica visíveis. Evitar litoral, baías, Pão de Açúcar, Cristo Redentor, montanhas escarpadas e ruas com relevo exagerado de Rio de Janeiro ou Ouro Preto. Nos bairros urbanos, priorizar relevo suave, ruas comuns, fachadas locais e cerrado. Fotografias pequenas, escuras ou cortadas não servem como base de arquitetura. Os personagens escolares devem seguir cartoon brasileiro cotidiano, sem olhos enormes e cabelo elaborado de anime.

### Paleta

| Uso | Cor |
| --- | --- |
| Marrom (Distritos) | `#8b5a2b` |
| Azul-claro (Zona Oeste) | `#7fd3f7` |
| Rosa (Zona Norte) | `#e66fb4` |
| Laranja (Leste popular) | `#f39237` |
| Vermelho (Avenidas do Centro) | `#e23d3d` |
| Amarelo (Leste universitária) | `#f5d327` |
| Verde (Históricos) | `#2fa84f` |
| Azul-escuro (Sul nobre) | `#2b4fa8` |
| Papel do tabuleiro | `#fbf5e6` (creme) e `#f7f0dc` |
| Tinta (contornos e texto) | `#24211c` |
| Destaque "sol" (botões, logo) | `#f4a83a` |
| Sorte ou Revés | `#f0892f` |
| Previsão do Tempo | `#7fb6e6` |
| Vermelho do logo | `#c8392b` |
| Madeira da mesa | `#5a3a22` |
| Fundo da interface | `#141821` |

Céu por estação (do protótipo): seco `#d98a4e`, chuva `#26364a`, Camaru `#2b1f3d`, volta às aulas `#8ec5e8`.

Fontes da interface (não precisa gerar, só para combinar o estilo): Baloo 2 (títulos, arredondada e gordinha) e Figtree (texto).

### Blocos de estilo (cole no fim de cada prompt)

**Bloco A: referência para o Tripo (personagens e objetos 3D)**

```
Style: cute toy-like 3D miniature figure, chibi proportions, vibrant saturated colors, rounded soft polished shapes, glossy painted plastic look, soft studio lighting, gentle shading. Single subject, full body, front view, centered, whole subject visible with margin around it, plain flat light gray background (#d9d9d9), no ground shadow, no props unless described, no text, no logo, no watermark.
```

**Bloco B: ilustração 2D impressa no tabuleiro (casas, cantos)**

```
Style: flat 2D cartoon illustration printed on a board game tile, bold clean dark outlines (#24211c), soft cel shading, vibrant but slightly warm print colors, cream paper background tone (#fbf5e6), simple readable shapes, cheerful mood, top area kept simple. No text, no letters, no numbers, no border, no frame, no watermark.
```

**Bloco C: peças gráficas (cartas, notas, logo, telas)**

```
Style: polished cartoon board game graphic design, cheerful Brazilian countryside city mood, vibrant colors, rounded friendly shapes, bold clean outlines, soft gradients, high readability, centered composition. No watermark.
```

### Formato e tamanho de saída

| Tipo | Ferramenta | Proporção | Tamanho | Fundo | Formato |
| --- | --- | --- | --- | --- | --- |
| Referência de peão ou objeto 3D | Leonardo, Gemini ou ChatGPT | 1:1 | 1024 x 1024 ou mais | cinza claro liso | PNG |
| Modelo 3D | Tripo (imagem para 3D) | | 10 a 30 mil polígonos, textura 1024 ou 2048 | | GLB |
| Casa comum do tabuleiro | 2D | 2:3 (em pé) | 768 x 1152 | creme | PNG |
| Canto do tabuleiro | 2D | 1:1 | 1024 x 1024 | creme | PNG |
| Centro do tabuleiro (opcional) | 2D | 1:1 | 2048 x 2048 | creme | PNG |
| Verso de carta e escritura | 2D | 5:7 (em pé) | 1000 x 1400 | conforme prompt | PNG |
| Nota de dinheiro | 2D | 2:1 (deitada) | 1600 x 800 | conforme prompt | PNG |
| Roleta | 2D | 1:1 | 2048 x 2048 | branco liso | PNG |
| Logo | 2D | 1:1 ou 3:2 | 2048 de largura | branco liso (o projeto recorta) | PNG |
| Telas (espera, vitória, falência) | 2D | 16:9 e 9:16 | 1920 x 1080 e 1080 x 1920 | conforme prompt | PNG |

Dicas:
- Gere 3 a 4 variações e fique com a melhor. Mande sempre PNG, nunca JPG.
- Para o Tripo, a imagem precisa ser um objeto só, de frente, inteiro, sem cortar pé nem cabeça, sem sombra no chão.
- Se a IA insistir em escrever texto na ilustração, acrescente "absolutely no text".

---

## 2. Ordem de prioridade e cronograma

O Tripo grátis dá uns 8 modelos por mês. Por isso as variações de casa por estação ficam como acessórios separados ou efeito no código, e não como modelos novos (detalhes na seção 5).

### O que gerar primeiro (para o jogo já ficar bonito)

1. **2 peões favoritos:** Periquito e Viola caipira (são os do protótipo). Referência 2D primeiro, depois Tripo.
2. **Casa e condomínio 3D** (versão base).
3. **3 ilustrações de casas do tabuleiro** para testar o estilo impresso: Tapuirama (marrom), Av. Afonso Pena (vermelho) e UFU (amarelo).
4. **Verso das cartas de Sorte e de Revés** e o **logo**.
5. Resto das 40 casas, por grupo de cor.
6. Objetos das estações e os outros peões.
7. Notas, escritura, roleta, telas.

As imagens 2D não têm limite apertado, então podem andar em paralelo com o Tripo.

### Cronograma sugerido do Tripo (8 modelos por mês)

| Mês | Modelos previstos |
| --- | --- |
| 1 | Periquito, Viola caipira, casa, condomínio, Sabiá, ônibus do SIT, boi de rodeio com peão, palco com dupla sertaneja |
| 2 | Alexandre Pires, Grande Otelo, Victor & Léo juntos, estudante de mochila, matinho seco, poste da CEMIG apagado; créditos restantes reservados para ajustes |
| 3 | Kit de acessórios de estação (bandeirinhas, poça, varal), dado 3D (opcional) e o que precisar refazer |

Se algum modelo sair ruim, refazer gasta crédito: capriche na imagem de referência antes de mandar.

---

## 3. Fluxo dos personagens (peões)

1. **Imagem de referência** (Leonardo, Gemini ou ChatGPT): corpo inteiro, vista de frente, pose em A (braços abertos uns 45 graus, pernas um pouco separadas), fundo cinza claro liso. Use o prompt do peão + Bloco A. Salve como `assets/raw/peoes/<nome>-referencia.png`.
2. **Tripo:** "Image to 3D" com essa imagem. Escolha estilo cartoon, textura em alta. Confira o modelo girando: se as costas saírem estranhas, gere também uma imagem de costas e use o modo de várias vistas (multiview), se disponível.
3. **Esqueleto (Rig):** peça o auto-rig de humanoide (bípede). Objetos com carinha (viola) foram desenhados com bracinhos e perninhas justamente para aceitarem esqueleto de bípede.
4. **Animações** a pedir no Tripo para cada peão (use a mais parecida da lista de animações prontas se o nome for outro):

| Animação | Nome no jogo | O que procurar no Tripo |
| --- | --- | --- |
| Parado | `parado` | idle, respiração leve, em loop |
| Pulando | `pulando` | jump (pulo curto no lugar; o deslocamento entre casas é feito no código) |
| Comemorando | `comemorando` | cheer, celebrate, victory, dance curta |
| Triste | `triste` | sad, defeated, disappointed |

5. **Exportar** GLB com esqueleto e as 4 animações num arquivo só: `assets/raw/peoes/<nome>.glb`. Se o Tripo exportar uma animação por arquivo, salve como `<nome>-parado.glb`, `<nome>-pulando.glb` etc.

**Pessoas reais:** caricatura chibi carinhosa e reconhecível pelo estilo (roupa, cabelo, instrumento, pose), sem exagerar traços físicos. Algumas IAs recusam gerar pessoas reais pelo nome. Nesse caso, tire o nome do prompt e mantenha a descrição; a ligação com a pessoa fica no nome do peão dentro do jogo.

---

## 4. Prompts

### 4.1 Peões (6 opções, 7 personagens individuais)

Todos: prompt + **Bloco A**. Base de cada peão: um pedestal redondo baixo e liso não entra na imagem (o jogo coloca a base colorida do jogador).

**Periquito** (mascote do Uberlândia Esporte Clube)
Arquivo: `assets/raw/peoes/periquito-referencia.png`
```
A cheerful green parakeet mascot character standing upright like a little person, big friendly eyes, small orange beak, bright green feathers (#2fa84f) with a yellow belly, wearing a tiny green and white soccer jersey and shorts, short wings shaped like hands, two small feet, A-pose, proud and playful expression.
```

**Alexandre Pires** (cantor, nasceu em Uberlândia em 1976)
Arquivo: `assets/raw/peoes/alexandre-pires-referencia.png`
```
Affectionate chibi caricature of Alexandre Pires, Brazilian pagode and romantic singer, warm big smile, short dark hair, elegant light suit with open collar shirt, holding a small microphone in one hand, charismatic friendly look, respectful and flattering, A-pose.
```

**Grande Otelo** (ator e comediante, nasceu em Uberlândia em 1915)
Arquivo: `assets/raw/peoes/grande-otelo-referencia.png`
```
Affectionate chibi caricature of Grande Otelo, classic Brazilian comedy actor from the 1940s and 1950s cinema, small and lively figure, expressive joyful face with a big smile, vintage striped suit with suspenders and a small hat, playful theatrical charm, respectful and flattering, A-pose.
```

**Victor & Léo** (a dupla cresceu em Uberlândia)
Arquivos: `assets/raw/peoes/victor-e-leo-referencia.png` e `assets/raw/peoes/victor-e-leo.glb`.
Decisão do dono: a dupla é um único peão, com os dois juntos na mesma peça. Gerar uma referência conjunta e exportar um modelo só. A animação de conjunto (pulinho e balanço) pode ser feita no código, sem depender de um auto-rig bípede para dois corpos. No Bloco A, substituir "Single subject" por "Two characters together forming a single game pawn".
```
Affectionate chibi caricature of the Brazilian sertanejo duo Victor & Leo together, two distinguishable brothers standing side by side as a single game pawn, Victor in a plaid shirt with an acoustic guitar, Leo in a burgundy shirt with a microphone, jeans and boots, warm gentle smiles, respectful and flattering, full bodies visible, compact composition, no pedestal. Use photographs of the real duo as identity references.
```
(Os dois personagens ficam sempre juntos no mesmo peão.)

**Viola caipira** (recorde mundial de 674 violeiros na Arena Sabiazinho, 2017)
Arquivo: `assets/raw/peoes/viola-caipira-referencia.png`
```
A cute anthropomorphic Brazilian viola caipira (ten-string folk guitar) character, warm honey wood body (#e39b3a) with darker edges, the sound hole as part of the belly, the headstock as a little hat-like head top with tuning pegs, big friendly eyes and a smile on the upper body, tiny arms and short legs with little cowboy boots, A-pose.
```

**Sabiá** (o pássaro do parque e do estádio)
Arquivo: `assets/raw/peoes/sabia-referencia.png`
```
A cute rufous-bellied thrush (sabia-laranjeira) bird character standing upright like a little person, soft brown back, bright orange-rust belly, big shiny eyes, small yellowish beak, wings shaped like little hands, two small feet, singing happily with a tiny music note vibe, A-pose.
```

### 4.2 Casa e condomínio 3D

Prompt + **Bloco A**. O jogo pinta uma faixa com a cor do dono, então a casa base usa cores neutras.

**Casa** (até 4 por lote)
Arquivo: `assets/raw/construcoes/casa-referencia.png` e `assets/raw/construcoes/casa.glb`
```
A tiny cute Brazilian countryside house miniature, single story, cream walls, terracotta clay tile roof, one green wooden door, two small windows with white frames, small front step, chunky rounded toy proportions, simple and readable from far away, three-quarter front view.
```

**Condomínio** (no lugar do hotel)
Arquivo: `assets/raw/construcoes/condominio-referencia.png` e `assets/raw/construcoes/condominio.glb`
```
A cute toy miniature of a small modern Brazilian residential condominium tower, 5 floors, white and warm gray walls, small balconies with glass, flat roof with a water tank, a little gated entrance with a palm tree on each side, chunky rounded toy proportions, simple and readable from far away, three-quarter front view.
```

**Variações por estação.** Para poupar créditos do Tripo, o caminho recomendado é: o projeto aplica cor e efeitos no código (poeira, brilho molhado, partículas) e você gera só um **kit de acessórios** pequeno, que o jogo encaixa em cima da casa e do condomínio. Se sobrar crédito, use os prompts completos abaixo (casa e condomínio inteiros já modificados).

| Estação | Acessório (1 modelo no kit) | Prompt de variação completa (opcional, troca a frase final do prompt da casa ou do condomínio) |
| --- | --- | --- |
| Tempo seco | tufo de mato seco e telha com poeira | `...with orange dust covering the roof, dry yellow grass tufts at the base, cracked dry ground patch, a withered small plant in a pot.` |
| Muitas chuvas | poça d'água com reflexo | `...with a wet glossy roof, raindrops on the windows, small water puddles around the base, a dripping gutter, a little yellow umbrella leaning by the door.` |
| Tempo do Camaru | cordão de bandeirinhas | `...decorated for a countryside fair night, colorful triangle bunting flags hanging from the roof, a warm glowing lantern by the door, a small hay bale at the side.` |
| Volta às aulas | varal com mochila e camiseta | `...with a student vibe, a clothesline with a backpack and a t-shirt, a bicycle leaning on the wall, a small sign on the window (blank, no text).` |

Arquivos: `assets/raw/construcoes/kit-seco.glb`, `kit-chuva.glb`, `kit-camaru.glb`, `kit-aulas.glb` (ou um único `kit-estacoes.glb` com os 4 lado a lado, que o projeto separa). Variações completas: `casa-seco.glb`, `condominio-chuva.glb` etc.

Prompt do kit único (Bloco A, troque "Single subject" por "Four small separate objects in a row"):
```
Four small separate toy miniature props in a row with space between them: a tuft of dry yellow grass with a dusty rock, a shallow blue rain puddle with a glossy surface, a short string of colorful triangle bunting flags on two tiny poles, a small clothesline with a backpack and a t-shirt.
```

### 4.3 Objetos 3D das estações

Prompt + **Bloco A**. Todos em escala de miniatura, ao redor da mesa. Chuva, poeira, fogos e relâmpagos são feitos no código.

| Estação | Objeto | Arquivo |
| --- | --- | --- |
| Tempo seco | matinho seco | `assets/raw/estacoes/matinho-seco-referencia.png` |
| Muitas chuvas | poste da CEMIG apagado | `assets/raw/estacoes/poste-cemig-referencia.png` |
| Tempo do Camaru | boi de rodeio com peão | `assets/raw/estacoes/boi-rodeio-referencia.png` |
| Tempo do Camaru | palco com dupla sertaneja | `assets/raw/estacoes/palco-sertanejo-referencia.png` |
| Volta às aulas | ônibus do SIT | `assets/raw/estacoes/onibus-sit-referencia.png` |
| Volta às aulas | estudante de mochila | `assets/raw/estacoes/estudante-referencia.png` |

**Matinho seco**
```
A small clump of withered cerrado vegetation: dry yellow grass, a small twisted leafless shrub with drooping brown leaves, on a patch of cracked orange-red earth, toy miniature.
```

**Poste da CEMIG apagado**
```
A cute toy miniature of a Brazilian concrete street light pole with power cables, the lamp turned off and dark, a tiny sad face on the lamp, a small puddle at its base.
```

**Boi de rodeio com peão** (pedir animação de pulo/coice no Tripo; se não houver para quadrúpede, o código faz o balanço)
```
A cute toy miniature white Nelore bull with a small hump and short horns, bucking playfully with front legs lifted, a cheerful cartoon cowboy (rodeo rider) in a purple shirt, jeans and a straw cowboy hat riding on top, one arm raised in the air, fun not violent.
```

**Palco com dupla sertaneja** (os cantores são genéricos, não são pessoas reais)
```
A cute toy miniature country music stage for a rural fair, wooden platform, dark purple backdrop with string lights, two generic cartoon sertanejo singers on it, one in a blue shirt with an acoustic guitar and one in a red shirt with a microphone, both wearing cowboy hats, small speakers on the sides.
```

**Ônibus do SIT** (o ônibus que dá a volta na mesa)
```
A cute chunky toy miniature Brazilian city bus, blue body (#1f6fb8) with a white stripe along the side, big round headlights with a friendly face look, full of tiny cartoon passengers visible through the windows, crowded and cheerful, side three-quarter view.
```

**Estudante de mochila** (pode virar peão de enfeite com animação de andar no Tripo)
```
A cute preteen Brazilian boy student from Uberlandia, Minas Gerais, with a nerdy bookish look, round glasses, ordinary short dark slightly curly hair, smaller expressive brown eyes, a rounded nose, a moss-green t-shirt and blue jeans, plain sneakers, a big blue backpack and a yellow notebook. Friendly shy smile. Cartoon painted toy miniature with moderate caricature, head and eyes proportionate, front-facing A-pose with arms separated from the torso. Fully clothed, no text. Avoid anime, manga, enormous glossy eyes and elaborate spiky hair. For this character, replace "chibi proportions" in Block A with "moderately caricatured Brazilian cartoon proportions, body about four heads tall".
```

### 4.4 As 40 casas do tabuleiro

Todas: prompt + **Bloco B**, proporção 2:3 (768 x 1152), menos os cantos (1:1, 1024 x 1024). Pasta: `assets/raw/casas/`, nome com o número da casa na frente. O jogo desenha a faixa de cor do grupo, o nome e o preço; a ilustração é só o lugar.

#### Cantos

**00 Marco Zero** (Praça Cícero Macedo, Fundinho). `00-marco-zero.png`, 1:1
```
A small charming historic town square in a Brazilian city, a stone marker monument as the city's point zero in the center, old colonial houses with colorful facades around it, cobblestone pavement, trees, a big friendly arrow on the ground pointing forward as a starting point, sunny morning.
```
Revisão selecionada: `casas/00-marco-zero-v2.png`, baseada na foto do usuário do Marco Zero real, com medalhão radial e fachadas históricas. O conceito genérico com obelisco e seta acima foi superado; histórico em `documentacao/revisoes/HISTORICO-REVISOES.md`.

**10 Cadeia** (só visitando). `10-cadeia.png`, 1:1
```
A cute cartoon small-town jail building with thick bars on a window, a sad but funny cartoon prisoner in striped clothes holding the bars, and a cheerful visitor outside waving with a basket of pao de queijo, humorous and light, corner composition.
```

**20 Parque do Sabiá** (Parada Livre). `20-parque-do-sabia.png`, 1:1
```
A big lush green city park in Brazil with a calm lake, tall trees, walking paths, people relaxing on the grass, a rufous-bellied thrush bird singing on a branch in the foreground, a football stadium roof peeking in the background, peaceful sunny afternoon.
```

**30 Vá para a Cadeia**. `30-va-para-a-cadeia.png`, 1:1
```
A funny cartoon Minas Gerais military police officer in a khaki uniform, black tactical vest, beret, belt and boots, blowing a whistle and pointing firmly to the side, a white PMMG pickup with blue, yellow and red stripes, blue POLÍCIA lettering and police decals matching raw/casas/referencias/pmmg-usuario.png, with blinking lights behind, comic and friendly, not scary, corner composition.
```

#### Marrom: Distritos

**01 Cruzeiro dos Peixotos**. `01-cruzeiro-dos-peixotos.png`
```
A tiny rural district in the Brazilian countryside, a small white chapel with a simple wooden cross in front, red dirt road, a few simple houses, cows grazing in green pasture, a cerrado tree, calm blue sky.
```

**03 Tapuirama**. `03-tapuirama.png`
```
A small Brazilian countryside town near a big blue reservoir lake, a little main square with a church, simple colorful houses, a fishing boat on the water, green hills and cerrado vegetation around, sunny day.
```

#### Azul-claro: Zona Oeste

**06 Luizote de Freitas**. `06-luizote-de-freitas.png`
```
A lively working-class Brazilian neighborhood, rows of simple colorful single-story houses with small gates, a street market stall with fruits, people chatting on the sidewalk, kids flying a kite, warm everyday vibe.
```

**08 Jardim Canaã**. `08-jardim-canaa.png`
```
A young residential Brazilian neighborhood with small new colorful houses, a little neighborhood bakery on the corner, a soccer field of red dirt with kids playing, young trees along the street, bright sunny day.
```

**09 Planalto**. `09-planalto.png`
```
A Brazilian residential neighborhood with its own small bus terminal, a covered bus platform with a blue city bus arriving, simple houses and a small commercial street around it, people waiting with bags, cheerful daily commute scene.
```

#### Rosa: Zona Norte

**11 Presidente Roosevelt**. `11-presidente-roosevelt.png`
```
A traditional residential Brazilian neighborhood, tidy houses with front gardens and flowering pink ipe trees, a busy local commercial street with small shops and a pharmacy, a neighborhood church tower, pleasant sunny day.
```

**13 Pacaembu**. `13-pacaembu.png`
```
A cozy Brazilian residential neighborhood, quiet street with colorful houses, a small square with a bench and a popsicle cart, a boy holding a toy board game box under his arm as a playful wink, pink flowering trees.
```

**14 Marta Helena**. `14-marta-helena.png`
```
A busy neighborhood main street in a Brazilian city, small shops with colorful awnings, a corner snack bar, people shopping, a motorcycle delivery rider, houses on the side streets, warm afternoon light.
```

#### Laranja: Zona Leste popular

**16 Custódio Pereira**. `16-custodio-pereira.png`
```
A popular Brazilian neighborhood with simple houses and small family businesses, a hardware store, a corner bar with plastic tables, a street with neighbors greeting each other, laundry on a balcony, warm orange sunset.
```

**18 Segismundo Pereira**. `18-segismundo-pereira.png`
```
A residential Brazilian neighborhood next to a wide avenue with a bus corridor, simple two-story houses, a small evangelical church and a bakery, a blue city bus passing on the avenue, sunny day.
```

**19 Tibery**. `19-tibery.png`
```
A modernist white curved concrete theater building designed in the style of Oscar Niemeyer, sweeping organic curves, a reflecting pool or open plaza in front, families walking around, a Brazilian neighborhood skyline behind, bright blue sky.
```

#### Vermelho: Avenidas do Centro

**21 Av. João Pinheiro**. `21-av-joao-pinheiro.png`
```
A traditional downtown avenue in a Brazilian countryside city, old commercial buildings with colorful facades and shop signs without letters, wide sidewalks with trees, cars and people shopping, lively daytime scene.
```

**23 Av. João Naves de Ávila**. `23-av-joao-naves-de-avila.png`
```
A wide modern city avenue with an exclusive central bus corridor, a long blue articulated bus on the dedicated lane, covered bus stations in the middle, tall buildings and a shopping mall on the sides, busy and dynamic.
```

**24 Av. Afonso Pena**. `24-av-afonso-pena.png`
```
A central downtown avenue next to a big city square with a white modernist acoustic shell stage (built in 1962), fountains, palm trees and pigeons, people sitting on benches, tall buildings around, vibrant city center.
```

#### Amarelo: Zona Leste universitária

**26 Umuarama**. `26-umuarama.png`
```
A university hospital complex in a Brazilian city, a large white hospital building with a red cross sign shape (no letters), a university campus with trees next to it, students in white lab coats walking, an ambulance parked, clean and hopeful.
```

**27 Santa Mônica**. `27-santa-monica.png`
```
A lively Brazilian college neighborhood, student houses with colorful walls, a bar with students at sidewalk tables, bicycles, a stationery copy shop, a bus stop with students holding backpacks and books, energetic young vibe.
```

**29 UFU (Campus Santa Mônica)**. `29-ufu-campus-santa-monica.png`
```
A large public federal university campus in Brazil, modern academic buildings with big glass windows, a wide green lawn with students sitting, a central library, a campus entrance gate (no letters), yellow ipe trees in bloom, inspiring sunny day.
```

#### Verde: Históricos

**31 Patrimônio**. `31-patrimonio.png`
```
The oldest neighborhood of a Brazilian countryside city founded in the 1800s, a small historic white church with a bell tower, simple colonial houses with wooden windows, a stone street, old trees, nostalgic golden light.
```

**32 Fundinho**. `32-fundinho.png`
```
A charming historic city center in Brazil, steep cobblestone streets, colorful old colonial and art deco houses, a small cultural center and museum, cafes with outdoor tables, artists and visitors, cultural and cozy atmosphere.
```

**34 Av. Rondon Pacheco**. `34-av-rondon-pacheco.png`
```
A wide Brazilian city avenue with a green central median along a channeled stream, rows of restaurants and bars with outdoor tables on the sides, evening lights turning on, a few puddles on the road as a hint that it floods in the rain, lively food scene.
```

#### Azul-escuro: Zona Sul nobre

**37 Jardim Karaíba**. `37-jardim-karaiba.png`
```
An upscale gated residential community in Brazil, modern elegant houses with large glass walls, manicured lawns, palm trees, a swimming pool, a security gatehouse at the entrance, clean and luxurious, golden hour.
```

**39 Morada da Colina**. `39-morada-da-colina.png`
```
Luxurious modern mansions on top of a green hill overlooking a Brazilian city skyline, infinity pool, tall palm trees, a fancy car in the driveway, dramatic sunset sky, the most expensive address in town.
```

#### Companhias de transporte

**05 Transporte Coletivo (Terminal Central)**. `05-transporte-coletivo.png`
```
A big central city bus terminal in Brazil, large covered platforms, several blue city buses with white stripes lined up, crowds of commuters with backpacks, a big clock on the wall, busy morning rush hour.
```

**15 Aeroporto César Bombonato**. `15-aeroporto.png`
```
A brand new modern regional airport terminal in Brazil, sleek glass and steel building, a commercial airplane taking off over it, a control tower, travelers with suitcases, clear blue sky.
```

**35 Rodoviária Castelo Branco**. `35-rodoviaria.png`
```
A busy intercity bus station in a Brazilian city, big long-distance coaches parked at numbered platforms (no numbers visible), travelers with suitcases and bags, a snack kiosk selling pao de queijo, warm travel atmosphere.
```

#### Companhias de serviço

**12 CEMIG** (energia). `12-cemig.png`
```
An electric power substation with tall transmission towers and power lines, a giant glowing light bulb as a symbol, little sparks of electricity, a bright city at night in the background, energetic and friendly.
```

**25 Algar Telecom** (telefone e internet). `25-algar-telecom.png`
```
A tall telecommunications tower with antennas sending colorful signal waves, fiber optic cables glowing in rainbow colors, a smartphone and a vintage telephone floating as icons, a city in the background, modern tech vibe.
```

**28 DMAE** (água, esgoto e lixo). `28-dmae.png`
```
A big water tower and treatment plant with clean blue water, a friendly water drop character, a garbage collection truck in the foreground, a faucet pouring clear water, green and blue fresh palette.
```

**36 Praia Clube** (clube). `36-praia-clube.png`
```
A big sports and leisure club in a Brazilian city without a beach, a huge swimming pool with blue water and umbrellas, a volleyball court with a match happening, palm trees, a beach-like atmosphere far from the sea, sunny and fun.
```

#### Casas especiais

**02, 17, 33 Sorte ou Revés** (uma imagem só, usada nas três). `sorte-ou-reves.png`
```
A big playful three-dimensional question mark in bright orange (#f0892f), surrounded by flying coins, a four-leaf clover on one side and a banana peel on the other side, symbol of luck and bad luck, fun and dynamic.
```

**07, 22 Previsão do Tempo** (uma imagem só, usada nas duas). `previsao-do-tempo.png`
```
A cheerful weather symbol composition in light blue (#7fb6e6): a sun, a rain cloud, a festive firework and a school backpack arranged in a circle like a spinning wheel, a weather vane in the center, playful and magical.
```

**04 IPTU** (pague 200). `04-iptu.png`
```
A funny cartoon scene of a person receiving a long property tax payment booklet that unrolls to the floor, a little house with a worried face, a calculator and coins flying away, humorous not stressful.
```

**38 Camaru: Lucros e Dividendos** (receba 200). `38-camaru.png`
```
A big agricultural and livestock fair in Brazil, white Nelore cattle in exhibition pens, a rodeo arena, a Ferris wheel and colorful tents, food stands, cowboy hats, festive lights, coins and money falling like confetti, joyful.
```

**Centro do tabuleiro (opcional)**. `centro-tabuleiro.png`, 1:1, 2048 x 2048
```
A charming illustrated map of a Brazilian countryside city seen from above, green cerrado around, a big park with a lake, a university campus, a modernist white theater, avenues and colorful neighborhoods, a river and a reservoir at the edge, the center left as an empty cream area for a logo.
```

### 4.5 Peças do jogo

**Dados** (o jogo já faz dados 3D no código; isto é só textura das faces, opcional). `assets/raw/pecas/dado-faces.png`, Bloco C, 1:1
```
A texture sheet with six square dice faces in a 3 by 2 grid, each face cream white (#fffdf6) with rounded corners, pips from 1 to 6 in dark ink (#24211c), the 1 pip shaped like a small orange sun, clean flat design, plain white background.
```

**Roleta das estações**. `assets/raw/pecas/roleta.png`, Bloco C, 1:1, 2048 x 2048
```
A top-down circular prize wheel divided into four equal slices: dry season slice in orange (#d98a4e) with a cracked earth and sun icon, rainy season slice in dark blue (#26364a) with a rain cloud and lightning icon, countryside fair season slice in deep purple (#2b1f3d) with bunting flags and fireworks icon, back to school slice in sky blue (#8ec5e8) with a backpack and bus icon, golden rim with light bulbs, no text, plain white background, perfectly centered and flat.
```
(O ponteiro e os nomes das estações o jogo desenha.)

**Verso da carta de Sorte**. `assets/raw/cartas/verso-sorte.png`, Bloco C, 5:7
```
The back design of a board game card, vertical, rounded corners, bright orange (#f0892f) background with a subtle sunburst pattern, a big cheerful golden four-leaf clover and a smiling sun in the center, flying coins, decorative thin cream border, no text.
```

**Verso da carta de Revés**. `assets/raw/cartas/verso-reves.png`, Bloco C, 5:7
```
The back design of a board game card, vertical, rounded corners, deep red-purple background with a subtle storm pattern, a funny cartoon banana peel and a small rain cloud in the center, a pequi fruit on the side, decorative thin cream border, humorous not scary, no text.
```

**Escritura (moldura)**. `assets/raw/cartas/escritura-moldura.png`, Bloco C, 5:7
```
An empty property deed card frame for a board game, vertical, cream paper (#fbf5e6) with a fine ornamental border in dark ink, an empty colored band at the top left as plain white (it will be recolored), a small house and key emblem at the bottom, lots of empty space in the middle for text, subtle paper texture, no text.
```
(O jogo pinta a faixa com a cor do grupo e escreve nome, aluguéis e hipoteca.)

**Notas do Banco do Triângulo** (1, 5, 10, 20, 50, 100, 500). `assets/raw/dinheiro/nota-<valor>.png`, Bloco C, 2:1, 1600 x 800

Prompt base (troque a cor e o símbolo de cada valor):
```
A cartoon board game banknote, horizontal, main color [COR], ornamental guilloche border, a triangle emblem on the left, a cute illustration of [SÍMBOLO] in an oval on the right, a large clear number "[VALOR]" in the corners and center, small text "BANCO DO TRIÂNGULO" at the top, playful and clean.
```

| Valor | Cor | Símbolo |
| --- | --- | --- |
| 1 | white and light gray | a pao de queijo |
| 5 | pink (#e66fb4) | a pequi fruit |
| 10 | yellow (#f5d327) | a yellow ipe tree |
| 20 | light blue (#7fd3f7) | a rufous-bellied thrush bird |
| 50 | orange (#f39237) | a viola caipira guitar |
| 100 | green (#2fa84f) | a white Nelore bull |
| 500 | dark blue (#2b4fa8) | a modernist acoustic shell stage |

O ChatGPT é o que melhor escreve números e texto. Se sair texto errado, gere sem número e sem texto (troque a frase do número por "empty space for numbers, no text") que o jogo escreve por cima.

**Logo do jogo**. `assets/raw/logo/logo.png`, Bloco C, 3:2, fundo branco liso
```
A playful board game logo reading "BANCO IMOBILIÁRIO" in smaller dark letters on top and "UBERLÂNDIA" in big bold rounded red letters (#c8392b) below, chunky friendly font like Baloo, a little toy house with a terracotta roof and a golden sun (#f4a83a) behind the text, a small triangle shape as a nod to the Triângulo Mineiro region, plain white background.
```
Se a IA errar os acentos, gere só o emblema (casinha, sol e triângulo, sem texto) como `logo-emblema.png`; o projeto monta o texto com a fonte Baloo 2.

**Tela de sala de espera**. `assets/raw/telas/espera-paisagem.png` (16:9) e `espera-retrato.png` (9:16), Bloco C
```
A cozy wooden game table seen from above at a slight angle, a closed board game box, scattered toy houses, dice and colorful cards, a city skyline of a Brazilian countryside town through a window in warm sunset light, inviting mood, large empty area in the center for a room code and QR code, no text.
```

**Tela de vitória**. `assets/raw/telas/vitoria-paisagem.png` e `vitoria-retrato.png`, Bloco C
```
A festive celebration scene on a board game table, a golden trophy shaped like a house in the center, confetti, fireworks, flying banknotes and coins, a stage with warm spotlights, joyful, large empty area at the top for the winner's name, no text.
```

**Tela de falência**. `assets/raw/telas/falencia-paisagem.png` e `falencia-retrato.png`, Bloco C
```
A funny bittersweet board game scene, an empty wallet with a moth flying out, a toy house with a "sold" style tag (blank), a small rain cloud over an empty chair, a cup of coffee and a pao de queijo as consolation, humorous and gentle, large empty area for text, no text.
```

---

## 5. Pós-processamento e entrega

- **Tripo:** exporte em **GLB** (com textura embutida e, nos personagens, com esqueleto e animações). Se perguntar, escolha textura PBR e algo entre 10 e 30 mil polígonos. Não precisa reduzir nada.
- **Imagens:** salve em **PNG**, no maior tamanho que a ferramenta der. Não precisa recortar fundo nem redimensionar.
- **Onde salvar:** tudo em `assets/raw/`, nas pastas `peoes/`, `construcoes/`, `estacoes/`, `casas/`, `cartas/`, `pecas/`, `dinheiro/`, `logo/` e `telas/`, com os nomes sugeridos. Guarde também a imagem de referência de cada modelo 3D.

A compressão fica por conta do projeto: os GLB passam pelo `gltf-transform` (meshopt e redução de textura) e as imagens viram WebP no tamanho certo para o celular. Você só precisa jogar os arquivos originais em `assets/raw/` com os nomes sugeridos. Se mudar algum nome, tudo bem, só avise.

---

## 6. Licença

Modelos gerados no plano grátis do Tripo ficam públicos, com licença CC BY (qualquer um pode ver e reutilizar, dando crédito). Para um jogo privado do casal isso não é problema. Se o jogo um dia virar público, veja a seção "Se o jogo virar público" do `CLAUDE.md`: arte 100% original, troca de marcas reais por paródias, autorização de imagem das pessoas reais usadas como peões (ou troca por personagens inventados) e revisão das licenças de cada modelo e ilustração (talvez regerar os modelos no plano pago).
