@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao encontrado. Instale em https://nodejs.org e tente novamente.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Instalando dependencias (primeira execucao)...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo Falha ao instalar as dependencias.
    pause
    exit /b 1
  )
)

echo.
echo Abrindo o Axe Gestao em http://localhost:5173
echo Pressione Ctrl+C nesta janela para encerrar o sistema.
echo.
start "" http://localhost:5173
call npm run dev

pause
