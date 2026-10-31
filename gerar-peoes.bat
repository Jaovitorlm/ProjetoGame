@echo off
rem Gerador de peoes por foto: desenha no Codex os pedidos que chegam ao servidor e manda para a aprovacao em /admin.
cd /d "%~dp0"
title Gerador de peoes
chcp 65001 >nul
python -I assets\ferramentas\gerar-peoes.py
pause
