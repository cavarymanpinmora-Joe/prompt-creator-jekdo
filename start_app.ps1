$currentDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $currentDir

Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "   Starting Gemini Prompt Creator..." -ForegroundColor Cyan
Write-Host "   Current Directory: $currentDir" -ForegroundColor Gray
Write-Host "===================================================" -ForegroundColor Cyan

# Check for Python
try {
    $version = python --version 2>&1
    Write-Host "Found Python: $version" -ForegroundColor Green
} catch {
    Write-Host "[ERROR] Python not found or not in PATH." -ForegroundColor Red
    Write-Host "Please install Python from https://www.python.org/"
    Read-Host "Press Enter to exit..."
    exit
}

Write-Host "`nOpening browser..." -ForegroundColor Yellow
Start-Process "http://localhost:8000"

Write-Host "`nStarting server (Do not close this window)..." -ForegroundColor Yellow
python -m http.server 8000
