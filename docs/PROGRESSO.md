# Progresso do desenvolvimento

Atualizado em 02/10/2026.

## Checkpoint para a próxima sessão (ler primeiro)

**Onde estamos (02/10/2026, madrugada):** o jogo é jogável de ponta a ponta em 3D, com bots (modo solo), arte 2D aplicada (casas, centro, dados, cartas, dinheiro, logo, telas), cartas de casa com flip, mão de cartas em roda, roleta em cartaz, avisos grandes, câmera com zoom livre, ordem dos eventos sincronizada com a animação, clima da chuva caprichado e interface nativamente escura (o Chrome do S26 do dono escurece sites). O servidor roda no PC do dono (`pnpm --filter @bi/server start`, porta 3000, interface em `packages/client/dist`, refazer com `pnpm --filter @bi/client build`). Tudo isto está descrito nas seções abaixo, da mais nova para a mais antiga.

**Feito por último (02/10, madrugada; tudo com testes: 120 + 206 + 46, e2e, build e servidor da porta 3000 atualizados):**
1. **Dia normal:** a partida começa em "Dia normal" (sem efeito) e a roleta tem 5 setores (Dia normal, Tempo seco, Muitas chuvas, Volta às aulas, Tempo do Camaru). Motor (`Estacao` ganhou `normal`, `ESTACOES.normal`, `multiplicadorEstacao`, `shared/test/estacao-normal.test.ts`), cliente (`AMBIENTES.normal`, `EXTRAS_DA_ESTACAO.normal`, `criarDiaNormal` em `clima.ts`), roleta (`ORDEM_DOS_SETORES` com 5, `RoletaTela` sem ajuste, arte `public/arte/mesa/roleta.webp` gerada por `assets/ferramentas/converter-roleta5.py` a partir da arte original mais um setor desenhado; a roda 3D da roleta foi removida, só existe o cartaz). `?demo=roleta-normal` (ou seco, chuvas, aulas, camaru) mostra cada resultado; verificado que o ponteiro para no setor certo. Recortes da arte nos setores ainda podem ser refinados com o dono.
2. **Camaru festivo (agente H, que parou por limite de sessão perto do fim; eu terminei a verificação):** noite azul-violeta com estrelas, varal de lâmpadas coloridas, bandeirinhas, balões, refletores e luzes que se mexem, confete, lanternas, fogos, palco com LEDs, boi, halos nas casas afetadas e selo de festa (`mesa/clima/camaru.ts` compondo `festa.ts`, `ceuDeFesta.ts`, `luzesDeFesta.ts`, `confete.ts`, `fogos.ts`, `palcoDeFesta.ts`, `boiDeRodeio.ts`, `casasDaFesta.ts`, `texturasFesta.ts`; `test/festa.test.ts`). Comparação com a seca e o dia normal em `docs/screenshots/camaru-seco-normal-lado-a-lado.png`. **Não verificado:** o desempenho no S26 (muitas partículas e luzes), a tela principal em movimento, o selo "FESTA! R$ 400" de perto.
3. **Mão de cartas guardável:** arrastar a mão para baixo a guarda (só uma bordinha), puxar para cima ou tocar mostra de novo; a escolha fica em `localStorage` (`bi:mao-guardada`). A roda também ficou menor (114 px, cartas 66x92) para não invadir o tabuleiro.
4. **Carta de compra:** a folha reserva mais espaço (`--reserva`) quando há duas linhas de aviso, para a carta não ser cortada; na compra diz "Do grupo, você já tem N de M".
5. **Donos do grupo na carta:** `colegasDaCasa` (shared, testado) e chips com o dono de cada casa do conjunto na frente e no verso de `CartaCasa`.
6. `testes/e2e.py`: decide a compra pela carta que abre sozinha e espera mais voltas pela roleta (os turnos ficaram mais lentos por causa da animação sincronizada).

**Próximas ideias do dono (ainda não feitas):** casas afetadas dinâmicas também nas outras estações (seco: DMAE e Distritos; Camaru; aulas), como foi feito na chuva; escolher a variante final de cada ilustração de casa (`assets/MAPA-ASSETS.json` e `assets/GALERIA.html`); modelos 3D do Tripo (peões, casa, condomínio, objetos das estações), que só o dono pode gerar; música por estação; decidir se o bot deve deixar de usar a Incorporadora (pergunta ainda sem resposta).

**Para retomar:** `pnpm install`, `pnpm test`, `pnpm typecheck`, `python testes/e2e.py` (precisa de `pnpm --filter @bi/client build` antes), depois olhar esta seção e `git status`. Cada tela nova deve ser conferida no Chrome simulando celular, com e sem `--enable-features=WebContentsForceDark`. Nada do que está aqui foi testado ainda no S26 nem no iPhone reais além do que o dono viu jogando.

**Próxima tarefa:** o dono joga no celular (S26) e dá retorno sobre desempenho, a roda de cartas, a carta, a roleta de 5 setores e o Camaru; depois casas afetadas dinâmicas nas outras estações, a etapa 9 (acabamento: sons, tutorial curto, PWA, desempenho) e os modelos 3D.

