@echo off
setlocal EnableExtensions
title FitFlow - Inicializador

cd /d "%~dp0"

if not exist "%~dp0package.json" (
  echo.
  echo Arquivos do FitFlow nao encontrados.
  echo Extraia todo o arquivo .zip antes de executar este inicializador.
  echo.
  pause
  exit /b 1
)

set "NODE_EXE=%~dp0.node-runtime\node-v24.14.1-win-x64\node.exe"
if not exist "%NODE_EXE%" (
  echo.
  echo O runtime do FitFlow nao foi encontrado.
  echo Baixe e extraia novamente o pacote completo FitFlow-para-teste.zip.
  echo.
  pause
  exit /b 1
)

echo Iniciando o servidor do FitFlow...
start "FitFlow - Servidor" /D "%~dp0" "%~dp0servidor-fitflow.bat"

set /a TENTATIVAS=0
:wait_for_server
set /a TENTATIVAS=%TENTATIVAS%+1
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 'http://localhost:3000/login.html' ^| Out-Null; exit 0 } catch { exit 1 }"
if not errorlevel 1 goto :open_browser
if %TENTATIVAS% GEQ 15 goto :server_error
timeout /t 1 /nobreak >nul
goto :wait_for_server

:open_browser
start "" "http://localhost:3000/login.html"
echo.
echo O FitFlow foi aberto no navegador.
echo Mantenha a janela "FitFlow - Servidor" aberta enquanto estiver usando o sistema.
timeout /t 3 /nobreak >nul
exit /b 0

:server_error
echo.
echo O servidor nao respondeu. Veja a janela "FitFlow - Servidor" para identificar o erro.
echo.
pause
