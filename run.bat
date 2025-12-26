@echo off
title BOT FARM MANAGER - TURBO
:loop
echo.
echo [SISTEMA] Iniciando o Manager...
echo.
node launcher.js
echo.
echo [SISTEMA] O Manager foi fechado. Reiniciando em 2 segundos...
timeout /t 2 >nul
goto loop