**Avaliação da arte em `assets/raw/` (02/10, o dono vai continuar depois):**
- **Aproveitável direto (arte 2D, converter para WebP otimizado):** as 40 casas (37 ilustrações únicas; Sorte ou Revés e Previsão do Tempo reaproveitam a mesma; várias têm versões v2, v3..., falta escolher a final de cada uma, ver `assets/MAPA-ASSETS.json` e `assets/GALERIA.html`), molduras de escritura e versos de Sorte e Revés, as 7 notas do Banco do Triângulo, logo, faces dos dados, roleta das estações e as telas de espera, vitória e falência (retrato e paisagem). Encaixe: casas têm proporções 1024x1536 e 1254x1254, precisam de recorte para o tabuleiro 3D.
- **Só referência, precisa do Tripo (tarefa do dono, o Claude não tem conexão):** os 7 peões (Periquito aprovado; Viola caipira ainda conceito; Victor & Léo é um modelo único com os dois), casa, condomínio e objetos das estações (boi, palco, ônibus, estudantes, poste da CEMIG, matinho, kits). Ordem sugerida: peões, casa e condomínio, objetos das estações. Escolher uma variante de estudante e de poste antes de gastar crédito.
- **Cuidados:** `assets/raw/` pesa 285 MB e não está no git (só ferramentas, manifestos e documentação entram); fazer backup à parte. `assets/raw/referencias/` tem fotos de terceiros só para consulta, não vão para o jogo. A foto-fonte de Victor & Léo só serve enquanto o jogo for privado.
- **Plano ao retomar:** (1) escolher a variante final de cada casa; (2) script que converte as escolhidas para WebP em `packages/client/public/arte/` (tamanho máximo ~512 px nas casas); (3) usar como textura nas casas 3D, escrituras da mão, notas, faces dos dados, roleta, logo e telas; (4) quando os GLB chegarem, carregar com GLTFLoader, comprimir com gltf-transform e tocar as animações com AnimationMixer.

**Carta redesenhada, roleta em cartaz, compra ao cair, mão em roda e chuva (02/10, madrugada):**
- **Carta:** a moldura creme com um painel escuro colado (parecia um buraco) foi trocada por uma moldura inteira em SVG (`lib/moldura.ts`: dourado, couro escuro, fio interno, enfeites nos cantos, fio dourado da foto, aro do selo de preço) e fita da cor do grupo; texto sempre claro. Regra de luminância para cores do grupo (`luminancia`, `fundoDeCor`, `fundoDePonto`, `test/moldura.test.ts`). Mão de cartas e Habeas Corpus no mesmo padrão. Botões de destaque (`--botao-sol`, `--botao-verde`) e dados do topo nativamente escuros. Comparados com e sem `WebContentsForceDark`.
- **Roleta em cartaz:** `componentes/RoletaTela.svelte` (arte `roleta.webp` recortada em círculo, ponteiro que balança, tique por divisa, `planoDaRoleta` e `progressoDaRoleta` reaproveitados, resultado com o efeito, toque dispensa); a arte já vem girada 45 graus do script, então `GIRO_DA_ARTE = 0`. `Cena.girarRoleta` usa `girarRoletaNaTela` se existir (a roda 3D virou reserva), `Mesa3D` mostra o cartaz e a grade 2D (`Avisos`) usa o mesmo componente. Verificado: para no setor sorteado.
- **Compra ao cair:** `Partida` abre a carta sozinha quando `fase === decisao_compra` e é a minha vez (só depois da animação); `CasaDetalhe` mostra "Comprar por R$ X" (verde), "Não comprar" (ou "Seguir sem comprar" sem saldo), o saldo antes e depois e "Decidir depois". `Mesa3D.focarCasa` guarda o pedido se a cena ainda não carregou. Verificado em partida real contra o bot.
- **Mão em roda:** `lib/roda.ts` (posição por distância ao foco, elástico, inércia, mola; 8 testes) e `MaoCartas.svelte` reescrito; o selecionar-passando-o-dedo saiu. Verificado com toque via CDP (arrastar, soltar com inércia, tocar numa carta de fora, tocar no centro). A roda gira a cada quadro: não verificado o desempenho no S26.
- **Chuva (agente G):** `mesa/clima/alagamento.ts`, `apagao.ts`, `rondonAlagada.ts`, `cemigApagada.ts`, `texturasClima.ts` (+ `orcamento.ts`, `chuvas.ts`, `test/chuvaClima.test.ts`): água viva com ondas e espuma na Rondon, anéis de ondulação, objetos boiando, placa "ALAGOU!", selo "ALAGADA"; CEMIG escurecendo e falhando, poste, fio com faíscas, luz de emergência, selo "SEM ENERGIA", acende no relâmpago; respingos e poças gerais. Com a câmera aproximada a placa podia ficar atrás dos atalhos: agora a casa fica mais baixa na tela (`DESLOCAMENTO_DA_FOLHA` 0,2) e os atalhos do topo somem com a carta aberta. **Não verificado:** desempenho e a sensação do movimento no S26; o selo de R$ 0 do tabuleiro pode ficar atrás da placa nova.
- **Testes:** 115 + 178 + 46, e2e sem falhas (o teste da roleta espera o resumo no celular).

