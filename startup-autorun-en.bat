@echo off
title Alustars CRM Auto-Start

echo ========================================
echo    Alustars CRM Auto-Start Script
echo ========================================
echo.

REM 1. Start Cloudflared tunnel (new window)
echo [1/3] Starting Cloudflared tunnel...
cd /d "C:\Users\Administrator\Desktop\AlustarsCRM"
start /min cmd /c "cloudflared tunnel run alustars-crm-tunnel"
echo [OK] Cloudflared tunnel started
echo.

REM 2. Wait for tunnel connection
echo [2/3] Waiting for tunnel connection...
timeout /t 5 /nobreak > nul
echo [OK] Tunnel ready
echo.

REM 3. Start Next.js application
echo [3/3] Starting Next.js application...
echo.
echo ========================================
echo    All services started!
echo ========================================
echo.
echo Local access: http://localhost:3000
echo External access: https://crm.alustars.site
echo.
echo Press Ctrl+C to stop services
echo.

REM Start application
yarn start

pause
