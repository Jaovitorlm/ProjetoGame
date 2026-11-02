# Banco Imobiliário Uberlândia

Jogo de tabuleiro estilo Banco Imobiliário, ambientado em Uberlândia (MG), para jogar no celular. Projeto pessoal, feito por diversão, para o João e a esposa (e, mais pra frente, amigos e família).

Este arquivo é a especificação do jogo: tudo que já foi decidido está aqui. Leia inteiro antes de começar qualquer etapa e mantenha ele atualizado quando uma decisão mudar.

## Preferências do dono do projeto

- Toda a interface e os textos do jogo em português do Brasil.
- Nunca usar o travessão (o traço longo, caractere Unicode U+2014) em textos do jogo, documentação ou respostas. Use vírgula, dois-pontos, parênteses ou ponto.
- Nomes e marcas reais da cidade (CEMIG, DMAE, Algar, UFU, Praia Clube) e caricaturas de pessoas reais são aceitos porque o jogo é privado. Se um dia for publicado, tudo isso precisa ser trocado (ver "Se o jogo virar público").
- Ele prefere receber o jogo funcionando e ir dando ideias. Mostre o resultado rodando no celular sempre que possível.

## Como o jogo funciona

- **A tela principal é opcional** (e está escondida desde 25/10/2026: cada um joga na própria tela; os botões saíram da tela inicial e do menu, mas o endereço `/tela` continua funcionando). O jogo funciona de dois jeitos, e a mesma partida passa de um para o outro sozinha:
  - **Sem tela principal:** cada celular mostra ao mesmo tempo o tabuleiro (igual para todos) e o painel privado do jogador (dinheiro, propriedades, cartas guardadas, missões).
  - **Com tela principal:** um PC, notebook, TV com navegador ou tablet entra na sala como "Tela principal" e mostra o tabuleiro grande, com todas as animações. Aí os celulares viram só controle: mostram o painel privado e os botões de ação, sem o tabuleiro.
  - Se a tela principal desconectar ou for fechada no meio da partida, os celulares voltam a mostrar o tabuleiro automaticamente. Se ela voltar, os celulares voltam para o modo controle.
- **Um servidor Node.js** roda no PC (Windows) da casa, ou no celular Android, ou na internet. Em casa, os celulares entram pelo navegador, no mesmo Wi-Fi, por um endereço tipo `http://192.168.x.x:3000` ou por QR code.
- **Online, sem o PC (decidido em 25/10/2026):** o jogo também fica no ar em `https://uaipoly.onrender.com` (Render grátis, dorme depois de 15 min sem uso e leva ~1 min para acordar), com as partidas salvas no Upstash Redis grátis e entrada protegida por senha (`SENHA_DO_JOGO`). Tudo grátis por enquanto; se virar produto, dá para pagar o Render (sem espera) ou migrar para a Cloudflare (Durable Objects). Domínio próprio fica para depois (`uaipoly.com.br`, R$ 40 por ano). Passo a passo em `docs/ONLINE.md`.
- **Aparelhos reais dos jogadores:**
  - Samsung Galaxy S26 Ultra (Android, Chrome). Também pode ser o servidor, via Termux, usando o roteador do próprio celular quando não houver Wi-Fi.
  - iPhone (Safari). Só joga, não é servidor.
- **Partidas abertas (02/10/2026):** a tela inicial tem "Partidas abertas": lista todas as salas do servidor (código, estado, quem está nela, se tem gente conectada, há quanto tempo parou) com o botão "Fechar esta partida" (com confirmação) e "Fechar as N partidas sem ninguém conectado". Só fecha quem criou a partida (o anfitrião, pelo token do aparelho) ou o admin, no aparelho que já entrou em `/admin` com a senha (decidido em 31/10/2026); para os outros aparece "Só Fulano pode fechar". No aparelho do admin cada partida também tem "Assistir" (decidido em 31/10/2026): abre `/tela?sala=ABCD&assistir=1`, a mesma visão da tela principal (só o estado público), mas sem contar como tela principal, então os celulares continuam com a mesa; o servidor confere a senha do admin. Fechar apaga a partida salva e leva quem estava nela de volta à tela inicial.
- **Métricas de uso (decidido em 01/11/2026):** o servidor guarda uma ficha de cada partida (quem jogou, bots, tempo jogado sem as pausas, ações, vencedor, como acabou) e os aparelhos que digitam a senha, separado das partidas salvas, para não sumir quando a partida é fechada. Só o admin vê, em `/admin`, aba "Uso do jogo".
- **Tutorial "Como jogar" (decidido em 01/11/2026):** 6 passos com as regras principais (montar a sala com gente ou bots, regras que o anfitrião muda, sua vez, comprar, construir, estações), cada um com um print do jogo e marcações numeradas: a marcação ativa acende como um holofote (o resto do print escurece) e passa sozinha para a próxima. O dono rejeitou a versão só de texto ("paia") e pediu as marcações certinhas. Abre sozinho na primeira visita do aparelho (quem já jogou nele não vê) e fica em "Como jogar" na tela inicial e no menu da partida.
- **Turnos**, de 2 a 6 jogadores. O foco inicial é 2 jogadores (o casal).
- **Modo solo, com bots (decidido em 02/10/2026):** o anfitrião põe bots no lobby ("Adicionar bot"). O botão "Jogar sozinho" da tela inicial saiu em 07/10/2026. Os bots rodam no servidor, com as mesmas decisões do simulador (`packages/shared/src/sim/bot.ts`), e jogam com uma pausa para dar tempo de ver a jogada. Têm nomes que deixam claro que são bots (Bot Rick, Bot Jack, Bot Mike... no estilo dos bots do Counter-Strike, sorteados), nunca ficam desconectados e não seguram o relógio: com nenhuma pessoa conectada a partida pausa e os bots esperam. Bot responde a propostas de troca e concorda em encerrar a partida. Serve para testar sem um segundo aparelho.

## Arquitetura

