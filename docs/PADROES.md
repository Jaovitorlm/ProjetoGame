# Padrões de código

Regras para todo código do projeto, escrito por pessoa ou por IA. A especificação do jogo está no `CLAUDE.md`; este arquivo diz **como** o código deve ser escrito. A revisão de código (skill `code-review`) confere cada mudança contra este arquivo.

## Arquitetura

- **O servidor decide tudo.** Regra de jogo só existe em `packages/shared` (o motor). Servidor e cliente nunca reimplementam regra; o cliente pergunta ao motor (`acoesDisponiveis`, `calcularAluguel`, `seloEstacao`) em vez de deduzir sozinho.
- **Motor puro.** `aplicarAcao(estado, acao, ctx)` não muta a entrada, não acessa rede, disco, relógio ou `Math.random`. Sorteio e hora entram por `ctx`.
- **Contrato único.** Tipos compartilhados vivem em `packages/shared/src/tipos.ts` e `protocolo.ts`. Não duplique tipos em outro pacote; importe de `@bi/shared`. Mudança no contrato atualiza os três pacotes na mesma mudança.
- **Módulos profundos** (vocabulário da skill `codebase-design`): poucas funções exportadas, com bastante comportamento atrás. Não crie arquivos ou camadas que só repassam chamadas. Não crie abstração para uma necessidade que ainda não existe.
- **Uma responsabilidade por módulo.** Ex.: no servidor, lógica de sala separada da rede e da persistência, testável sem socket.

## Segurança e privacidade do jogo

- O cliente nunca recebe o baralho, nem cartas guardadas ou propostas de outro jogador. Toda mensagem para cliente passa por `visaoPublica` / `visaoPrivada`.
- Toda intenção vinda do cliente é validada no servidor (de quem é o socket, de quem é a vez, a fase, os valores). Nunca confiar em número vindo do cliente (dinheiro de troca, valores de ação): o motor confere.
- Identidade do jogador = token aleatório forte (`crypto.randomBytes`), nunca o `socket.id`. Sorteios com `crypto.randomInt` no servidor.
- Entrada de texto livre (nome do jogador) tem tamanho limitado e é exibida como texto, nunca como HTML (`{@html}` proibido com dado de usuário).
- Escrita de arquivo de salvamento é atômica (temporário + rename) e só dentro da pasta `saves/`; o código da sala é validado antes de virar nome de arquivo.

## Código

- TypeScript estrito em tudo. Sem `any` (use `unknown` e estreite). Sem `@ts-ignore`; se precisar, `@ts-expect-error` com o motivo.
- Nomes de domínio em português, iguais aos do `CLAUDE.md` e de `tipos.ts` (posse, construções, hipoteca, estação, honorários). Não misturar sinônimos em inglês para o mesmo conceito.
- Funções curtas e nomes que dizem o que fazem. Nada de `utils.ts` genérico acumulando de tudo.
- Comentários explicam o **porquê** (regra da casa, cuidado do Safari), não repetem o código. Sem comentários decorativos, sem código comentado, sem `console.log` esquecido (log do servidor é intencional e em português).
- Sem duplicação: a mesma lógica em dois lugares vira uma função. Ao ver o mesmo `switch` sobre o mesmo tipo em vários lugares, centralize num mapa ou função.
- Erros que o jogador vê: mensagens claras em português. Erros de programação: lançar exceção, não engolir.
- Dependências: só quando poupam trabalho real. Preferir a plataforma (Web Audio, CSS) a pacote.

## Textos

- Português do Brasil em toda interface, histórico, erro e documentação.
- **Nunca usar o travessão** (caractere U+2014). Use vírgula, dois-pontos, parênteses ou ponto.
- Tempero mineiro ("uai", "sô", "trem bão", "nó") com moderação.
- Sem Congado nem Carnaval. Pessoas reais só em contexto positivo.

## Testes

- Regra nova no motor vem com teste (skill `tdd`): testes pelo interface público do motor (`criarPartida`, `aplicarAcao`, visões), não por funções internas.
- RNG determinístico com semente nos testes; nada de teste que depende de sorte.
- Servidor: lógica de sala testada sem rede; um teste de integração com `socket.io-client` cobre o fluxo real.
- Antes de dar algo por pronto: `pnpm test` e `pnpm typecheck` passando, e `pnpm --filter @bi/client build` sem erro.

## Git

- Commits pequenos, mensagem em português dizendo o que mudou e por quê.
- Nada de `saves/`, `dist/`, `node_modules/` no repositório.
