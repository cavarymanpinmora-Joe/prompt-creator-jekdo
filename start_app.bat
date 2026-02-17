@echo off
:: Fix encoding for Thai characters
chcp 65001 > nul
:: Change directory to the script's location
cd /d "%~dp0"

title Gemini Prompt Creator Server
echo ===================================================
echo   Starting Gemini Prompt Creator...
echo   Current Directory: %CD%
echo ===================================================

:: Check if Python is installed
python --version > nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python not found or not in PATH.
    echo Please install Python from https://www.python.org/
    echo or ensure it is added to your system PATH.
    echo.
    echo You can also try opening this folder in VS Code and using "Live Server".
    pause
    exit /b
)

echo.
echo Opening browser...
start "" "http://localhost:8000"

echo.
echo Starting server (Do not close this window)...
python -m http.server 8000

:: In case server fails
echo.
echo [ERROR] Server stopped.
pause