- **O servidor decide tudo.** O celular só envia intenções ("rolar", "comprar", "construir") e mostra o estado. O servidor valida de quem é a vez e a fase, aplica a regra e manda o novo estado.
- **Informação privada:** cada celular recebe o estado público (posições, donos, construções, dinheiro de todos, estação atual) e só o seu estado privado (cartas guardadas, missões secretas, rascunhos de troca). A ordem dos baralhos nunca sai do servidor.
- **Sorteios no servidor:** dados, cartas e roleta das estações são sorteados no servidor com `crypto.randomInt`. As animações nos celulares só mostram o resultado já decidido, todas sincronizadas.
- **Reconexão:** a identidade do jogador é um token próprio salvo no `localStorage`, não o `socket.id`. Ao voltar, o celular envia `resume { gameId, token }` e recebe o estado completo. Isso é obrigatório por causa do Safari, que derruba a conexão quando a tela bloqueia ou quando o app troca. A recuperação nativa do Socket.IO não basta (falha às vezes e não sobrevive a reinício do servidor).
- **Tela principal (opcional):** é um terceiro tipo de cliente, além de jogador. Entra pelo endereço `/tela` (o botão "Usar como tela principal" saiu da página inicial em 25/10/2026), escolhe a sala e recebe só o estado público, nunca o privado de ninguém. O servidor mantém na sala um indicador `telaPrincipalAtiva` e avisa os celulares quando ele muda, para trocarem entre modo completo e modo controle. A tela principal não joga, não tem token de jogador e pode ser aberta ou fechada a qualquer momento sem afetar a partida. Pode haver mais de uma (por exemplo, TV da sala e notebook).
- **Salvamento:** o estado da partida é salvo em JSON a cada ação (no disco em casa; no Upstash quando online, porque o disco do Render grátis é apagado), e a partida pode ser retomada depois de um reinício.
- **Salas:** código de 4 letras e QR code com `http://<IP-da-rede>:3000/?sala=ABCD`. O servidor escuta em `0.0.0.0`.
- **Lógica separada da comunicação:** o motor de regras é uma função pura `aplicarAcao(estado, acao, ctx) -> { estado, eventos }` em TypeScript, sem rede e sem tela, testada isoladamente. Assim o mesmo jogo roda no PC, no Termux, na nuvem ou até num modo P2P futuro sem reescrever as regras.

## Ferramentas (tudo gratuito)

| Parte | Ferramenta |
| --- | --- |
| Linguagem | TypeScript em tudo |
| Organização | monorepo com pnpm workspaces: `packages/shared` (regras e dados), `packages/server`, `packages/client` |
| Servidor | Node.js LTS + Socket.IO (Express se precisar) |
| Regras e testes | TypeScript puro + Vitest |
| Build do cliente | Vite (`--host` para abrir no celular) |
| Mesa 3D | Three.js (licença MIT) direto, numa classe de cena isolada que o Svelte só monta (decidido em 02/10/2026: Threlte dispensado) |
| Painéis, cartas, menus | HTML/CSS com Svelte 5, por cima do canvas 3D |
| QR code | pacote `qrcode` |
| Tela cheia | PWA (`vite-plugin-pwa`), para "Adicionar à Tela de Início" no iPhone e no Android |
| Modelos 3D | GLB (peões, casinhas, condomínios, objetos das estações), comprimidos com `gltf-transform` (meshopt ou Draco) |
| Imagens | texturas WebP (ilustrações das casas, cartas, logo) |

Skills do Claude Code instaladas neste projeto (`.claude/skills`): Three.js (`cloudai-x/threejs-skills`), `svelte-code-writer`, `pnpm`, `vite`, `vitest`, `tdd`, `webapp-testing` (Playwright) e, para qualidade, `code-review`, `codebase-design` e `improve-codebase-architecture` (de `mattpocock/skills`).

**Padrões de código:** `docs/PADROES.md`. Todo código segue esse arquivo, e cada etapa termina com uma revisão em dois eixos (skill `code-review`): padrões (`docs/PADROES.md`) e especificação (este arquivo). O progresso das etapas fica em `docs/PROGRESSO.md`.

## Cuidados com os celulares

- **iPhone/Safari:** não vibra pelo navegador. O aviso de "Sua vez!" precisa ser visual (tela piscando, destaque grande) e sonoro. Testar sempre bloqueando a tela no meio da partida.
- **Android:** pode vibrar (`navigator.vibrate`).
- **Notificação push:** exige HTTPS, então não funciona num servidor HTTP na rede local. Não depender disso.
- **Tela principal em paisagem:** na tela grande o tabuleiro aparece inteiro, quadrado, com as 40 casas visíveis, os peões, a estação atual, o placar público de todos os jogadores e o QR code da sala num canto. É ali que ficam as animações mais caprichadas (pulo do peão, roleta, clima). A mesma cena 3D deve servir para os dois layouts, mudando só a câmera.
- **Celular em modo controle (quando há tela principal):** sem tabuleiro. Mostra o painel privado, os botões de ação, de quem é a vez, a casa onde o jogador está e a estação atual. Os eventos (dados, cartas, roleta) aparecem como resumo curto, porque a animação está na tela grande.
- **Layout em pé (retrato), sem tela principal: visão POV.** O jogador "está sentado à mesa": o tabuleiro 3D fica ao fundo, inclinado, e as cartas pessoais (escrituras, Habeas Corpus, missões) ficam na mão, em leque, na frente da tela. Detalhes:
  - Um toque numa casa do tabuleiro abre o detalhe dela (decidido em 02/10/2026, no lugar do zoom por toque); a pinça aproxima a câmera para ler as casas, e um toque fora das casas com a mesa aproximada volta para a visão da mesa. Arrastar gira a mesa.
  - Na vez de alguém, a câmera acompanha o peão pulando e depois volta para a visão da mesa.
  - Com a partida parada, a mesa gira bem devagar, para dar sensação de movimento. O giro para durante jogadas e com o zoom, e tem opção de desligar (e já vem desligado com `prefers-reduced-motion`).
  - A mão de cartas é HTML/CSS por cima do canvas (texto nítido e leve). Tocar numa carta amplia ela.
  - Barra de ação fixa embaixo (Rolar, Comprar, Não comprar, Encerrar a vez). Jogadores, Negociar e Histórico ficam em painéis que abrem por cima da mesa.
  - Com tela principal, o celular mostra só a mão e os botões, que é o POV mais puro.
  - Referência aprovada pelo dono: `prototipos/conceito-3d.html` (teste de conceito com formas simples; a versão final terá formas mais polidas e arte mais bonita).
