# Assets do Banco Imobiliário Uberlândia

Preview das 40 posições: abra `TABULEIRO-PREVIEW.html`. Após mudar `selectedFile` no inventário, execute `node ferramentas/atualizar-galeria.cjs` e `node ferramentas/atualizar-tabuleiro-preview.cjs`; o segundo comando resolve as variantes selecionadas e confere que os PNGs existem. Notas de integração e histórico de referências estão em `documentacao/revisoes/`.

Os originais PNG ficam em `raw/`, com os nomes definidos em `PROMPTS.md`. Abra `GALERIA.html` para revisar as imagens. `ASSETS-MANIFEST.json` registra os prompts e o estado de produção; execute `node ferramentas/atualizar-galeria.cjs` para atualizar a galeria e o inventário após acrescentar arquivos.

## Referências aprovadas

- Periquitão do Uberlândia Esporte Clube: `raw/peoes/periquito-referencia-v2.png`, aprovado pelo dono. A versão genérica inicial não deve orientar o modelo final.
- Viola caipira: `raw/peoes/viola-caipira-referencia.png`, conceito inicial com ajuste das tarraxas e cordas.

## Imagens e modelos 3D

Imagens com sufixo `-referencia.png` são entradas para conversão no Tripo, não modelos 3D prontos. O ambiente atual possui geração de imagens, mas não uma conexão com o Tripo.

Para os personagens individuais, exportar GLB com textura embutida, esqueleto e animações `parado`, `pulando`, `comemorando` e `triste`. Por decisão do dono, Victor & Léo são um único peão e um único modelo `victor-e-leo.glb`, com os dois juntos; animações de conjunto podem ser feitas no código. Para construções e objetos de cenário, exportar GLB com textura embutida; os acessórios de estação são separados para economizar créditos. Parâmetros sugeridos no documento: 10 a 30 mil polígonos e textura 1024 ou 2048.

Os PNGs de `casas/`, `cartas/`, `pecas/`, `dinheiro/`, `logo/` e `telas/` são arte raster. Nome, preço e faixa de cor das casas são desenhados pelo jogo. Dados e efeitos climáticos já têm implementação prevista em código. Compressão de GLB e conversão para WebP pertencem à etapa de integração do projeto.

## Escopo dos peões

A lista atual contém seis opções: Periquitão, Alexandre Pires, Grande Otelo, Victor & Léo, Viola caipira e Sabiá. São sete personagens representados em seis peões. Não gerar nem integrar o peão excluído pelo dono.

## Processo

Geração pela ferramenta integrada `image_gen`, preservando os prompts por arquivo no inventário. Os arquivos não são sobrescritos durante revisões de conceito. Referências externas ficam em subpastas `referencias/` e suas fontes são registradas na documentação da peça.

Uma imagem gerada precisa ser conferida antes da integração: identidade de personagens e lugares, enquadramento, espaço para textos, letras quando houver e fidelidade do estilo. O inventário distingue geração de conclusão da etapa 3D.

