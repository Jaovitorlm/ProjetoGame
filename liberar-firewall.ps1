# Libera a porta 3000 do Banco Imobiliario Uberlandia no firewall do Windows.
# Rode uma vez no PowerShell como administrador (botao direito > Executar como administrador).
# Vale so para redes marcadas como "Privada" (o Wi-Fi de casa).

New-NetFirewallRule -DisplayName "Banco Imobiliario Uberlandia" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private
