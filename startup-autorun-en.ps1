# Alustars CRM Auto-Start Script
# Start Cloudflared tunnel and Next.js application

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Alustars CRM Auto-Start Script" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Start Cloudflared tunnel (background)
Write-Host "[1/3] Starting Cloudflared tunnel..." -ForegroundColor Yellow
Start-Process -FilePath "cloudflared.exe" `
    -ArgumentList "tunnel run alustars-crm-tunnel" `
    -WorkingDirectory "C:\Users\Administrator\Desktop\AlustarsCRM" `
    -WindowStyle Hidden

Write-Host "[OK] Cloudflared tunnel started (background)" -ForegroundColor Green

# 2. Wait for tunnel connection
Write-Host "[2/3] Waiting for tunnel connection..." -ForegroundColor Yellow
Start-Sleep -Seconds 5  # Give tunnel 5 seconds to establish connection

# 3. Change to project directory
Set-Location "C:\Users\Administrator\Desktop\AlustarsCRM"
Write-Host "Working directory: $(Get-Location)" -ForegroundColor Cyan

# 4. Check Node.js and Yarn
$nodeVersion = node --version 2>$null
$yarnVersion = yarn --version 2>$null

if (-not $nodeVersion) {
    Write-Host "[ERROR] Node.js not installed!" -ForegroundColor Red
    Start-Sleep -Seconds 10
    exit 1
}

if (-not $yarnVersion) {
    Write-Host "[ERROR] Yarn not installed!" -ForegroundColor Red
    Start-Sleep -Seconds 10
    exit 1
}

Write-Host "[OK] Node.js version: $nodeVersion" -ForegroundColor Green
Write-Host "[OK] Yarn version: $yarnVersion" -ForegroundColor Green

# 5. Check build files
if (-not (Test-Path ".next")) {
    Write-Host "[WARNING] Build files not found, building..." -ForegroundColor Yellow
    yarn build
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] Build failed!" -ForegroundColor Red
        Start-Sleep -Seconds 10
        exit 1
    }
}

# 6. Start Next.js application
Write-Host "[3/3] Starting Next.js application..." -ForegroundColor Yellow
Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "All services started successfully!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Local access: http://localhost:3000" -ForegroundColor Cyan
Write-Host "External access: https://crm.alustars.site" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press Ctrl+C to stop services" -ForegroundColor Yellow
Write-Host ""

# Start application (foreground for logs)
yarn start