**Ordem dos eventos, zoom, cartas com flip e interface escura (02/10, madrugada):**
- **Ordem:** `mesa/fila.ts` ganhou o passo `marco` (um por evento, só quando há `Apresentacao`) e `Lote.aoTerminar`; `lib/apresentacao.ts` (`ApresentacaoDeLote`, `agendaDoLote`) garante ordem e um único fim; `conexao.svelte.ts` tem três modos (`mesa`, `controle` por estimativa com teto de 6 s e a roleta depois de girar, `imediato`) e só aplica `publico` e `privado` no fim do lote. `enviando` agora também vale enquanto há lote em apresentação (botões travados). `liberarApresentacoes()` quando a mesa sai da tela. Verificado no Chrome: "tirou 3 e 5" aos 1,3 s e botões de comprar aos 3,6 s, depois do peão andar.
- **Câmera:** `mesa/controle.ts` reescrito com centro livre (`poseDaCamera` aceita `centro`; `ZOOM_MAXIMO` 1,25), `mesa/pinca.ts` (zoom no ponto entre os dedos e arrasto, puro e testado), `focarCasa` (gira para o lado de fora da casa e sobe a imagem 27% para a folha), `Mesa3D` exporta `focarCasa` e `voltarMesa`, `Partida` fecha a carta quando a mesa volta e aproxima quando a carta abre pela mão. Verificado com toque simulado via CDP. **Não verificado:** toque real no S26 e no iPhone, pinça com os dois dedos de verdade (sensação do ritmo, 200 px por unidade de zoom).
- **Cartas (agente F):** `CartaCasa.svelte` com flip 3D (foto na frente, detalhes no verso, arrastar acompanha o dedo, botão ↻, reduced-motion), `CasaDetalhe` virou folha inferior sem fundo escuro, `MaoCartas` com minifoto, Sorte ou Revés e Habeas Corpus redesenhados. Lógica pura em `lib/virada.ts` e `lib/cartaCasa.ts`. Pendente: `subtituloDaCasa` repete a regra de `mesa/texturas.ts`.
- **Escurecer sites:** reproduzido no PC com `--enable-features=WebContentsForceDark`; cartas, carteira, dados do topo, "Você está em" e a grade 2D agora são nativamente escuros. Dados do topo: pontos como texto claro (fundos claros somem sob o forçado). `docs/screenshots/casa-zoom-normal-e-forcedark.png` compara os dois.
- **Outros:** avisos pequenos no alto da tela (cobriam o botão de jogar); `.partida.mesa3d` usa `100dvh` (o `100svh` deixava um vazio embaixo no Chrome do Android); `testes/e2e.py` espera os botões voltarem. Testes: 115 + 158 + 46, e2e sem falhas. **Não verificado:** carta de Sorte ou Revés aberta e Habeas Corpus em aparelho real, e a folha ao tocar noutra casa com ela aberta.

**Cores dos grupos e mão interativa (02/10, noite):** (1) Os grupos pareciam iguais por dois motivos: a paleta tinha vários tons quentes próximos e, no tempo seco, a luz alaranjada tingia a mesa toda. Agora a paleta (`GRUPOS` em `shared/src/meta.ts`) é mais separada (distância mínima de cor em CIELAB de 48,8 com luz branca e 36,1 sob a luz seca, contra 40 e 29,8 antes; `shared/test/grupos.test.ts` protege isso), a faixa do grupo nas casas cresceu de 10% para 15% (`FRACAO_FAIXA_DO_GRUPO`) e é uma peça 3D sem iluminação em cada casa (`tabuleiro3d.ts`, `MeshBasicMaterial` por grupo), e a luz do tempo seco ficou menos alaranjada (ambiente 0xffe6c8, sol 0xffd9a8, 3,3). O céu e o chão continuam laranja. Comparação em `docs/screenshots/cores-grupos-antes-depois-seco.png`. `?demo=estacao-seco` (ou chuvas, camaru, aulas) abre a mesa naquela estação. (2) Mão de cartas: passar o dedo pelo leque seleciona a carta sob o dedo (ela sobe, cresce e ganha brilho na cor do grupo, com tique de vibração no Android); ao soltar continua levantada até tocar fora da mão; tocar na carta amplia como antes. Funciona com mouse passando por cima. Verificado no Chrome com toque via CDP (seleção segue o dedo, soltar mantém, tocar fora limpa, tocar abre a carta ampliada). **Não verificado:** toque real no S26 e no iPhone, a faixa do grupo na chuva e no Camaru (a faixa não é iluminada, então pode brilhar à noite), e se as cores novas agradam ao dono.