- **Ordem na tela (decidido em 02/10/2026):** nada aparece antes do peão chegar. Com a mesa 3D, cada acontecimento (histórico, aviso, som, carta) entra quando a fila de animação chega nele e o estado novo (dinheiro, botões) só entra quando a animação do lote termina; os botões de jogada ficam travados até lá. No modo controle (a mesa está em outro aparelho) o celular usa uma estimativa do tempo da animação, no máximo 6 s. O fim da partida também espera o último lance.
- **Toque e zoom na mesa (decidido em 02/10/2026):** tocar numa casa aproxima a câmera dela (do lado de fora, com o texto de pé) e abre embaixo a carta da casa; tocar fora das casas ou fechar a carta devolve a visão da mesa. A pinça aproxima no ponto entre os dedos (zoom livre, até mais perto que o toque numa casa) e dois dedos arrastam a mesa; com zoom, um dedo também arrasta, e sem zoom gira a mesa.
- **Cartas das casas (decidido em 02/10/2026):** a escritura é uma carta com a foto (ilustração) da casa na frente e o detalhamento (aluguéis, hipoteca, dono, regras) no verso; arrastar para o lado vira a carta acompanhando o dedo. A mesma carta serve para a mão (com minifoto), para o toque no tabuleiro e tem botões de ação embaixo.
- **Mão de cartas como roda (decidido em 02/10/2026):** a mão é uma roda tipo coverflow: arrastar para o lado gira com inércia e elástico nas pontas; a carta do centro sobe, cresce e ganha espaço, e as das pontas encolhem e se juntam, com o foco mudando continuamente. Tocar numa carta de fora a traz para o centro; tocar na do centro abre a carta da casa.
- **Roleta em cartaz (decidido em 02/10/2026):** a roleta das estações sobe como um cartaz animado na tela (a arte gira, desacelera, o ponteiro balança a cada divisa e o resultado aparece com o efeito da estação), no lugar da roda 3D na mesa. Tocar no cartaz dispensa.
- **Carta de compra (decidido em 02/10/2026):** ao cair numa casa sem dono, depois que o peão chega, a câmera aproxima da casa e a carta dela abre sozinha com "Comprar por R$ X" (e o saldo antes e depois) e "Não comprar".
- **Montes de cartas (decidido em 02/10/2026):** no centro do tabuleiro há um monte de cartas de Sorte ou Revés e outro da Previsão do Tempo. Ao cair numa dessas casas, a carta sai do monte de costas (o verso é igual para todas, não entrega se é sorte ou revés), voa até a frente da tela, vira para mostrar o que é e só então a carta grande abre (na Previsão do Tempo, antes de a roleta subir).
- **Chuva com casas afetadas (decidido em 02/10/2026):** na estação de chuvas, a Av. Rondon Pacheco fica alagada (água viva com ondas, objetos boiando, placa "ALAGOU!") e a CEMIG fica sem energia (escura, falhando, faíscas e luz de emergência; o relâmpago a acende por um instante). O selo de efeito ("R$ 0") fica livre sobre a casa, sem outro aviso na frente.
- **Interface nativamente escura (aprendido em 02/10/2026):** o Chrome do Android do dono tem o "escurecer sites" ligado e ele inverte texto escuro sobre fundo claro e escurece fundos claros (pontinhos claros viram escuros). `color-scheme` não impede. Por isso nenhum texto de HTML pode ser escuro sobre fundo claro: use painéis escuros com texto claro e desenhe pontos como texto claro, não como fundo. Teste no PC com o Chrome aberto com `--enable-features=WebContentsForceDark`. Medido nesse teste: cor de fundo, de borda, gradiente, sombra e `outline` claros são escurecidos; texto claro, canvas e SVG de fundo claro ficam; SVG de fundo escuro é CLAREADO. Então cores claras do grupo vão como SVG de fundo e as escuras como `background-color` (`lib/moldura.ts`), e botões de destaque são laranja ou verde fundos com texto branco.
- **Avisos de acontecimentos (decidido em 02/10/2026):** o que importa ganha um cartão grande no meio da tela, um de cada vez, com ícone, título, texto e a cor do impacto (verde bom, vermelho ruim, amarelo neutro), e some sozinho ou ao toque: aluguel e impostos que eu pago ou recebo, Incorporadora (com a regra explicada), Cadeia, falência, condomínio, recebimentos de R$ 200 ou mais e proposta de troca para mim (tocar abre a negociação). Compras e saídas da Cadeia são avisos pequenos. O que é ruim para mim também faz a tela piscar em vermelho, treme e vibra no Android. Com a mesa 3D, o aviso espera a animação chegar ao acontecimento. Na tela principal os textos ficam na terceira pessoa. O texto de resumo no topo da mesa abre o histórico ao toque.
- **Turno travado:** cronômetro de turno com ação automática (por exemplo, encerrar a vez) se alguém sumir.
- **Windows:** a porta do servidor precisa ser liberada no firewall na primeira vez.
- **Termux no S26:** usar `termux-wake-lock` e deixar a bateria do Termux como "Sem restrições" nas configurações da One UI.

## O tabuleiro: 40 casas

Segue o formato do Banco Imobiliário brasileiro: 22 propriedades em 8 grupos de cor, 7 companhias (3 de transporte e 4 de serviço), 3 Sorte ou Revés, 2 Previsão do Tempo, 2 casas de dinheiro (IPTU e Camaru) e 4 cantos. A volta começa nos distritos e bairros mais baratos e termina na Zona Sul nobre. Além da escada de preços, a volta é um passeio pela cidade no sentido horário: distritos, Oeste, Norte, Leste popular, Parque do Sabiá, Centro, Leste universitário, Históricos e Sul nobre (conferido com a lista oficial de bairros por setor da Prefeitura). A escada de preços vem de preços reais de anúncio do ZAP Imóveis (2026), com alguns preços estimados.

