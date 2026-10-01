# Banco Imobiliário Uberlândia

Jogo de tabuleiro estilo Banco Imobiliário, ambientado em Uberlândia, para jogar no celular pelo Wi-Fi de casa.

- Especificação completa do jogo: `CLAUDE.md`
- Padrões de código: `docs/PADROES.md`
- O que já foi feito e o que falta: `docs/PROGRESSO.md`

## Jogar (no PC de casa)

1. **Só na primeira vez:** libere a porta 3000 no firewall do Windows (`docs/FIREWALL.md`; é um comando no PowerShell como administrador).
2. Dê dois cliques em `iniciar.bat`. Ele instala o que falta, gera a interface e sobe o servidor.
3. O terminal mostra o endereço (tipo `http://192.168.x.x:3000`) e um QR code. Abra no celular, no mesmo Wi-Fi.
4. Um celular cria a sala; o outro entra pelo código de 4 letras ou pelo QR code da sala.
5. **Tela principal (opcional):** no PC, notebook ou TV, abra o mesmo endereço e toque em "Usar como tela principal" (ou vá direto em `/tela`). Os celulares viram controle sozinhos; fechando a tela, o tabuleiro volta para os celulares.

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

Modo demonstração da interface, sem servidor: abra a interface com `?demo=1` (outros cenários: `?demo=compra`, `divida`, `votacao`, `fim`, `controle`; e `/tela?demo=1`).

### Pacotes

- `packages/shared`: regras do jogo (motor puro `aplicarAcao`), dados do tabuleiro e das cartas, tipos e protocolo. Os dados saem de `scripts/gerar-dados.mjs`.
- `packages/server`: Node.js + Socket.IO. Salas, reconexão por token, tela principal, cronômetro de turno, salvamento em `saves/`.
- `packages/client`: Svelte 5 + Vite. Interface dos celulares e da tela principal.