**Arte 2D aplicada (02/10, noite, feita por 4 agentes em paralelo, cada um com seus arquivos):** dist e `public/arte` somam 3,1 MB de WebP/PNG (casas 1,5 MB, centro 0,3, telas 0,6, ícones 0,16, cartas 0,17, dinheiro 0,19, dados e roleta 0,14). Cada imagem entra depois do início da partida e a textura em canvas fica como reserva.
- **Casas e centro:** `assets/ferramentas/converter-casas.py` lê a variante escolhida em `MAPA-ASSETS.json` e gera `public/arte/casas/00.webp` a `39.webp` (cantos 448 px, demais 320 px) e `public/arte/centro/centro.webp`. `mesa/arteCasas.ts` (puro, testado) e `texturaDaCasaComArte` (cantos e casas sem compra incluídos). O centro usa a arte com o título e os dois montes redesenhados por cima (a imagem não os traz). Se um dia o dono trocar a variante de uma casa, é só mudar o `MAPA-ASSETS.json` e rodar o script de novo.
- **Dados e roleta:** `mesa/arteMesa.ts`, `converter-mesa.py`, faces recortadas da folha (a face 1 é o sol, as outras 5 seguem em canvas se a imagem falhar, valor a valor), conferido que o número sorteado fica em cima para 1 a 6. A ordem dos setores da arte da roleta difere da `LISTA_ESTACOES`: `ORDEM_DOS_SETORES` em `roleta.ts` e giro de 45 graus (contrato com o servidor intacto). Cenários `?demo=roleta` e `?demo=dados-A-B`.
- **Cartas e dinheiro:** moldura da escritura na mão e na carta ampliada (texto em HTML por cima), Sorte e Revés com arte de fundo e painel de texto creme, e pilhas de notas na carteira (`lib/notas.ts`, testado).
- **Logo e telas:** logo na tela inicial e no lobby, ícones do app 180, 192 e 512 (`manifest` e `index.html`), fundos de espera no lobby e na `/tela`, fundos de vitória e falência na `Fim.svelte`. O logo tinha fundo branco e foi recortado.
- **Verificado:** 113 + 131 + 46 testes, 0 erros de tipo, `testes/e2e.py` sem falhas, partida real contra o bot no Chrome. **Não verificado:** iPhone e S26 reais (desempenho com 40 imagens e DPR 3), instalação do app com os ícones novos, a tela de falência, a carta de Revés aberta, carta ampliada de companhia, as 40 casas olhadas de perto uma a uma, troca de textura durante a mudança de estação.
- **Arte a rever com o dono:** na Sorte ou Revés a placa de texto cobre a parte de baixo da ilustração (casas do tabuleiro) e o painel de texto da carta aberta cobre parte do trevo; na escritura dos Distritos a faixa de cor fica sem ícone; no celular as ilustrações das casas ficam pequenas.

**Avisos grandes e histórico pelo texto da ação (02/10, noite):** `lib/destaques.ts` (puro, 9 testes) decide por evento e por quem olha: cartão grande, aviso pequeno ou nada. `jogo.destaques` é a fila (máx. 4), `CartaoDestaque.svelte` mostra um por vez (tempo próprio, barra que esvazia, clarão vermelho e tremor nos ruins, respeita `prefers-reduced-motion`, versão maior em telas largas). Com a mesa 3D ativa, cada aviso espera `duracaoDaAnimacao` dos eventos anteriores do lote (dados, pulos); em modo controle e na grade não espera. O texto do topo da mesa (`.ticker`) virou botão que abre o histórico. Cenários `?demo=incorporadora`, `?demo=aluguel` e `?demo=preso` mostram os cartões. Verificado no Chrome simulando celular e jogando contra o bot (aluguel e condomínio do bot apareceram, sem erros). **Não verificado:** o tempo certo da espera em celular de verdade (as durações são estimativas) e o aviso com 4 ou mais acontecimentos de uma vez.

**Toque numa casa abre o detalhe (02/10, noite):** no POV, `ControleDeCamera.tocar` descobre a casa tocada (`casaNoPonto`) e chama `aoTocarCasa`; o zoom por toque saiu (a pinça continua), junto com o botão "Detalhes da casa". O painel abre num `setTimeout(0)` porque, abrindo no `pointerup`, o `click` do mesmo toque caía no fundo do painel novo e o fechava na hora (só funcionava em algumas casas). Verificado no Chrome simulando celular: 6 casas de pontos diferentes abrem a certa. Na tela principal o toque continua sem efeito. **Não verificado:** toque real no S26 e no iPhone.

**Modo solo com bots e teste da arte (02/10, noite):**
- **Modo solo:** `packages/shared/src/sim/bot.ts` (extraído do simulador, que continua igual) tem `jogadaDoBot(estado, rng, ehBot)`: devolve a jogada só quando quem precisa agir é um bot (vez, dívida, votação, resposta a proposta de troca, concordar em encerrar). No servidor, `JogadorInterno.bot`, `adicionarBot`/`removerBot` (só o anfitrião, só no lobby) e eventos `adicionar_bot`/`remover_bot`. `rede.ts` tem o laço `jogarBots` (a cada 400 ms, uma jogada por sala), com pausa de 1,4 s mais o tempo das animações (dados, pulos, carta, roleta). Bots não contam como "conectados": sem nenhuma pessoa a partida pausa. Cliente: botão "Jogar sozinho" com 1 a 5 bots na tela inicial (cria, põe os bots e começa) e "Adicionar bot" e "Tirar" no lobby. Testes: `bot.test.ts` (shared) e 3 de rede em `integracao.test.ts`. Verificado no Chrome com o servidor real: o bot Uberaba rolou, comprou e devolveu a vez. **Não verificado:** o ritmo no celular de verdade (a pausa de 1,4 s é um palpite) e partidas longas com 5 bots na tela.
- **Teste da arte 2D (só Tapuirama, casa 3):** `assets/ferramentas/converter-casa.py` recorta na proporção da casa e gera WebP 384 px (90 kB) em `packages/client/public/arte/casas/03.webp`; `texturaDaCasaComArte` (em `mesa/texturas.ts`) põe a faixa da cor do grupo, a ilustração e uma placa de papel com nome e preço (a arte sozinha não se lê em tamanho de celular); `Tabuleiro3D` carrega por `CASAS_COM_ARTE` e, se a imagem falhar, a casa provisória fica. Resultado em `docs/screenshots/arte-casa-teste-mesa.png` e `arte-casa-teste-recorte.png`: a igreja, as árvores e o céu leem bem no tamanho do celular. Conta aproximada para as 37 casas: ~3,3 MB de WebP (dá para baixar a qualidade se pesar).

