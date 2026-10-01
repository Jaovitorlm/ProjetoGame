# Progresso do desenvolvimento

Atualizado em 02/10/2026.

## Checkpoint para a próxima sessão (ler primeiro)

**Onde estamos:** a mesa 3D está jogável (etapa 6, com arte provisória). O celular em pé mostra a visão POV e a tela principal (`/tela`) mostra o tabuleiro inteiro, os dois com a mesma cena Three.js. As animações são dirigidas pelos eventos do servidor. A grade 2D continua como reserva.

**Próxima tarefa:** integrar a arte 2D já gerada (etapa 8, parte 1) e depois o acabamento da etapa 9. Antes, testar a mesa 3D e o clima no S26 e no iPhone reais (desempenho), inclusive o bug do arrasto vertical (ver abaixo).

**Avaliação da arte em `assets/raw/` (02/10, o dono vai continuar depois):**
- **Aproveitável direto (arte 2D, converter para WebP otimizado):** as 40 casas (37 ilustrações únicas; Sorte ou Revés e Previsão do Tempo reaproveitam a mesma; várias têm versões v2, v3..., falta escolher a final de cada uma, ver `assets/MAPA-ASSETS.json` e `assets/GALERIA.html`), molduras de escritura e versos de Sorte e Revés, as 7 notas do Banco do Triângulo, logo, faces dos dados, roleta das estações e as telas de espera, vitória e falência (retrato e paisagem). Encaixe: casas têm proporções 1024x1536 e 1254x1254, precisam de recorte para o tabuleiro 3D.
- **Só referência, precisa do Tripo (tarefa do dono, o Claude não tem conexão):** os 7 peões (Periquito aprovado; Viola caipira ainda conceito; Victor & Léo é um modelo único com os dois), casa, condomínio e objetos das estações (boi, palco, ônibus, estudantes, poste da CEMIG, matinho, kits). Ordem sugerida: peões, casa e condomínio, objetos das estações. Escolher uma variante de estudante e de poste antes de gastar crédito.
- **Cuidados:** `assets/raw/` pesa 285 MB e não está no git (só ferramentas, manifestos e documentação entram); fazer backup à parte. `assets/raw/referencias/` tem fotos de terceiros só para consulta, não vão para o jogo. A foto-fonte de Victor & Léo só serve enquanto o jogo for privado.
- **Plano ao retomar:** (1) escolher a variante final de cada casa; (2) script que converte as escolhidas para WebP em `packages/client/public/arte/` (tamanho máximo ~512 px nas casas); (3) usar como textura nas casas 3D, escrituras da mão, notas, faces dos dados, roleta, logo e telas; (4) quando os GLB chegarem, carregar com GLTFLoader, comprimir com gltf-transform e tocar as animações com AnimationMixer.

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
