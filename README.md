# Banco Imobiliário Uberlândia

Jogo de tabuleiro estilo Banco Imobiliário, ambientado em Uberlândia, para jogar no celular: online ou pelo Wi-Fi de casa.

**Jogar agora:** <https://uaipoly.onrender.com> (pede a senha do jogo).

- Especificação completa do jogo: `CLAUDE.md`
- Padrões de código: `docs/PADROES.md`
- O que já foi feito e o que falta: `docs/PROGRESSO.md`

## Jogar online

1. Abra <https://uaipoly.onrender.com> e digite a senha do jogo.
2. Se ninguém jogou nos últimos 15 minutos, o servidor está dormindo e leva cerca de 1 minuto para acordar.
3. Um celular cria a sala; os outros entram pelo código de 4 letras ou pelo QR code. Para jogar contra bots, crie a sala e toque em "Adicionar bot" no lobby.

**Peão com a sua cara:** na tela inicial, "Criar meu peão com uma foto". O desenho é feito no PC do admin pelo `gerar-peoes.bat` (usa o Codex da conta do ChatGPT) e o peão só aparece no jogo depois da aprovação em `/admin` (senha `SENHA_DO_ADMIN`).

As partidas online ficam salvas no Upstash e são separadas das do PC. Cada `git push` na `main` atualiza o site sozinho. Como foi montado: `docs/ONLINE.md`.

## Jogar no PC de casa

1. **Só na primeira vez:** libere a porta 3000 no firewall do Windows (`docs/FIREWALL.md`; é um comando no PowerShell como administrador).
2. Dê dois cliques em `iniciar.bat`. Ele instala o que falta, gera a interface e sobe o servidor.
3. O terminal mostra o endereço (tipo `http://192.168.x.x:3000`) e um QR code. Abra no celular, no mesmo Wi-Fi.
4. Um celular cria a sala; o outro entra pelo código de 4 letras ou pelo QR code da sala. No lobby dá para adicionar bots.

Cada um joga na própria tela. A tela principal (tabuleiro grande num PC ou TV, com os celulares virando controle) está escondida da tela inicial, mas continua funcionando direto no endereço `/tela`.

Dica: no iPhone e no Android, "Adicionar à Tela de Início" deixa o jogo em tela cheia.

## Desenvolvimento

Precisa de Node.js 20+ e pnpm (`npm install -g pnpm`).

| Comando | O que faz |
| --- | --- |
| `pnpm install` | instala as dependências |
| `pnpm dev` | servidor (porta 3000) e interface com recarga automática (Vite, porta 5173, aberta na rede) |
| `pnpm test` | testes de todos os pacotes |
| `pnpm typecheck` | checagem de tipos |
| `pnpm start` | gera a interface e sobe o servidor, como o `iniciar.bat` |
| `pnpm sim 1000` | simulador: bots jogam 1000 partidas e mostram estatísticas de balanceamento |

Modo demonstração da interface, sem servidor: abra a interface com `?demo=1` (outros cenários: `?demo=compra`, `divida`, `cadeia`, `aluguel`, `incorporadora`, `carta`, `roleta-chuvas`, `estacao-camaru`, `fim`, `controle`; e `/tela?demo=1`).

### Pacotes

- `packages/shared`: regras do jogo (motor puro `aplicarAcao`), dados do tabuleiro e das cartas, tipos e protocolo. Os dados saem de `scripts/gerar-dados.mjs`.
- `packages/server`: Node.js + Socket.IO. Salas, reconexão por token, tela principal, cronômetro de turno, bots, salvamento em `saves/` (ou no Upstash, online).
- `packages/client`: Svelte 5 + Vite. Mesa 3D (Three.js), interface dos celulares e da tela principal, sons e música gerados por código.