| Casa | Nome | Tipo ou grupo | Preço (R$) | Observação |
| --- | --- | --- | --- | --- |
| 0 | Marco Zero (Praça Cícero Macedo, Fundinho) | Ponto de Partida | receba 200 | ponto zero da cidade |
| 1 | Cruzeiro dos Peixotos | Marrom: Distritos | 60 | distrito rural |
| 2 | Sorte ou Revés | carta | | |
| 3 | Tapuirama | Marrom: Distritos | 60 | maior distrito, perto da Represa de Miranda |
| 4 | IPTU | imposto | pague 200 | substitui o Imposto de Renda |
| 5 | Transporte Coletivo (Terminal Central) | Companhia de transporte | 200 | coração do sistema de ônibus (SIT) |
| 6 | Luizote de Freitas | Azul-claro: Zona Oeste | 100 | menor preço por m² medido |
| 7 | Previsão do Tempo | roleta das estações | | gira a roleta |
| 8 | Jardim Canaã | Azul-claro: Zona Oeste | 100 | |
| 9 | Planalto | Azul-claro: Zona Oeste | 120 | tem terminal de ônibus próprio |
| 10 | Cadeia (só visitando) | canto | | |
| 11 | Presidente Roosevelt | Rosa: Zona Norte | 140 | |
| 12 | CEMIG | Companhia de serviço (energia) | 150 | |
| 13 | Pacaembu | Rosa: Zona Norte | 140 | brinca com o Pacaembu do tabuleiro clássico |
| 14 | Marta Helena | Rosa: Zona Norte | 160 | |
| 15 | Aeroporto César Bombonato | Companhia de transporte | 200 | terminal novo inaugurado em julho de 2026; fica no Jardim Ipanema (Leste) |
| 16 | Custódio Pereira | Laranja: Zona Leste popular | 180 | |
| 17 | Sorte ou Revés | carta | | |
| 18 | Segismundo Pereira | Laranja: Zona Leste popular | 180 | preço estimado |
| 19 | Tibery | Laranja: Zona Leste popular | 200 | Teatro Municipal de Niemeyer |
| 20 | Parque do Sabiá | Parada Livre | | maior parque da cidade, na Zona Leste |
| 21 | Av. João Pinheiro | Vermelho: Avenidas do Centro | 220 | |
| 22 | Previsão do Tempo | roleta das estações | | gira a roleta |
| 23 | Av. João Naves de Ávila | Vermelho: Avenidas do Centro | 220 | primeiro corredor de ônibus (2006) |
| 24 | Av. Afonso Pena | Vermelho: Avenidas do Centro | 240 | Praça Tubal Vilela |
| 25 | Algar Telecom | Companhia de serviço (telefone e internet) | 150 | antiga CTBC, empresa da cidade |
| 26 | Umuarama | Amarelo: Zona Leste universitária | 260 | Hospital de Clínicas e campus Umuarama |
| 27 | Santa Mônica | Amarelo: Zona Leste universitária | 260 | bairro universitário |
| 28 | DMAE | Companhia de serviço (água e esgoto) | 150 | água, esgoto e coleta de lixo |
| 29 | UFU (Campus Santa Mônica) | Amarelo: Zona Leste universitária | 280 | a universidade como propriedade de destaque |
| 30 | Vá para a Cadeia | canto | | |
| 31 | Patrimônio | Verde: Históricos | 300 | primeiro bairro da cidade (1883) |
| 32 | Fundinho | Verde: Históricos | 300 | centro histórico e cultural |
| 33 | Sorte ou Revés | carta | | |
| 34 | Av. Rondon Pacheco | Verde: Históricos | 320 | corredor gastronômico, alaga na chuva |
| 35 | Rodoviária Castelo Branco | Companhia de transporte | 200 | no bairro Martins |
| 36 | Praia Clube | Companhia de serviço (clube) | 150 | clube mais famoso da cidade, vôlei campeão da Superliga 2026; fica no Copacabana (Sul) |
| 37 | Jardim Karaíba | Azul-escuro: Zona Sul nobre | 350 | condomínios de alto padrão |
| 38 | Camaru: Lucros e Dividendos | receba | receba 200 | a grande feira agropecuária da cidade; Parque de Exposições no Pampulha (Sul) |
| 39 | Morada da Colina | Azul-escuro: Zona Sul nobre | 400 | a propriedade mais cara do jogo |

### Aluguéis (ponto de partida para balancear)

Os preços seguem a escala do Monopoly internacional, então os aluguéis começam pela tabela internacional. Formato: `[sem casa, 1 casa, 2, 3, 4, condomínio]`. Hipoteca = metade do preço.

| Preço | Aluguéis | Custo por casa |
| --- | --- | --- |
| 60 (casa 1) | 2, 10, 30, 90, 160, 250 | 50 |
| 60 (casa 3) | 4, 20, 60, 180, 320, 450 | 50 |
| 100 | 6, 30, 90, 270, 400, 550 | 50 |
| 120 | 8, 40, 100, 300, 450, 600 | 50 |
| 140 | 10, 50, 150, 450, 625, 750 | 100 |
| 160 | 12, 60, 180, 500, 700, 900 | 100 |
| 180 | 14, 70, 200, 550, 750, 950 | 100 |
| 200 (Tibery) | 16, 80, 220, 600, 800, 1000 | 100 |
| 220 | 18, 90, 250, 700, 875, 1050 | 150 |
| 240 | 20, 100, 300, 750, 925, 1100 | 150 |
| 260 | 22, 110, 330, 800, 975, 1150 | 150 |
| 280 | 24, 120, 360, 850, 1025, 1200 | 150 |
| 300 | 26, 130, 390, 900, 1100, 1275 | 200 |
| 320 | 28, 150, 450, 1000, 1200, 1400 | 200 |
| 350 | 35, 175, 500, 1100, 1300, 1500 | 200 |
| 400 | 50, 200, 600, 1400, 1700, 2000 | 200 |

- **Companhias de transporte** (Terminal Central, Rodoviária, Aeroporto): aluguel de R$ 50 com 1, R$ 100 com 2, R$ 200 com as 3 do mesmo dono.
- **Companhias de serviço** (CEMIG, Algar, DMAE, Praia Clube): 4 vezes a soma dos dados com 1, 10 vezes com 2, 20 vezes com 3, 40 vezes com as 4 do mesmo dono. O Praia Clube era um lote do grupo Verde e virou companhia por decisão do dono (01/10/2026): "fica melhor do que posse pra fazer casa e hotel". O Patrimônio entrou no lugar dele no Verde, e o Praia Clube ocupou uma das casas de Sorte ou Revés.
- **Dinheiro inicial:** R$ 1.500. Passar pelo Marco Zero: R$ 200 ("Honorários"); parar exatamente nele: R$ 250 (decidido em 03/10/2026, `honorariosAoParar` nas regras).
- **Cadeia:** sai tirando dupla, pagando R$ 50 ou usando a carta de Habeas Corpus; na terceira tentativa paga e sai.
- Todos esses números são ponto de partida. Use o simulador (etapa 2) para ajustar.

## Elementos do jogo

| Elemento | Nome |
| --- | --- |
| Nome do jogo | Banco Imobiliário Uberlândia |
| Moeda | Real (R$) |
| Banco | Banco do Triângulo |
| Construção | Casa (até 4) |
| Construção máxima | Condomínio (no lugar do hotel) |
| Cartas | Sorte ou Revés |
| Cadeia | Cadeia |
| Salário ao passar no início | Honorários |

### Peões

Cada jogador escolhe um no início. O jogo mostra uma ilustração ou caricatura de cada um. **Os peões são de papelão (decidido em 03/10/2026):** a ilustração recortada com contorno branco, em pé sobre a base colorida, sempre virada para a câmera. Nada de peão 3D: os testes no Tripo ficaram feios no jogo e o dono gostou do papelão. Peões personalizados (o dono, a esposa, amigos) entram só como caricaturas 2D em `assets/raw/peoes/<nome>-referencia.png`, convertidas por `assets/ferramentas/converter-figuras.py`.

