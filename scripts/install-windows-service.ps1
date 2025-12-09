# Windows 服务安装脚本 - AlustarsCRM
# 将 Docker Compose 设置为 Windows 服务，开机自动启动

$ServiceName = "AlustarsCRM"
$DisplayName = "AlustarsCRM Docker Service"
$Description = "AlustarsCRM CRM 系统 (Next.js + Supabase)"
$ProjectPath = "D:\AlustarsCRM"

Write-Host "🚀 AlustarsCRM Windows 服务安装程序" -ForegroundColor Cyan

# 检查管理员权限
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "❌ 请以管理员身份运行此脚本！" -ForegroundColor Red
    exit 1
}

# 检查 Docker 是否安装
try {
    docker --version | Out-Null
    Write-Host "✅ Docker 已安装" -ForegroundColor Green
} catch {
    Write-Host "❌ 未检测到 Docker，请先安装 Docker Desktop" -ForegroundColor Red
    exit 1
}

# 创建服务启动脚本
$StartScript = @"
@echo off
cd /d $ProjectPath
docker-compose -f docker-compose.prod.yml --env-file .env.production up -d
"@

$StartScriptPath = "$ProjectPath\scripts\start-service.bat"
$StartScript | Out-File -FilePath $StartScriptPath -Encoding ASCII

# 创建服务停止脚本
$StopScript = @"
@echo off
cd /d $ProjectPath
docker-compose -f docker-compose.prod.yml down
"@

$StopScriptPath = "$ProjectPath\scripts\stop-service.bat"
$StopScript | Out-File -FilePath $StopScriptPath -Encoding ASCII

Write-Host "📝 已创建启动/停止脚本" -ForegroundColor Green

# 使用 NSSM 创建服务（推荐方法）
Write-Host "`n📦 请安装 NSSM (Non-Sucking Service Manager):" -ForegroundColor Yellow
Write-Host "1. 下载: https://nssm.cc/download" -ForegroundColor White
Write-Host "2. 解压到: C:\nssm" -ForegroundColor White
Write-Host "3. 运行以下命令安装服务:" -ForegroundColor White
Write-Host ""
Write-Host "nssm install $ServiceName $StartScriptPath" -ForegroundColor Cyan
Write-Host "nssm set $ServiceName AppStopMethodConsole 20000" -ForegroundColor Cyan
Write-Host "nssm set $ServiceName AppStopMethodWindow 2000" -ForegroundColor Cyan
Write-Host "nssm set $ServiceName AppExit Default Exit" -ForegroundColor Cyan
Write-Host "nssm set $ServiceName DisplayName `"$DisplayName`"" -ForegroundColor Cyan
Write-Host "nssm set $ServiceName Description `"$Description`"" -ForegroundColor Cyan
Write-Host "nssm set $ServiceName Start SERVICE_AUTO_START" -ForegroundColor Cyan
Write-Host "nssm start $ServiceName" -ForegroundColor Cyan
Write-Host ""

# 或使用 Windows 任务计划程序（备选方案）
Write-Host "`n📅 或使用 Windows 任务计划程序:" -ForegroundColor Yellow
Write-Host "1. 打开任务计划程序 (taskschd.msc)" -ForegroundColor White
Write-Host "2. 创建基本任务" -ForegroundColor White
Write-Host "3. 触发器: 计算机启动时" -ForegroundColor White
Write-Host "4. 操作: 启动程序 -> $StartScriptPath" -ForegroundColor White
Write-Host "5. 延迟启动: 30 秒（等待 Docker Desktop 启动）" -ForegroundColor White

Write-Host "`n✅ 脚本已生成！请选择一种方式安装服务。" -ForegroundColor Green
