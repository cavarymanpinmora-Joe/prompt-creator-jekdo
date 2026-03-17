@echo off
:: Fix encoding for Thai characters
chcp 65001 > nul
:: Change directory to the script's location
cd /d "%~dp0"

title Studio Web (Next.js) Server
echo ===================================================
echo   Starting Studio Web App...
echo   Current Directory: %CD%
echo ===================================================

:: Check if Node is installed
node --version > nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found or not in PATH.
    echo Please install Node.js from https://nodejs.org/
    echo or ensure it is added to your system PATH.
    echo.
    pause
    exit /b
)

:: Check if node_modules exists, if not run npm install
if not exist node_modules\ (
    echo [INFO] node_modules not found. Running npm install...
    call npm install
)

echo.
echo [INFO] Opening browser...
start "" "http://localhost:3000"

echo.
echo [INFO] Starting Next.js development server (Do not close this window)...
call npm run dev

:: In case server fails
echo.
echo [ERROR] Server stopped.
pause