| Peão | Tipo | Ligação com Uberlândia |
| --- | --- | --- |
| Periquito | mascote | mascote do Uberlândia Esporte Clube (o clube, nos textos, é sempre o "Verdão") |
| Alexandre Pires | pessoa | nasceu na cidade em 1976 |
| Viola caipira | objeto | recorde mundial de 674 violeiros juntos na Arena Sabiazinho (2017) |
| João | pessoa (turma) | caricatura do dono, camisa azul (adicionado em 03/10/2026) |
| Fernanda | pessoa (turma) | caricatura da esposa do dono |
| Raposão | mascote | mascote do Cruzeiro na versão brava de 2026, gerado pelo Codex (adicionado em 31/10/2026) |
| Amaday, Zé, Sandoval, Murillo, Thais | pessoas (turma) | caricaturas de amigos (ids `amiga_esquerda`, `amigo_centro`, `amigo_segundo`, `murillo`, `thais`) |

**Peão criado por foto (decidido em 31/10/2026):** qualquer jogador pode mandar uma foto pela tela inicial ("Criar meu peão com uma foto"). O pedido fica salvo no servidor (Upstash online, `saves/peoes/` no PC) e quem mandou vê o aviso de que vai passar pela avaliação do admin. No PC do dono, o `gerar-peoes.bat` (`assets/ferramentas/gerar-peoes.py`) pega os pedidos da fila, desenha a caricatura pelo Codex logado na assinatura do ChatGPT do dono (sem API paga), recorta o papelão com `converter-figuras.py` e devolve ao servidor. O dono decide em `/admin` (senha `SENHA_DO_ADMIN`): aprovar (podendo mudar nome, emoji e descrição), gerar de novo com um pedido de ajuste ou recusar; também pode tirar do jogo um peão já aprovado. Aprovado, o peão (id `extra_xxxxxxxx`) aparece para todo mundo na escolha de peão. A foto é apagada do servidor depois da decisão, e o gerador apaga do PC o desenho que o Codex guardou. Com o PC desligado, os pedidos esperam na fila. Para abrir `/admin` o aparelho precisa da senha do jogo e da senha do admin.

Bruno (de Bruno & Marrone) ficou de fora porque nasceu em Goiânia. Urias, Concha acústica e Bola de vôlei saíram por decisão do dono (01/10/2026), Grande Otelo e Victor & Léo saíram em 04/10/2026 (entraram Murillo e Thais no lugar), Pabllo Vittar saiu em 02/10/2026 e o Sabiá saiu em 03/10/2026 (os sabiás voadores que a ilustração virou no Dia normal também saíram em 03/10/2026). Também saiu a carta de desafio ("Nossa Senhora do Carmo e São Sebastião...") e, com ela, a votação entre jogadores.

## Estações do ano (mecânica principal da edição)

A cidade sempre está em uma de quatro estações, e cada uma muda regras e o visual do tabuleiro.

- A partida começa num **Dia normal** (decidido em 02/10/2026): clima neutro, sem efeito nenhum e nada acontecendo na mesa. A roleta tem 5 setores (Dia normal, Tempo seco, Muitas chuvas, Volta às aulas da UFU e Tempo do Camaru), então às vezes devolve o jogo a um "apenas um dia normal", para dar um descanso.
- A troca de estação é gradual (decidido em 02/10/2026): a onda passa, o céu, a luz e a cor da mesa mudam em uns 2 segundos e os efeitos da estação antiga vão sumindo enquanto os da nova aparecem, sem corte.
- Quem cai numa casa de Previsão do Tempo (casas 7 e 22) gira a roleta. A roleta aparece animada ao mesmo tempo em todos os celulares. Se cair na estação atual, ela continua.
- A troca de estação tem uma transição animada (cortina ou onda passando pelo tabuleiro) e um aviso claro do efeito que entrou em vigor.

| Estação | Visual na mesa 3D | Efeito no jogo |
| --- | --- | --- |
| Dia normal | céu azul claro, mesa verde, luz neutra, gramado no chão, árvores, arbustos e canteiros de flores em volta da mesa, e uma vida leve: nuvens devagar, borboletas passeando e pólen no ar | nenhum |
| Tempo seco | céu alaranjado, terra da mesa rachada, poeira voando, redemoinhos de poeira, árvores secas e tortas do cerrado, capim e arbustos secos em 3D espalhados pela mesa (nada de papelão aqui), calangos andando pela terra (param e fazem flexões), alerta de umidade baixa, som de cigarra | DMAE cobra o dobro; Distritos (marrom) cobram metade do aluguel |
| Muitas chuvas | céu escuro, chuva caindo, relâmpago com flash e tremor de tela, enchente que nasce na Rondon (água escorrendo da borda do tabuleiro) e se espalha pela mesa em uns 11 s, com ondas, gotas marolando a superfície, espuma e peixinhos em volta do tabuleiro, que fica boiando; Rondon Pacheco mais funda, CEMIG no escuro | Av. Rondon Pacheco alagada: não cobra aluguel e não aceita construção; CEMIG não cobra (falta de luz) |
| Tempo do Camaru | noite de festa azul-violeta com estrelas (nada de marrom, para não parecer a seca), varal de lâmpadas coloridas, bandeirinhas, balões, refletores e luzes coloridas que se mexem, confete, lanternas, fogos de verdade, palco com a dupla sertaneja e boi de rodeio com peão pulando pela mesa (os dois são ilustrações em papelão sempre viradas para a câmera), halos pulsando nas casas afetadas, som de viola | Camaru (casa 38) paga R$ 400; Rodoviária e Aeroporto cobram o dobro; Distritos cobram o dobro |
| Volta às aulas da UFU | campus com gramado, árvores, canteiros, postes de luz e bancos em volta da mesa, trânsito de estudantes de mochila que saem do Terminal (Transporte Coletivo) e contornam a mesa até as escolas do grupo amarelo (Umuarama, Santa Mônica, UFU), somem lá dentro por uns segundos e voltam, e o ônibus do SIT lotado fazendo a mesma viagem de ida e volta, parando nas duas pontas (ilustrações em papelão, de frente para a câmera) | grupo amarelo (Umuarama, Santa Mônica, UFU) cobra o dobro; Transporte Coletivo cobra o dobro |

Em toda estação, as casas afetadas mostram um selo flutuando com o efeito ("x2", "½", "R$ 0", "R$ 400"), para o jogador entender a regra só de olhar. Essas animações de ambiente são o que dá vida ao jogo; o dono quer elas caprichadas.

O dono NÃO quer Congado nem Carnaval como temas do jogo. Não use nenhum dos dois em estações, cartas ou eventos.

Alternativas guardadas para a quarta estação, caso a da UFU não funcione: Tempo bom (sem efeito), Natal no comércio (Avenidas do Centro cobram o dobro), Frio de junho (quem sai da Cadeia paga R$ 50 de agasalho).

## Cartas de Sorte ou Revés (rascunho)

