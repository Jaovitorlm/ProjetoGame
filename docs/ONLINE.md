# Jogo online (sem o PC)

O servidor roda de graça no **Render**, e as partidas ficam salvas no **Upstash** (o disco do Render grátis é apagado quando ele dorme). O endereço é `https://uaipoly.onrender.com`, protegido por uma senha que cada aparelho digita uma vez.

O PC continua funcionando como antes (`iniciar.bat`), com as partidas na pasta `saves/`. As duas coisas são independentes: partida criada no PC não aparece online, e vice-versa.

## Como funciona o plano grátis

- Depois de **15 minutos sem ninguém jogando**, o servidor dorme. Quem abrir o endereço depois disso espera **cerca de 1 minuto** (aparece uma tela de carregamento do Render). Durante a partida ele não dorme, porque a conexão dos celulares conta como uso.
- São 750 horas grátis por mês, mais do que um mês inteiro ligado.
- O Upstash grátis guarda 256 MB e aceita 500 mil comandos por mês. Cada jogada é um comando; uma partida tem uns poucos milhares.
- Cada `git push` na `main` atualiza o jogo online sozinho (leva uns 3 a 5 minutos). Quem estiver jogando reconecta e continua de onde parou.

## Colocar no ar (uma vez só)

### 1. Upstash (onde as partidas ficam salvas)

1. Entre em <https://upstash.com> e crie a conta com **Continue with GitHub**.
2. Em **Redis**, clique em **Create Database**.
3. Nome: `uaipoly`. Região: **N. Virginia (us-east-1)**, a mesma do servidor (fica mais rápido). Plano: **Free**.
4. Na página do banco, procure a parte **REST API** e deixe à mão os dois valores: `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` (o token fica escondido, tem um botão para copiar).

### 2. Render (o servidor)

1. Entre em <https://render.com> e crie a conta com **GitHub**.
2. Clique em **New** e depois em **Blueprint**.
3. Conecte o GitHub e dê acesso ao repositório **ProjetoGame** (ele é privado, então o Render pede permissão).
4. O Render lê o arquivo `render.yaml` e mostra o serviço `uaipoly`. Ele pede três valores:
   - `SENHA_DO_JOGO`: a senha de entrada que vocês vão digitar no celular. Algo fácil de lembrar, mas não óbvio.
   - `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN`: os dois valores do Upstash.
5. Clique em **Apply** e espere a primeira montagem (uns 5 minutos). Quando aparecer **Live**, o jogo está no ar.
6. O endereço aparece no topo da página do serviço. Se o nome `uaipoly` já estiver em uso por outra pessoa no Render, ele ganha um final diferente (ex.: `uaipoly-x1y2.onrender.com`).

### 3. No celular

1. Abra o endereço, digite a senha e toque em **Entrar**.
2. Para virar um "app" na tela inicial:
   - **iPhone (Safari):** botão de compartilhar e depois **Adicionar à Tela de Início**. O app da tela inicial guarda o login separado do Safari, então a senha é pedida mais uma vez ao abrir por ele.
   - **Android (Chrome):** menu ⋮ e depois **Adicionar à tela inicial**.

## Trocar a senha

No Render: serviço `uaipoly`, aba **Environment**, edite `SENHA_DO_JOGO` e salve. O servidor reinicia e todos os aparelhos precisam digitar a senha nova.

## Peões criados por foto (admin)

1. No Render, aba **Environment**, crie `SENHA_DO_ADMIN` com uma senha só sua (diferente da senha do jogo) e salve.
2. No celular, abra `https://uaipoly.onrender.com/admin` e digite essa senha. Depois disso, a tela inicial desse aparelho mostra o botão **Admin** com quantos peões esperam aprovação.
3. No PC, dê dois cliques em `gerar-peoes.bat`. Na primeira vez ele pergunta o endereço (Enter aceita o do Render) e a senha do admin, e guarda em `gerar-peoes.config.json` (fora do git). Ele precisa do Codex instalado e logado na conta do ChatGPT (`codex login`).
4. Com ele aberto, cada foto que chegar vira um peão de papelão em uns 40 segundos a 5 minutos, e aparece em `/admin` para aprovar, gerar de novo ou recusar. Com o PC desligado, os pedidos esperam na fila.

## Domínio próprio (opcional, depois)

Um `.com.br` custa R$ 40 por ano no <https://registro.br> (pede CPF), por exemplo `uaipoly.com.br`. Ele funciona no plano grátis do Render: aba **Settings**, depois **Custom Domains**; o Render mostra o registro de DNS que precisa ser criado no Registro.br. Depois de criar o domínio, adicione no **Environment** a variável `URL_PUBLICA=https://uaipoly.com.br`, para o QR code das salas usar o endereço novo.

## Se algo der errado

- **A página do Render mostra erro na montagem (Build failed):** abra **Logs** e me mande as últimas linhas.
- **O servidor não sobe e o log fala em Upstash 401:** o token foi copiado errado. Copie de novo no Upstash e corrija no **Environment**.
- **A senha não é aceita:** confira `SENHA_DO_JOGO` no **Environment** (espaços no começo e no fim são ignorados).
