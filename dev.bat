@echo off
chcp 65001 >nul
title Obsidian Client — режим разработки
cd /d "%~dp0"
if not exist node_modules call npm install --no-audit --no-fund
echo Запуск Vite + Electron (горячая перезагрузка)...
call npm run dev:electron
pause
