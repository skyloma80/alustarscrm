# 一键启动所有服务
# 用途: 启动 Next.js + Supabase + Cloudflare Tunnel

Write-Host "`n🚀 AlustarsCRM 服务启动脚本" -ForegroundColor Cyan
Write-Host "================================`n" -ForegroundColor Cyan

$projectDir = "D:\AlustarsCRM"

# 检查项目目录
if (-not (Test-Path $projectDir)) {
    Write-Host "❌ 项目目录不存在: $projectDir" -ForegroundColor Red
    exit
}

# 检查 cloudflared 是否安装
try {
    $cloudflaredVersion = cloudflared --version 2>&1
    Write-Host "✅ Cloudflared: $cloudflaredVersion" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Cloudflared 未安装或不在 PATH 中" -ForegroundColor Yellow
    Write-Host "   下载地址: https://github.com/cloudflare/cloudflared/releases" -ForegroundColor White
}

Write-Host "`n请选择要启动的服务:" -ForegroundColor Cyan
Write-Host "  [1] 仅启动 Next.js (端口 3000)" -ForegroundColor White
Write-Host "  [2] Next.js + Cloudflare Tunnel" -ForegroundColor White
Write-Host "  [3] Next.js + Supabase + Cloudflare Tunnel (全部)" -ForegroundColor White
Write-Host "  [4] 仅启动 Cloudflare Tunnel" -ForegroundColor White
Write-Host "  [0] 取消" -ForegroundColor White

$choice = Read-Host "`n请输入选项 (0-4)"

switch ($choice) {
    "1" {
        Write-Host "`n📦 启动 Next.js..." -ForegroundColor Cyan
        Set-Location $projectDir
        Write-Host "执行命令: yarn dev" -ForegroundColor Yellow
        Write-Host "访问地址: http://localhost:3000" -ForegroundColor Green
        Write-Host "按 Ctrl+C 停止服务`n" -ForegroundColor Yellow
        yarn dev
    }
    
    "2" {
        Write-Host "`n📦 启动 Next.js + Cloudflare Tunnel..." -ForegroundColor Cyan
        
        # 启动 Next.js（在新窗口）
        Write-Host "✅ 在新窗口启动 Next.js..." -ForegroundColor Green
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$projectDir'; Write-Host '🚀 Next.js Dev Server' -ForegroundColor Cyan; yarn dev"
        
        Start-Sleep -Seconds 3
        
        # 启动 Cloudflare Tunnel（当前窗口）
        Write-Host "✅ 启动 Cloudflare Tunnel..." -ForegroundColor Green
        Write-Host "访问地址: https://alustarscrm.site" -ForegroundColor Green
        Write-Host "按 Ctrl+C 停止服务`n" -ForegroundColor Yellow
        cloudflared tunnel run alustars-crm-tunnel
    }
    
    "3" {
        Write-Host "`n📦 启动所有服务..." -ForegroundColor Cyan
        
        # 启动 Supabase（在新窗口）
        Write-Host "✅ 在新窗口启动 Supabase..." -ForegroundColor Green
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$projectDir'; Write-Host '🗄️  Supabase' -ForegroundColor Cyan; supabase start; Write-Host ''; Write-Host 'Supabase Studio: http://localhost:54421' -ForegroundColor Green; Write-Host '按任意键退出...'; Read-Host"
        
        Start-Sleep -Seconds 5
        
        # 启动 Next.js（在新窗口）
        Write-Host "✅ 在新窗口启动 Next.js..." -ForegroundColor Green
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$projectDir'; Write-Host '🚀 Next.js Dev Server' -ForegroundColor Cyan; yarn dev"
        
        Start-Sleep -Seconds 3
        
        # 启动 Cloudflare Tunnel（当前窗口）
        Write-Host "✅ 启动 Cloudflare Tunnel..." -ForegroundColor Green
        Write-Host "`n📍 访问地址:" -ForegroundColor Cyan
        Write-Host "   CRM 系统: https://alustarscrm.site" -ForegroundColor Green
        Write-Host "   数据库管理: https://db.alustarscrm.site" -ForegroundColor Green
        Write-Host "`n按 Ctrl+C 停止 Tunnel 服务`n" -ForegroundColor Yellow
        cloudflared tunnel run alustars-crm-tunnel
    }
    
    "4" {
        Write-Host "`n📦 启动 Cloudflare Tunnel..." -ForegroundColor Cyan
        Write-Host "⚠️  请确保本地服务已启动:" -ForegroundColor Yellow
        Write-Host "   - Next.js: http://localhost:3000" -ForegroundColor White
        Write-Host "   - Supabase: http://localhost:54421" -ForegroundColor White
        Write-Host "`n访问地址: https://alustarscrm.site" -ForegroundColor Green
        Write-Host "按 Ctrl+C 停止服务`n" -ForegroundColor Yellow
        cloudflared tunnel run alustars-crm-tunnel
    }
    
    "0" {
        Write-Host "`n❌ 已取消" -ForegroundColor Yellow
        exit
    }
    
    default {
        Write-Host "`n❌ 无效的选项" -ForegroundColor Red
        exit
    }
}
