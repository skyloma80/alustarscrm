# 🔄 IP 地址批量更新脚本
# 用于迁移到新电脑时快速更新所有配置文件中的 IP 地址

param(
    [Parameter(Mandatory=$false)]
    [string]$OldIP = "192.168.0.100",
    
    [Parameter(Mandatory=$true)]
    [string]$NewIP
)

$ProjectPath = Split-Path -Parent $PSScriptRoot

Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray
Write-Host "🔄 IP 地址批量更新工具" -ForegroundColor Cyan
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray
Write-Host ""
Write-Host "旧 IP: $OldIP" -ForegroundColor Yellow
Write-Host "新 IP: $NewIP" -ForegroundColor Green
Write-Host ""

# 确认操作
$confirm = Read-Host "是否继续？(Y/N)"
if ($confirm -ne 'Y' -and $confirm -ne 'y') {
    Write-Host "❌ 操作已取消" -ForegroundColor Red
    exit 0
}

Write-Host "`n开始更新配置文件..." -ForegroundColor Cyan

# 1. 更新 .env.local
$envLocalPath = Join-Path $ProjectPath ".env.local"
if (Test-Path $envLocalPath) {
    (Get-Content $envLocalPath) -replace $OldIP, $NewIP | Set-Content $envLocalPath
    Write-Host "✅ 已更新 .env.local" -ForegroundColor Green
} else {
    Write-Host "⚠️  未找到 .env.local" -ForegroundColor Yellow
}

# 2. 更新 .env.production
$envProdPath = Join-Path $ProjectPath ".env.production"
if (Test-Path $envProdPath) {
    (Get-Content $envProdPath) -replace $OldIP, $NewIP | Set-Content $envProdPath
    Write-Host "✅ 已更新 .env.production" -ForegroundColor Green
} else {
    Write-Host "⚠️  未找到 .env.production" -ForegroundColor Yellow
}

# 3. 更新 supabase/config.toml
$configTomlPath = Join-Path $ProjectPath "supabase\config.toml"
if (Test-Path $configTomlPath) {
    (Get-Content $configTomlPath) -replace $OldIP, $NewIP | Set-Content $configTomlPath
    Write-Host "✅ 已更新 supabase/config.toml" -ForegroundColor Green
} else {
    Write-Host "⚠️  未找到 supabase/config.toml" -ForegroundColor Yellow
}

# 4. 更新 lib/supabase/config.ts (显示提示，无需修改)
Write-Host "ℹ️  lib/supabase/config.ts 自动检测 IP，无需修改" -ForegroundColor Cyan

Write-Host "`n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray
Write-Host "✅ IP 地址更新完成！" -ForegroundColor Green
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray

Write-Host "`n📝 已更新的配置:" -ForegroundColor Cyan
Write-Host "  • .env.local" -ForegroundColor White
Write-Host "  • .env.production" -ForegroundColor White
Write-Host "  • supabase/config.toml" -ForegroundColor White

Write-Host "`n🔄 下一步操作:" -ForegroundColor Yellow
Write-Host "  1. 检查配置文件确认无误" -ForegroundColor White
Write-Host "  2. 重启服务：" -ForegroundColor White
Write-Host "     Docker: docker-compose -f docker-compose.prod.yml restart" -ForegroundColor Gray
Write-Host "     传统: 重启 Supabase 和 Next.js" -ForegroundColor Gray
Write-Host "  3. 测试访问：http://$NewIP:3000" -ForegroundColor White
Write-Host ""
