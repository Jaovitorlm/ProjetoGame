# Progresso do desenvolvimento

Atualizado em 01/10/2026 (sessão da madrugada, trabalho autônomo com agentes em paralelo).

## Resumo para o João

O protótipo jogável (etapa 4, o marco mais importante) está pronto e testado no PC com navegadores simulando celulares. **Falta só você testar nos celulares de verdade.** Passo a passo no `README.md`:

1. Liberar a porta 3000 no firewall (uma vez só): `docs/FIREWALL.md`.
2. Dois cliques em `iniciar.bat`.
3. Abrir no S26 e no iPhone o endereço (ou QR code) que aparece no terminal.

Tudo está em commits pequenos no git (`git log --oneline`).

## Status por etapa

| Etapa | Status |
| --- | --- |
| 1. Preparação | Feita. Falta abrir nos celulares reais e liberar o firewall (precisa de você). |
| 2. Motor de regras | Feita. 109 testes, simulador com bots. |
| 3. Multiplayer | Feita. 42 testes, incluindo integração pela rede. |
| 4. Protótipo jogável | Feito e testado ponta a ponta no PC. Falta jogar de verdade nos celulares. |
| 5. Direção de arte | Iniciada: `assets/PROMPTS.md` com um prompt por item de arte (veja abaixo). |
| 6 a 11 | Não iniciadas (ver "Próximos passos"). |

## O que foi feito

### Etapa 1: preparação
- Monorepo pnpm com `packages/shared`, `packages/server`, `packages/client`.
- `board.json` (40 casas) e `cards.json` (30 cartas) gerados por `packages/shared/scripts/gerar-dados.mjs`, conferidos contra as tabelas do `CLAUDE.md`.
- Contrato de tipos (`tipos.ts`) e protocolo Socket.IO (`protocolo.ts`).
- `iniciar.bat`, `liberar-firewall.ps1` e `docs/FIREWALL.md`.

### Etapa 2: motor de regras (`packages/shared`)
- Função pura `aplicarAcao(estado, acao, ctx)`: sorteio e relógio entram por `ctx`, nada é mutado.
- Tudo da especificação: compra, leilão com lance-fantasma, aluguel com estações (multiplicadores se multiplicam), Cadeia, cartas, roleta, construção por igual, condomínio com 3 casas, hipoteca, Incorporadora, dívida e falência, negociação, cronômetro (ação automática), fim por tempo ou primeira falência.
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
- Painéis: detalhe da casa (construir, hipotecar, Incorporadora), leilão, votação do desafio, dívida, negociar, jogadores, histórico, estações.
- "Sua vez!": borda piscando, faixa grande, som (destrava no primeiro toque no iPhone) e vibração no Android.
- Modo controle automático quando há tela principal (sem tabuleiro, roleta e dados só como resumo).
- Fontes empacotadas localmente: funciona sem internet (útil no hotspot do S26).
- Modo demonstração sem servidor: `?demo=1` (e `leilao`, `divida`, `votacao`, `fim`, `controle`).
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

- **Interrompido no fim da sessão (limite de uso):** a mesa 3D tinha começado num git worktree separado (`.claude/worktrees/`, branch própria), mas o agente foi parado antes de terminar. Esse trabalho está incompleto e possivelmente sem commit: confira com `git worktree list`; se não servir, apague com `git worktree remove --force <caminho>`. O `main` não foi afetado. Também não deu tempo de testar no WebKit (motor do Safari) pelo Playwright.
- Etapa 5/6: mesa 3D com Three.js/Threlte e arte provisória, visão POV no celular e mesa inteira na tela principal (base do `prototipos/conceito-3d.html`).
- Etapa 7: estações com clima, partículas e roleta animada.
- Etapa 9: PWA com `vite-plugin-pwa`, sons.
