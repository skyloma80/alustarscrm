# Setup Windows Auto-Start for Alustars CRM
# Run as Administrator

Write-Host "Setting up Windows auto-start for Alustars CRM..." -ForegroundColor Cyan

# Task configuration
$taskName = "AlustarsCRM-AutoStart"
$scriptPath = "C:\Users\Administrator\Desktop\AlustarsCRM\startup-autorun-en.ps1"
$description = "Auto-start Alustars CRM with Cloudflared tunnel"

# Check if task already exists
$existingTask = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
if ($existingTask) {
    Write-Host "[WARNING] Task already exists. Remove it? (Y/N)" -ForegroundColor Yellow
    $response = Read-Host
    if ($response -eq 'Y' -or $response -eq 'y') {
        Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
        Write-Host "[OK] Old task removed" -ForegroundColor Green
    } else {
        Write-Host "[INFO] Operation cancelled" -ForegroundColor Red
        exit
    }
}

# Create scheduled task
$action = New-ScheduledTaskAction `
    -Execute "powershell.exe" `
    -Argument "-ExecutionPolicy Bypass -WindowStyle Normal -File `"$scriptPath`""

$trigger = New-ScheduledTaskTrigger -AtLogOn

$principal = New-ScheduledTaskPrincipal `
    -UserId "$(whoami)" `
    -LogonType Interactive `
    -RunLevel Highest

$settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -StartWhenAvailable `
    -RestartInterval (New-TimeSpan -Minutes 1) `
    -RestartCount 3

# Register the task
Register-ScheduledTask `
    -TaskName $taskName `
    -Action $action `
    -Trigger $trigger `
    -Principal $principal `
    -Settings $settings `
    -Description $description

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "[SUCCESS] Auto-start configured!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Task Name: $taskName" -ForegroundColor Cyan
Write-Host "Script: $scriptPath" -ForegroundColor Cyan
Write-Host ""
Write-Host "The application will start automatically on next login." -ForegroundColor Yellow
Write-Host ""
Write-Host "Useful commands:" -ForegroundColor Cyan
Write-Host "  View task: Get-ScheduledTask -TaskName $taskName" -ForegroundColor White
Write-Host "  Run now: Start-ScheduledTask -TaskName $taskName" -ForegroundColor White
Write-Host "  Disable: Disable-ScheduledTask -TaskName $taskName" -ForegroundColor White
Write-Host "  Remove: Unregister-ScheduledTask -TaskName $taskName" -ForegroundColor White