**Ajustes depois do teste do dono no celular (02/10):**
- **Botão voltar:** `lib/guarda.ts` (testado) mantém uma entrada extra no histórico durante lobby, partida e tela principal. Voltar fecha primeiro painéis, carta ampliada, menu e zoom (cada um registra uma "camada"); sem nada aberto, abre a confirmação "Sair da partida? Você pode voltar depois pelo mesmo aparelho". `beforeunload` também avisa ao recarregar ou fechar. A reconexão por `resume` não é afetada. Não verificado no Android/iPhone reais (testado com `page.go_back()` no Chrome).
- **Menu ☰** (`MenuPartida.svelte`, botão no topo da partida e no canto da `/tela`): código da sala grande, QR, endereço, copiar código/link, "Usar este aparelho como tela principal" (explicado), link "jogar como eu" para continuar em outro aparelho (leva o token na URL, é tirado do endereço ao abrir; aviso de que quem tem o link joga como você), opções juntas (som, efeitos, giro, animações rápidas, câmera automática; `lib/opcoes.svelte.ts`), "Sair da partida" e "Encerrar a partida". A tela inicial mostra "Retomar partida" com o código guardado e, ao digitar um código, oferece abrir como tela principal. Sair de propósito guarda `bi.suspenso` para a partida não ser retomada sozinha ao recarregar. Não há lista pública de salas.
- **Encerrar a partida (regra nova, também no CLAUDE.md):** ações `encerrar_partida` e `cancelar_encerrar` no motor, a qualquer momento (mesmo fora da vez). Com 2 jogadores ativos, um só encerra na hora; com 3 ou mais, só quando todos os ativos concordarem (o menu mostra "n de m"). Vence o maior patrimônio, igual ao fim por tempo. Testes no motor (`encerrar.test.ts`) e pela rede (`integracao.test.ts`). `EstadoJogo.encerrarPedidos` pode faltar em saves antigos (tratado).
- **Dados na mesa:** a causa mais provável era o tamanho: o tabuleiro inteiro cabe em ~390 px no celular e o dado tinha 0,62 de lado (uns 20 px), saindo de um ponto alto sobre o tabuleiro e com a câmera já indo atrás do peão. Agora o dado tem 1,05, entra de fora da mesa pela borda de perto, quica e rola ~1,2 s, a câmera enquadra os dados e eles ficam visíveis até a próxima jogada (`docs/screenshots/dados-sequencia-*.png`). Não confirmei com o dono se ele estava na grade 2D.
- **Câmera dirigida pelo momento** (`mesa/diretor.ts`, puro e testado, opção "Câmera automática" no menu, ligada por padrão): mapeia cada passo da fila num enquadramento com prioridade e tempo de "segurar" (dados, peão andando, compra/construção/hipoteca na casa, roleta, carta, Cadeia, falência), vale para todos os jogadores e também para a `/tela` (zoom moderado, tabuleiro ainda à vista). Quem arrasta ou dá zoom manda: o diretor só retoma após 3,5 s parado. Com efeitos reduzidos o movimento é menor; animações rápidas aceleram a câmera; "Pular animação" solta a câmera. Sem enquadramento para o fim da partida (a tela de resultado cobre a mesa) e para moedas.

**Arrastar na vertical "dando zoom" (bug do dono, 02/10):** no emulador de toque o arrasto vertical não rolava a página nem mudava o canvas, então a causa mais provável é o enquadramento: ele dependia do aspecto da tela e do giro. Qualquer mudança de altura (barra do navegador do celular aparecendo e sumindo) e o giro da mesa (o dedo nunca anda reto: o `dx` girava a mesa e o ajuste por giro aproximava e afastava) faziam o tabuleiro "respirar". Correção: o POV fixa a largura visível (o campo de visão vertical se ajusta à altura), o ajuste não depende mais do giro, a altura da partida usa `100svh`, `overscroll-behavior` e `touch-action: none` sobre a mesa, e o arrasto vertical agora inclina a câmera de forma linear e limitada (`mesa/gesto.ts`, testado), com o eixo menor ignorado para o tremor do dedo não girar a mesa. **Não verificado em aparelho real:** a barra retrátil do Chrome Android e o Safari; a causa é inferida do código e do emulador.

