@echo off
title FitFlow - Servidor
cd /d "%~dp0"

set "NODE_EXE=%~dp0.node-runtime\node-v24.14.1-win-x64\node.exe"

if not exist "%NODE_EXE%" (
  echo Runtime do FitFlow nao encontrado.
  pause
  exit /b 1
)

if not exist "%~dp0node_modules\next\dist\bin\next" (
  echo As dependencias do Next.js nao foram encontradas.
  echo Execute "npm install" nesta pasta antes de iniciar o sistema.
  pause
  exit /b 1
)

"%NODE_EXE%" "%~dp0node_modules\next\dist\bin\next" dev

echo.
echo O servidor foi encerrado. Pressione qualquer tecla para fechar esta janela.
pause >nul
