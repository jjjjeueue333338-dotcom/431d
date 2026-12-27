@echo off
chcp 65001 >nul
title Obsidian Client — сборка Windows EXE
color 0B
cd /d "%~dp0"

echo.
echo   ==========================================================
echo     OBSIDIAN CLIENT - сборка portable EXE для Windows
echo   ==========================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo   [!] Node.js не найден.
  echo       Скачайте LTS-версию: https://nodejs.org
  echo       Установите и запустите этот файл снова.
  echo.
  pause
  exit /b 1
)

for /f "tokens=*" %%v in ('node -v') do set NODEVER=%%v
echo   Node.js: %NODEVER%

if not exist node_modules (
  echo.
  echo   [1/3] Установка зависимостей (npm install)...
  call npm install --no-audit --no-fund
  if errorlevel 1 goto fail
) else (
  echo   [1/3] Зависимости уже установлены
)

echo.
echo   [2/3] Сборка интерфейса (vite build)...
call npm run build
if errorlevel 1 goto fail

echo.
echo   [3/3] Сборка EXE (electron-builder --win portable)...
echo         Первый раз скачивается ~110 МБ, это нормально.
call npx electron-builder --win portable --x64
if errorlevel 1 goto fail

echo.
echo   ==========================================================
echo     ГОТОВО. Файл находится в папке release:
echo.
for %%f in (release\*.exe) do echo       %%~nxf
echo.
echo     Просто запустите его - установка не требуется.
echo   ==========================================================
echo.
if exist release start "" "%CD%\release"
pause
exit /b 0

:fail
echo.
echo   [X] Сборка прервана из-за ошибки. Смотрите вывод выше.
echo.
pause
exit /b 1
