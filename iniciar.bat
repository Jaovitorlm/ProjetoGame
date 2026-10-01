@echo off
rem Banco Imobiliario Uberlandia: instala, gera a interface e sobe o servidor.
cd /d "%~dp0"
title Banco Imobiliario Uberlandia
chcp 65001 >nul

where pnpm >/dev/null 2>nul
if errorlevel 1 (
  echo.
  echo O pnpm nao foi encontrado. Instale o Node.js LTS e depois rode: npm install -g pnpm
  echo.
  pause
  exit /b 1
)

echo.
echo [1/3] Instalando dependencias...
call pnpm install
if errorlevel 1 (
  echo.
  echo Nao foi possivel instalar as dependencias. Confira a internet e tente de novo.
  pause
  exit /b 1
)

echo.
echo [2/3] Gerando a interface do jogo...
call pnpm --filter @bi/client build
if errorlevel 1 echo Aviso: a interface nao foi gerada. O servidor vai subir mesmo assim.

echo.
echo [3/3] Subindo o servidor (para desligar: Ctrl+C)...
call pnpm --filter @bi/server start
pause