**Etapa 7, o que entrou (02/10):**
- Cena dividida: `Cena.ts` ficou com ~560 linhas e delega para `controle.ts` (toque, câmera, tremor), `tabuleiro3d.ts` (casas, donos, construções, selos), `clima/ambiente.ts` (céu, luz, chão), `clima/clima.ts` (efeitos da estação), `roleta3d.ts` e `clima/onda.ts`.
- Roleta 3D: o evento `roleta` do servidor vira um passo da fila; a roda deitada no centro da mesa sobe, gira (3 voltas, desacelera, tique a cada divisa) e para no setor do resultado; funciona no POV e na tela principal. Se cai na estação atual, o aviso diz que ela continua. No modo controle continua só o resumo curto. A roleta 2D (`Avisos.svelte`) só aparece sem a mesa 3D (grade).
- Troca de estação: onda colorida atravessa a mesa, céu, luz e cor da mesa mudam suavemente, e um aviso com `ESTACOES.efeito` mais um alerta da estação (`estacoes.ts`) fica 7 s na tela. Se a animação for pulada, o aviso ainda aparece.
- Clima por estação (arte provisória): tempo seco (terra rachada, poeira, matinhos murchos), chuvas (gotas, água subindo, Rondon Pacheco mais funda, CEMIG no escuro, relâmpago com flash e tremor), Camaru (bandeirinhas, palco com dupla sertaneja, boi de rodeio pulando em volta da mesa, fogos), aulas (estudantes de mochila perto do grupo amarelo, ônibus do SIT dando a volta). Sem Congado e sem Carnaval. Selos aparecem e flutuam nas quatro.
- Desempenho: `clima/orcamento.ts` limita partículas (menos em celular e em tela com muitos pixels); os efeitos são criados ao entrar na estação e liberados ao sair e no `dispose`; nada é alocado por quadro nos efeitos. Botão ✨ reduz os efeitos (lembrado em `bi.efeitosReduzidos`, padrão reduzido com `prefers-reduced-motion`, sem flash nem tremor).
- Som por código (Web Audio): tique e fim da roleta, troca de estação, trovão, chuva leve e fogos; botão de mudo 🔊 (lembrado em `bi.mudo`) vale para todos os sons; segue o destrave do primeiro toque (iPhone).
- Testes novos (Vitest, 80 no cliente): sequência da roleta, interpolação do ambiente, parâmetros por estação, orçamento de partículas, percurso, planejamento da roleta na fila.
- Verificado no Chrome com WebGL por software (SwiftShader): as 4 estações em retrato 390x844 e paisagem 1280x720 (`docs/screenshots/estacao-*.png`), roleta girando e aviso de efeito (`estacao-roleta-aviso.png`), console limpo. Para forçar a estação usei partidas salvas de teste num diretório temporário.
- **Não verificado:** desempenho e bateria no iPhone e no S26 (a contagem de partículas é uma estimativa), o som (sem alto-falante no teste automatizado), fogos e relâmpago em movimento (o headless roda a poucos quadros por segundo; os screenshots são estáticos), o tremor de tela e `prefers-reduced-motion` na prática.
- **Pendências:** música em loop por estação (precisa de arquivos livres de direitos); modelos 3D finais do boi, palco, ônibus e estudantes (etapa 8); em tela principal pequena os objetos fora do tabuleiro ficam na borda do enquadramento.

**Etapa 6, o que entrou (02/10):**
- Cena em `packages/client/src/mesa/`. `Cena.ts` é o único arquivo com renderizador, câmera e animações; o Svelte (`Mesa3D.svelte`) só cria o canvas, assina os lotes de estado com eventos (`jogo.assinarLotes`) e mostra os botões. Carregada por import dinâmico (chunk `Cena-*.js`, uns 145 kB gzip), então início e lobby continuam leves.
- Módulos puros, sem WebGL e com testes Vitest (47 no cliente): `geometria` (casa para coordenada 3D, peões na mesma casa, toque para casa), `trajetoria` (caminho do pulo, arco, squash and stretch, elástico), `dados` (rotação que deixa a face sorteada para cima), `animador` (tweens), `fila` (eventos viram passos; fila com pular/acelerar; o estado final do lote é sempre aplicado), `camera` (poses POV e tela), `lib/mao` (mão de cartas).
- Animações: pulo do peão casa a casa (arco, achata ao pousar, poeirinha, som), pulo longo para a Cadeia, dados 3D ~1 s que param na face do servidor, casinha/condomínio brotando com elástico, marcador de dono, hipoteca, moedas voando entre peões, troca suave de céu, luz e cor da mesa por estação, selos de efeito nas casas.
- Fila: o servidor manda o estado final junto com os eventos; a mesa anima os eventos e depois mostra o estado verdadeiro. "Pular animação" aplica tudo na hora; fila atrasada acelera sozinha; 4 lotes atrasados ou aba oculta pulam direto; reconexão (sem eventos) mostra o estado direto.
- POV (retrato): arrastar gira; toque aproxima na casa tocada e outro toque volta à visão da mesa (como na especificação); com a mesa aproximada aparecem os botões "Voltar à mesa" e "Detalhes da casa"; pinça aproxima; a câmera acompanha o peão que pula e depois volta; giro lento ocioso (desligável, lembrado em `bi.giroAutomatico`, desligado com `prefers-reduced-motion`).
- Mão de cartas em leque (`MaoCartas.svelte`): escrituras e Habeas Corpus; tocar amplia com a tabela de aluguéis e leva ao detalhe da casa. A carteira (`PainelPrivado`) abre pelo botão de dinheiro.
- Fallback: "Ver em grade" / "Ver em 3D" na partida; sem WebGL ou se a cena falhar, a grade 2D aparece sozinha (aviso). Ao sair da partida a cena libera tudo (`dispose`), sem listeners nem RAF soltos. Aba oculta pausa o desenho; ao voltar (`visibilitychange`, `pageshow`) reajusta o canvas e retoma.
- Correções da revisão (02/10, checklist): kit compartilhado de geometrias e materiais para casinhas, condomínio e moedas (sem vazamento); a fila relata erros também ao mostrar o estado final e continua; `sincronizar` ignora cena descartada; toque aproxima e outro volta; giro automático segue `prefers-reduced-motion` quando não há preferência salva (e o jogador pode ligar); moedas do jogador local voam até o chip de dinheiro (no POV; na tela principal vão até o peão); modo controle mostra a mão de cartas (`MaoCartas`) no lugar do `PainelPrivado`; pular e acelerar também na tela principal; peão pulado é reposicionado pelo estado verdadeiro e o achatar antigo não mexe mais nele (geração); poeira acompanha a velocidade, pool de 32; construtor com rollback (`criar` descarta o que foi alocado); cores do ambiente pré-alocadas e `matchMedia` lido uma vez; `tomSeloEstacao` no shared (teste) e o cliente só mapeia tom para cor; polimento: handler de contexto perdido removido (o Three já trata), velocidade em uma única fonte, `passou_inicio` e `recebeu` unificados, `foco` renomeado, `NIVEIS_CONSTRUCAO` único, `Animador.ocupado` removido, materiais de selo em cache.
- Decisão: **Three.js direto, sem Threlte** (menos atrito com Svelte 5 e a cena precisa de controle fino do laço de animação). O `CLAUDE.md` foi ajustado.
- Verificado no Chrome com WebGL por software (SwiftShader): retrato 390x844 e paisagem 1280x720, pulo, dados, casinha, pular animação, zoom, grade, tela principal ligando e desligando, fallback sem WebGL, `testes/e2e.py`. Screenshots `docs/screenshots/mesa3d-*.png`. **Não verificado:** iPhone/Safari e S26 reais (desempenho, DPR 3, tela bloqueada), `prefers-reduced-motion` e o giro ocioso na prática, pinça em toque real.

