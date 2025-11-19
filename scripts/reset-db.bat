@echo off
chcp 65001 >nul
echo ========================================
echo Reset Database and Run Migrations
echo ========================================
echo.
pause

powershell -ExecutionPolicy Bypass -File "%~dp0reset-and-migrate.ps1"

pause