Regras de tom: pessoas reais só aparecem em cartas positivas; nada de memes sobre crimes ou acusações; nada de Congado ou Carnaval. Só assuntos de hoje (decidido em 02/10/2026): nada de história antiga ou piada de época; o baralho tem 78 cartas (a tabela abaixo mostra as primeiras; todas estão em `packages/shared/scripts/gerar-dados.mjs`). Os temas são o dia a dia da cidade: supermercados (Super Maxi, BH), Rondon e trânsito, estacionamento no centro, Algar sem internet, quadras de areia, Esplanada do Teatro, Mercado Municipal, UFU, Verdão, Praia Clube, CEMIG, DMAE, Camaru. Sem religião, sem coisa promíscua, sem Carnaval e sem crime.

| Tipo | Texto | Efeito |
| --- | --- | --- |
| Sorte | Parabéns, Uberlândia! 31 de agosto, 138 anos. | Receba R$ 138 |
| Sorte | O Verdão é campeão da Série D com o Sabiá lotado! | Receba R$ 150 |
| Sorte | Cidade sem praia, mas com Praia: tricampeão da Superliga! | Receba R$ 100 |
| Sorte | Achou passagem barata no voo direto de Uberlândia para o Rio. | Receba R$ 90 |
| Sorte | Passou no vestibular da UFU! | Receba R$ 100 |
| Sorte | Bateu saudade da roça: passeio de domingo no distrito. | Avance até Cruzeiro dos Peixotos (receba R$ 200 se passar pelo Marco Zero) |
| Sorte | Terminal novo no aeroporto, check-in sem fila. | Avance até o Aeroporto; se estiver sem dono, compre com R$ 50 de desconto |
| Sorte | Vendeu um lote de Nelore no leilão do Camaru. | Receba R$ 150 |
| Sorte | O ônibus do SIT passou na hora certa. | Avance até o Transporte Coletivo |
| Sorte | Frente fria chegou depois de dias de calor intenso. | Economizou no ar-condicionado: receba R$ 50 |
| Sorte | Primeira chuva depois da seca: cheiro de terra molhada. | Todos os jogadores recebem R$ 20 |
| Sorte | Sua startup do polo tecnológico recebeu um aporte! | Receba R$ 200 |
| Sorte | Habeas Corpus. | Saia livre da Cadeia (guarde a carta) |
| Sorte | Los Angeles? Não: Uberlândia! | Avance até o Parque do Sabiá (Parada Livre) |
| Sorte | Achou uma nota de R$ 50 no bolso da calça do Camaru do ano passado. | Receba R$ 50 |
| Sorte | Ganhou ingresso do show sertanejo no Camaru. | Avance até o Camaru |
| Sorte | Aproveitou a promoção do atacadista e abasteceu a despensa de graça. | Receba R$ 60 |
| Sorte | Foi de bicicleta pela ciclofaixa do Parque do Sabiá. | Receba R$ 40 |
| Sorte | O projeto que você ajudou na UFU virou patente! | Receba R$ 120 |
| Revés | Choveu vinte minutos e a Rondon Pacheco virou rio. | Pague R$ 100 de guincho |
| Revés | Alerta amarelo do INMET: umidade de 20%. | Pague R$ 50 em soro fisiológico |
| Revés | Estacionou na João Naves sem ticket da Zona Azul. | Pague R$ 60 |
| Revés | Chegou o carnê do IPTU. | Pague R$ 25 por casa e R$ 100 por condomínio |
| Revés | Chegou o carnê da Taxa de Coleta de Lixo do DMAE. | Pague R$ 40 |
| Revés | Assinou o streaming para ver o vôlei do Praia Clube e esqueceu de cancelar o teste grátis. | Pague R$ 40 |
| Revés | Turista perguntou se a cidade é patrocinada pelo aplicativo de corrida. | Explique pela centésima vez e perca a próxima jogada |
| Revés | Brotou um poste no meio da sua rua. | Pague R$ 50 de funilaria |
| Revés | A obra do novo terminal do setor Sul interditou a avenida. | Volte 3 casas |
| Revés | Comprou o ingresso do Verdão pelo aplicativo e pagou a taxa de conveniência. | Pague R$ 50 |
| Revés | Topou encarar o touro mecânico da etapa de rodeio no Camaru e foi parar no HC-UFU. | Fique uma rodada sem jogar |
| Revés | Mordeu o pequi com vontade. | Pague R$ 80 de dentista |
| Revés | Rodada de chope no Mercado Municipal por sua conta. | Pague R$ 20 a cada jogador |
| Revés | Queimada no cerrado: a roupa do varal ficou cheia de fuligem. | Pague R$ 30 de lavanderia |
| Revés | Mutirão contra a dengue achou água parada no seu quintal. | Pague R$ 50 de multa |
| Revés | Pediu o lanche pelo aplicativo de entrega e a taxa mais a gorjeta custaram mais que o lanche. | Pague R$ 40 |
| Revés | Fez um Pix para a chave errada na barraca do Camaru e o estorno não voltou. | Pague R$ 60 |

Tempero de linguagem permitido: "uai", "sô", "trem bão", "nó".

## Regras para 2 jogadores (configuráveis no lobby)

Partidas a dois tendem a empacar. Pacote recomendado, cada item com liga/desliga:

1. Cada jogador recebe 3 propriedades sorteadas no início, pagas pelo preço de tabela.
2. Construção por igual entre as casas suas do grupo.
3. Aluguel em dobro para grupo completo sem casas.
4. Condomínio depois de 3 casas (em vez de 4).
5. "Incorporadora": com 2 de 3 lotes de um grupo e o terceiro com o adversário, pode comprá-lo à força por 2 vezes o preço, uma vez por partida. Vale só para grupos de 3 lotes (Marrom e Azul-escuro ficam de fora, de propósito).
6. Fim por tempo (60 minutos) ou na primeira falência; vence o maior patrimônio (dinheiro, propriedades e construções).

**Sem leilão** (decisão do dono em 01/10/2026): quem cai numa casa sem dono e não quer comprar só recusa; a casa continua sem dono e a vez segue. As antigas regras de leilão obrigatório e de lance-fantasma do banco saíram do jogo.

Não usar a regra caseira de juntar dinheiro na Parada Livre: deixa o jogo bem mais longo.

**Construção só ao cair (decidido em 02/10/2026):** não é preciso ter o grupo inteiro, mas só se constrói quando se cai numa propriedade sua. Cair numa propriedade sua dá a licença de construir **até 2 níveis** (casas ou condomínio) em qualquer casa sua do **mesmo grupo**, até o fim da vez ou até rolar de novo; a carta da casa abre sozinha com o botão de construir. Quem cai numa casa sem dono só pode comprá-la, e a construção fica para a próxima visita. Casa hipotecada não dá licença nem recebe construção, e a Rondon alagada continua sem construção. O aluguel em dobro do grupo completo sem casas continua valendo, e a Incorporadora não compra lote com construção. Hipotecar exige que as suas casas do grupo estejam sem construção.