**Mudanças de 01/10 à tarde (pedidas pelo dono):**
- **Leilão removido do jogo.** Quem cai numa casa sem dono e não quer comprar toca em "Não comprar": a casa continua sem dono e a vez segue. Saíram a fase `leilao`, as ações `lance`/`desistir_leilao`, os eventos de leilão, as regras "Leilão obrigatório" e "Lance-fantasma do banco" e o painel de leilão.
- **Peões removidos:** Urias, Concha acústica e Bola de vôlei. Ficaram 7: Periquito, Alexandre Pires, Grande Otelo, Pabllo Vittar, Victor & Léo, Viola caipira e Sabiá.
- As partidas salvas em `saves/` foram ajustadas para o formato novo. A sala `YJXT` (João e Fer) estava parada num leilão da casa 11 (Presidente Roosevelt): o leilão foi cancelado, a casa ficou sem dono e a partida segue de onde parou. Cópia dos saves antigos em `%TEMP%\saves-backup-antes-leilao`.
- `CLAUDE.md`, `assets/PROMPTS.md`, `README.md` e testes atualizados. Testes: shared 102, server 42, ponta a ponta ok, simulador sem travamentos.

**Como jogar:** `README.md` (firewall uma vez, depois `iniciar.bat`).

## Status por etapa

| Etapa | Status |
| --- | --- |
| 1. Preparação | Feita. Falta abrir nos celulares reais e liberar o firewall (precisa de você). |
| 2. Motor de regras | Feita. 102 testes, simulador com bots. |
| 3. Multiplayer | Feita. 42 testes, incluindo integração pela rede. |
| 4. Protótipo jogável | Feito. O casal já jogou nele. |
| 5. Direção de arte | Iniciada: `assets/PROMPTS.md` com um prompt por item de arte. Visão POV com mão de cartas entregue (arte provisória). |
| 6. Mesa 3D e animações | Feita com arte provisória (ver checkpoint). Falta testar nos aparelhos reais. |
| 7. Estações e clima | Feita com arte provisória, sem música (ver checkpoint). Falta testar nos aparelhos reais. |
| 8 a 11 | Não iniciadas. |

## O que foi feito

### Etapa 1: preparação
- Monorepo pnpm com `packages/shared`, `packages/server`, `packages/client`.
- `board.json` (40 casas) e `cards.json` (30 cartas) gerados por `packages/shared/scripts/gerar-dados.mjs`, conferidos contra as tabelas do `CLAUDE.md`.
- Contrato de tipos (`tipos.ts`) e protocolo Socket.IO (`protocolo.ts`).
- `iniciar.bat`, `liberar-firewall.ps1` e `docs/FIREWALL.md`.

### Etapa 2: motor de regras (`packages/shared`)
- Função pura `aplicarAcao(estado, acao, ctx)`: sorteio e relógio entram por `ctx`, nada é mutado.
- Tudo da especificação: compra (recusar deixa a casa sem dono; o leilão saiu em 01/10), aluguel com estações (multiplicadores se multiplicam), Cadeia, cartas, roleta, construção por igual, condomínio com 3 casas, hipoteca, Incorporadora, dívida e falência, negociação, cronômetro (ação automática), fim por tempo ou primeira falência.
- `acoesDisponiveis` e `acoesNaCasa`: o cliente pergunta ao motor o que pode fazer, sem repetir regra.
- **Decisões tomadas onde a especificação era ambígua** (confira se concorda):
  1. 3 duplas seguidas mandam para a Cadeia; dupla dá outra jogada (como no clássico).
  2. Tirar a hipoteca custa a hipoteca + 10%. Vender casa devolve metade do custo.
  3. Incorporadora: uma vez por partida **por jogador** (a especificação diz "uma vez por partida").
  4. Votação do desafio: quem não votar até o tempo acabar conta como "aprovo".
  5. Falência com o banco: as propriedades voltam sem dono. Com um jogador: ele recebe tudo, com construções.
  6. Habeas Corpus usado volta para o fundo do baralho.
  7. No máximo 10 propostas de troca abertas por jogador.

