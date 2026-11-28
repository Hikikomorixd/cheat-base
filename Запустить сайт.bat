@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================
echo   Cheat Base (Tanki Online) - локальный запуск
echo ============================================
echo.
echo   Ожидание:  http://localhost:8080
echo   Игровой:  http://localhost:8080/main
echo   Тест:     http://localhost:8080/public-deploy1
echo.
echo   Остановить: закрыть это окно или Ctrl+C
echo ============================================
echo.

if not exist node_modules (
    echo Установка зависимостей...
    call npm install --no-audit --no-fund
)

start "" http://localhost:8080/main
node --experimental-modules index.mjs
pause
