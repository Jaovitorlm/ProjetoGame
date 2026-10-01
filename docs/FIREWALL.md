# Liberar o servidor no firewall do Windows

Os celulares entram no jogo pelo Wi-Fi, no endereço que o servidor mostra ao subir (tipo `http://192.168.0.10:3000`). Na primeira vez, o firewall do Windows costuma bloquear essa conexão. É só liberar a porta 3000 uma vez.

## 1. A rede Wi-Fi precisa estar como "Rede privada"

1. Abra **Configurações > Rede e Internet > Wi-Fi** e clique na rede da casa.
2. Em **Tipo de perfil de rede**, escolha **Rede privada**.

Em "Rede pública" o Windows bloqueia conexões vindas de outros aparelhos, mesmo com a regra abaixo.

## 2. Liberar a porta 3000

Abra o **PowerShell como administrador** (menu Iniciar, digite "PowerShell", botão direito, "Executar como administrador") e cole:

```powershell
New-NetFirewallRule -DisplayName "Banco Imobiliario Uberlandia" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private
```

O mesmo comando está no arquivo `liberar-firewall.ps1`, na pasta do projeto: no PowerShell de administrador, dentro da pasta, rode `powershell -ExecutionPolicy Bypass -File .\liberar-firewall.ps1`.

Se o Windows mostrar a janela "Permitir acesso" quando o servidor subir pela primeira vez, marque **Redes privadas** e clique em **Permitir**. Isso também resolve.

## 3. Testar

1. Rode `iniciar.bat` (ou `pnpm --filter @bi/server start`).
2. No celular, no mesmo Wi-Fi, abra o endereço que aparece no terminal ou leia o QR code.

## Ainda não conecta?

- Confira se o celular está no **mesmo Wi-Fi** do PC (e não nos dados móveis).
- Alguns roteadores têm "isolamento de clientes" ou rede de convidados que impede aparelhos de se verem. Use a rede principal.
- Se o terminal mostrar mais de um endereço, tente os outros (o primeiro é o mais provável).
- Para remover a regra depois: `Remove-NetFirewallRule -DisplayName "Banco Imobiliario Uberlandia"` (PowerShell como administrador).
