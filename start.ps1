# 🚀 AlustarsCRM 快速启动脚本

param(
    [switch]$Build,      # 重新构建镜像
    [switch]$WithTunnel, # 启用 cloudflared 隧道
    [switch]$Logs        # 显示日志
)

$ProjectPath = $PSScriptRoot
cd $ProjectPath

Write-Host "🚀 AlustarsCRM Docker 启动脚本" -ForegroundColor Cyan
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray

# 检查 Docker 是否运行
try {
    docker ps | Out-Null
    Write-Host "✅ Docker 正在运行" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker 未运行，请先启动 Docker Desktop" -ForegroundColor Red
    exit 1
}

# 检查环境变量文件
if (-not (Test-Path ".env.production")) {
    Write-Host "⚠️  未找到 .env.production 文件" -ForegroundColor Yellow
    Write-Host "📝 请先配置生产环境变量" -ForegroundColor Yellow
    exit 1
}

# 构建选项
$ComposeFile = "docker-compose.prod.yml"
$EnvFile = ".env.production"
$ComposeCommand = "docker-compose -f $ComposeFile --env-file $EnvFile"

# 构建镜像
if ($Build) {
    Write-Host "`n🔨 构建 Docker 镜像..." -ForegroundColor Yellow
    Invoke-Expression "$ComposeCommand build"
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ 构建失败" -ForegroundColor Red
        exit 1
    }
    Write-Host "✅ 构建完成" -ForegroundColor Green
}

# 启动服务
Write-Host "`n🚀 启动服务..." -ForegroundColor Yellow

if ($WithTunnel) {
    Write-Host "🌐 启用 Cloudflared 隧道" -ForegroundColor Cyan
    Invoke-Expression "$ComposeCommand --profile with-tunnel up -d"
} else {
    Invoke-Expression "$ComposeCommand up -d"
}

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ 启动失败" -ForegroundColor Red
    exit 1
}

# 等待服务启动
Write-Host "`n⏳ 等待服务启动..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

# 检查服务状态
Write-Host "`n📊 服务状态:" -ForegroundColor Cyan
Invoke-Expression "$ComposeCommand ps"

# 显示访问地址
Write-Host "`n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Gray
Write-Host "✅ 服务启动完成！" -ForegroundColor Green
Write-Host "`n📋 访问地址:" -ForegroundColor Cyan
Write-Host "  💼 CRM 系统:        http://192.168.0.100:3000" -ForegroundColor White
Write-Host "  🔌 Supabase API:    http://192.168.0.100:54321" -ForegroundColor White
Write-Host "  🎨 Supabase Studio: http://192.168.0.100:54323" -ForegroundColor White
Write-Host "  🗄️  PostgreSQL:      192.168.0.100:54322" -ForegroundColor White

if ($WithTunnel) {
    Write-Host "`n  🌐 外网访问:" -ForegroundColor Cyan
    Write-Host "     https://alustarscrm.site" -ForegroundColor White
    Write-Host "     https://db.alustarscrm.site" -ForegroundColor White
}

Write-Host "`n📝 常用命令:" -ForegroundColor Cyan
Write-Host "  查看日志:  .\start.ps1 -Logs" -ForegroundColor Gray
Write-Host "  停止服务:  docker-compose -f docker-compose.prod.yml down" -ForegroundColor Gray
Write-Host "  重启服务:  docker-compose -f docker-compose.prod.yml restart" -ForegroundColor Gray
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`n" -ForegroundColor Gray

# 显示日志
if ($Logs) {
    Write-Host "📝 实时日志 (Ctrl+C 退出):" -ForegroundColor Yellow
    Invoke-Expression "$ComposeCommand logs -f"
}