**Efeitos que se somam:** os multiplicadores de aluguel (estação, grupo completo sem casas, cartas) se multiplicam entre si. Exemplo: Distritos completos no Camaru cobram 2 x 2 = 4 vezes; Distritos completos no tempo seco cobram 2 x ½ = 1 vez.

**Encerrar a partida (decidido em 02/10/2026):** pelo menu da partida. Com 2 jogadores ativos, qualquer um encerra na hora (com confirmação forte). Com 3 ou mais, a partida só acaba quando todos os ativos concordarem. Vence o maior patrimônio, como no fim por tempo. Sair da partida é diferente: só volta à tela inicial e dá para retomar.

**Negociação:** jogadores podem trocar propriedades, companhias, cartas guardadas e dinheiro entre si, com proposta e aceite. Faz parte do motor de regras desde a etapa 2.

## Ideias extras (para depois da versão 1.0)

- **Missões secretas:** 1 ou 2 objetivos privados por jogador ("Tenha dois grupos da Zona Sul", "Tenha uma companhia de cada tipo", "Termine com mais de R$ 3.000"), que valem bônus no fim. Funciona porque cada um tem o próprio celular.
- **Notícias de Udi:** baralho de eventos coletivos que duram 1 a 3 rodadas (show no Parque do Sabiá: amarelo +50%; obra na avenida: vermelho -50%; final no estádio: transportes em dobro; nova linha de ônibus: valoriza um grupo).
- **Integração do SIT:** quem tem as 3 companhias de transporte pode viajar entre elas pagando uma tarifa simbólica.
- **Modo cooperativo:** o casal joga junto contra um bot chamado "Uberaba".
- **Marcos no lugar do condomínio:** o condomínio de cada grupo vira um cartão-postal (amarelo: Parque do Sabiá; vermelho: Praça Tubal Vilela; marrom: Cachoeira da Rocinha).

## Nomes reserva

Para trocar alguma casa ou criar variantes: Gávea (maior preço por m², troca do Karaíba), Vigilato Pereira (bairro nobre), Av. Nicomedes Alves dos Santos (eixo da Zona Sul nobre), São Jorge, Laranjeiras e Shopping Park (Zona Sul popular, saíram do grupo Laranja em 01/10/2026 para a volta seguir o mapa), Alvorada (Leste), Martinésia e Miraporanga (distritos), Centro, Brasil e Tubalina (bairros centrais), Av. Segismundo Pereira (segundo corredor de ônibus), Gasmig (gás encanado), Hospital de Clínicas da UFU, Mercado Municipal (1944), Estádio Parque do Sabiá.

## Arte e animação

- **O jogo é 3D** (decidido em 01/10/2026, depois do teste de conceito). Estilo: miniaturas 3D com cara de brinquedo, cores vivas, formas arredondadas e polidas, iluminação suave. As 40 casas continuam com ilustrações 2D cartoon "impressas" no tabuleiro.
- **Peões e figuras do cenário** (boi, palco, ônibus, estudantes) são ilustrações de papelão (decidido em 03/10/2026), sem modelo 3D nem animação de esqueleto. **Casinhas e condomínios** continuam modelos 3D gerados pelo dono no **Tripo** (studio.tripo3d.ai), que já cria esqueleto e animações. O plano grátis dá uns 8 modelos por mês e os modelos ficam públicos (CC BY); o plano pago custa US$ 19,90/mês. Existe um MCP oficial (`tripo-mcp`) se um dia valer a pena gerar daqui.
- **Ilustrações 2D** (casas do tabuleiro, cartas, logo) virão de IA de imagem (Leonardo.ai, Gemini, ChatGPT etc.), geradas pelo dono fora do projeto.
- Tudo que o dono gerar vai para a pasta `assets/raw/`. Até lá, use **arte provisória** (formas geométricas do Three.js e texturas desenhadas em canvas, como no teste de conceito) para o jogo ser jogável desde o início.
- **O que precisa de arte:** 40 casas (cada propriedade com ilustração do lugar), peões em ilustração de papelão (os 6 atuais mais os personalizados), casa e condomínio 3D (com variação por estação), figuras de papelão das estações, dados, roleta, cartas, escrituras, notas de dinheiro, logo, telas de sala de espera, vitória e falência.
- **Prompts:** quando chegar a etapa de arte, escreva um arquivo `assets/PROMPTS.md` com um prompt pronto por item, todos com o mesmo estilo, para o dono gerar nas ferramentas de IA. Para manter a consistência, primeiro uma imagem de referência por personagem, usada para recortar o papelão do peão (e como entrada no Tripo, só para casa e condomínio).

### Como as animações devem ser feitas

| Animação | Como fazer no Three.js |
| --- | --- |
| Peão pulando de casa em casa | um tween por casa: sobe em arco, achata ao pousar (squash and stretch), solta poeirinha, toca um "tuc"; a câmera acompanha |
| Dados | dados 3D rolando ~1 s e parando na face sorteada pelo servidor |
| Comprar e construir | casinha 3D "brota" com efeito elástico; moedas voam até o painel de quem recebeu |
| Personagem comemorando ou triste | o papelão do peão pula, balança ou murcha (animação de transformação, sem esqueleto) |
| Roleta das estações | roda gira e desacelera até o resultado do servidor |
| Troca de estação | onda passa pela tela, céu, luz e cor da mesa mudam suavemente, entram os objetos e partículas da estação |

- Toda animação precisa ter opção de pular ou acelerar, para a partida não ficar lenta.
- Movimento de personagem é **transformação do papelão** (pulo, giro, balanço, escala), não esqueleto 3D, sprite sheet nem vídeo.
- Desempenho: limitar a resolução do canvas (no máximo 2x), sombras só de uma luz, modelos comprimidos e com poucos polígonos. Testar no iPhone.

### Sons

**Decidido em 03/10/2026:** por enquanto tudo é gerado por código (Web Audio), em `packages/client/src/lib/audio/`, sem arquivos; Kenney (CC0) e Freesound (conferir licença) ficam para trocar o que soar fraco.