### Etapa 3: servidor (`packages/server`)
- Salas com código de 4 letras e QR code, lobby com escolha de peão e as 8 regras configuráveis.
- Identidade por token (não `socket.id`), `resume` na reconexão, salvamento atômico em `saves/` a cada ação, retomada após reinício.
- Tela principal (`/tela`) com `telaPrincipalAtiva`, várias telas ao mesmo tempo.
- Cronômetro de turno com tolerância para o Safari: se o jogador da vez caiu há menos de 60 s, o cronômetro espera.
- **O relógio da partida pausa** quando todos desconectam ou o servidor desliga: retomar no dia seguinte não encerra a partida por tempo.
- Abrir o mesmo jogador em outro aparelho derruba o anterior (com botão "Jogar neste aparelho").

### Etapa 4: protótipo (`packages/client`, Svelte 5)
- Telas: início, sala de espera (QR, regras), partida, fim.
- Tabuleiro em grade 11x11 (o mesmo componente no celular e na tela principal) com cores dos grupos, donos, construções, hipotecas, selos das estações e peões.
- Painéis: detalhe da casa (construir, hipotecar, Incorporadora), votação do desafio, dívida, negociar, jogadores, histórico, estações.
- "Sua vez!": borda piscando, faixa grande, som (destrava no primeiro toque no iPhone) e vibração no Android.
- Modo controle automático quando há tela principal (sem tabuleiro, roleta e dados só como resumo).
- Fontes empacotadas localmente: funciona sem internet (útil no hotspot do S26).
- Modo demonstração sem servidor: `?demo=1` (e `compra`, `divida`, `votacao`, `fim`, `controle`).
- Screenshots em `docs/screenshots/`.

### Qualidade
- `docs/PADROES.md`: padrões de código (arquitetura, segurança, estilo, testes).
- Skills de qualidade instaladas: `code-review`, `codebase-design`, `improve-codebase-architecture` (de `mattpocock/skills`).
- Cada etapa passou por revisão em dois eixos (padrões e especificação), e os achados foram corrigidos. Os mais importantes:
  - o conteúdo das propostas de troca vazava para todos os celulares (agora só os dois envolvidos recebem);
  - retomar uma partida salva depois de horas a encerrava na hora por tempo;
  - o cliente repetia regras do motor (agora pergunta ao motor);
  - a roleta tocava inteira nos celulares mesmo com tela principal;
  - uma falha passageira de reconexão apagava a identidade salva.
- Teste ponta a ponta em `testes/e2e.py` (servidor real, dois celulares e tela principal simulados).

## Resultados do simulador (`pnpm sim 1000`)

| Cenário | Rodadas (mediana) | Fim por falência / tempo |
| --- | --- | --- |
| 2 jogadores, regras padrão | 55 (cerca de 37 min) | 93% / 7% |
| 4 jogadores, regras padrão | 21 | 94% / 6% |
| 2 jogadores, regras clássicas, sem tempo | 74 | 100% / 0% |

Os bots são simples; servem para comparar regras, não para prever a duração real.

## Decisões que dependem de você

1. **Fim na primeira falência com 3 ou mais jogadores:** com 4 jogadores a partida acaba cedo (21 rodadas). Sugestão: ligar essa regra só com 2 jogadores.
2. **Grupos baratos rendem demais:** Azul-claro e Distritos são as melhores compras (condomínio com 3 casas + aluguel em dobro; Distritos ainda dobram no Camaru). Opções: condomínio com 3 casas só do Rosa em diante, ou construção mais cara nos grupos baratos. Melhor decidir depois de jogar.
3. **Tempo da partida:** com 60 minutos quase nenhuma partida a dois termina por tempo. Se quiser partidas mais curtas, 45 minutos.
4. **Carta de Sorte ou Revés no modo controle:** a sua carta ainda abre grande no seu celular (as dos outros aparecem só como resumo). Parece certo para a "mão de cartas" da visão POV, mas a especificação fala em resumo curto.
5. As 7 decisões de regra da etapa 2 (lista acima).

## Pendências que precisam de você

- Liberar o firewall e testar nos celulares reais (S26 com Chrome, iPhone com Safari), inclusive bloquear a tela do iPhone no meio da partida.
- Jogar partidas de verdade e anotar o que incomodou.
- Gerar a arte com `assets/PROMPTS.md` e salvar em `assets/raw/` (Tripo: 8 modelos por mês no plano grátis; há um cronograma sugerido no arquivo).

## Próximos passos

- Testar a mesa 3D no S26 e no iPhone; ajustar desempenho (sombras, DPR) se precisar.
- Etapa 7 (música por estação): arquivos livres de direitos.
- Etapa 9: PWA com `vite-plugin-pwa`, sons.