- **Efeitos** (`efeitos.ts`): dados, pulo, carta saindo do monte e virando, moeda, pagar, salário no Marco Zero (caixa registradora), comprar, construir (marteladas e "boing"), vender, Incorporadora, Cadeia (gravação de sirene em `public/musica/sirene.mp3`, com a sirene sintetizada de reserva), liberdade, falência, vitória, derrota, proposta e aceite de troca, "Sua vez!", roleta, troca de estação, trovão e fogos.
- **Quem ouve o quê** (`eventosSom.ts`): sem tela principal, o celular ouve o que acontece na mesa; com tela principal, o celular só ouve o que é dele (a tela faz o resto do barulho). Fim da partida e proposta de troca sempre soam para o alvo.
- **Música por estação** (`musica.ts` e `teoria.ts`): uma trilha de 8 compassos em loop para cada estação, com crossfade de 2,5 s ao trocar: Dia normal (marimba calma), Tempo seco (escala frígia, viola esparsa), Muitas chuvas (piano elétrico lento), Tempo do Camaru (cinco gravações sertanejas, `public/musica/camaru-1.mp3` a `camaru-5.mp3` (trocadas em 04/10/2026), uma depois da outra com fade cruzado de 4 s, em ordem sorteada a cada vez que a estação entra e sem a mesma abertura duas vezes seguidas; se o Camaru cai de novo na roleta, a música continua como está; se nenhuma carregar, fica só a plateia), e Volta às aulas (estilo videogame). Toca onde há mesa 3D (celular sem tela principal e a própria tela principal), nunca no modo controle. Pausa quando a página fica escondida e espera o primeiro toque (iPhone).
- **Ambiente** (`ambiente.ts`): chuva, cigarras e, no Camaru, a plateia do show (gravação de aplausos e multidão do Freesound, em `public/musica/plateia.mp3`, em loop com fade cruzado; sem o arquivo, cai numa versão sintetizada), com volume seguindo a transição gradual de clima.
- **Mixagem:** música e efeitos têm volume separado no menu da partida (lembrado no aparelho), a música baixa por uns segundos quando sai um aviso grande ou uma carta, e um compressor segura os picos.
- **Som igual em todos os aparelhos (decidido em 25/10/2026):** com todos na mesma sala, cada celular toca os sons no mesmo instante, mesmo se alguém pular ou acelerar a animação. Cada jogada tem uma linha do tempo oficial (`packages/shared/src/cronograma.ts`, com as durações da mesa 3D) que começa `FOLGA_DA_JOGADA` (0,25 s) depois da hora do servidor, que vem no pacote. O celular acerta o relógio com o servidor ao conectar (`lib/relogio.ts`) e agenda todos os sons da jogada quando ela chega (`sonsDoLote`); a animação também começa nessa hora. A música da estação nova entra em `musicaDesde` e cada aparelho calcula em que ponto ela está (recarregar ou bloquear a tela não tira a música do lugar); a ordem das gravações do Camaru sai da partida e de `vezesDaEstacao`. O giro da roleta, os trovões, os fogos e a plateia também seguem o relógio do servidor, em vez de um sorteio de cada aparelho. Medido no Chrome com duas abas, uma pulando as animações: 98% dos sons a menos de 30 ms um do outro (antes, a mediana era 0,65 s).

## Etapas de desenvolvimento

Ordem obrigatória: primeiro um jogo completo e feio que o casal consegue jogar (etapa 4), depois arte e animações.

1. **Preparação:** monorepo pnpm com `shared`, `server`, `client`; "olá mundo" abrindo no S26 e no iPhone pelo Wi-Fi; instruções para liberar a porta no firewall do Windows.
2. **Motor de regras:** `board.json` (as 40 casas acima), `cards.json` (as cartas acima), estado e ações (rolar, andar, comprar, negociação, aluguel, construir, hipotecar, Cadeia, cartas, IPTU, Camaru, estações, falência, regras de 2 jogadores). Testes com Vitest. Simulador com bots que joga mil partidas para medir duração e ajustar preços.
3. **Multiplayer:** salas com código e QR code, escolha de peão, estado público e privado, token de reconexão, salvamento em JSON. Já incluir o cliente "Tela principal" e a troca automática dos celulares entre modo completo e modo controle.
4. **Protótipo jogável:** interface simples sem arte (lista ou grade), para o casal jogar partidas reais. Marco mais importante.
5. **Direção de arte:** paleta, fontes, guia visual; 2 ou 3 casas e 1 peão do Tripo de teste no celular; visão POV com mão de cartas.
6. **Mesa 3D e animações:** cena Three.js, pulo do peão, dados, compras, construções, mão de cartas e painéis em HTML por cima. A cena precisa funcionar nos dois layouts: POV em retrato no celular e mesa inteira em paisagem na tela principal.
7. **Estações e clima:** roleta animada, as 4 estações com seus objetos 3D, partículas e luz, selos de efeito nas casas, música por estação.
8. **Arte final:** substituir a arte provisória pelos modelos do Tripo e pelas ilustrações de IA (prompts, compressão dos GLB, texturas WebP).
9. **Som e acabamento:** sons, vibração no Android, aviso visual de vez, tutorial curto, PWA, desempenho.
10. **Testes e balanceamento:** partidas reais, simulador, testar tela bloqueada no iPhone, Wi-Fi caindo, servidor reiniciando.
11. **Distribuição:** PC; online no Render grátis com Upstash (preparado em 25/10/2026, ver `docs/ONLINE.md`); S26 com Termux; lojas opcionais via Capacitor (Google Play US$ 25 uma vez; Apple US$ 99/ano).

## Formato de dados sugerido

```json
{
  "pos": 29,
  "nome": "UFU (Campus Santa Mônica)",
  "tipo": "propriedade",
  "grupo": "amarelo",
  "preco": 280,
  "alugueis": [24, 120, 360, 850, 1025, 1200],
  "construcao": 150,
  "texto": "A universidade como propriedade de destaque."
}
```

Tipos de casa: `inicio`, `propriedade`, `transporte`, `servico`, `sorte_reves`, `previsao_tempo`, `imposto`, `receba`, `cadeia`, `parada_livre`, `va_para_cadeia`.

## Se o jogo virar público

- Trocar o nome "Banco Imobiliário" (marca da Hasbro desde decisão de 2021). Sugestões: "Uberpoly", "UDI Investidor", "Imobiliária do Triângulo".
- Arte 100% original.
- Trocar marcas reais por paródias: CEMIG, Algar ("CTBÉ"), DMAE, Gasmig ("Gasmigão"), Praia Clube ("Clube da Praia sem Mar"), Uberlândia Esporte ("Verdão F.C."), Cruzeiro (o Raposão).
- Pedir autorização de imagem das pessoas reais usadas como peões ou trocar por personagens inventados.
- Hospedar com HTTPS (o Render já dá HTTPS).

## Pendências de verificação

- Preços dos bairros do Setor Norte, Umuarama e Planalto são estimativas. Segismundo Pereira também (o ZAP não separa ele do Tibery). Custódio Pereira (R$ 4.118/m²) e Tibery (R$ 6.612/m²) vêm do ZAP.
- Os valores de aluguel e dinheiro inicial precisam de teste em partidas reais.
