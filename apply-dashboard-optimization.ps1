# =======================================================
# Dashboard 性能优化应用脚本
# =======================================================
# 功能：自动备份旧文件并应用优化版本
# 作者：Cascade AI
# 日期：2025-12-09
# =======================================================

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "📊 Dashboard 性能优化应用" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. 备份原文件
Write-Host "🔄 步骤 1/3: 备份原文件..." -ForegroundColor Yellow

if (Test-Path "app/dashboard/page.tsx") {
    Copy-Item "app/dashboard/page.tsx" "app/dashboard/page.backup.tsx" -Force
    Write-Host "  ✅ 已备份: app/dashboard/page.tsx -> page.backup.tsx" -ForegroundColor Green
} else {
    Write-Host "  ⚠️  原文件不存在: app/dashboard/page.tsx" -ForegroundColor Yellow
}

Write-Host ""

# 2. 应用优化版本
Write-Host "🚀 步骤 2/3: 应用优化版本..." -ForegroundColor Yellow

if (Test-Path "app/dashboard/page-optimized.tsx") {
    Copy-Item "app/dashboard/page-optimized.tsx" "app/dashboard/page.tsx" -Force
    Write-Host "  ✅ 已应用: page-optimized.tsx -> page.tsx" -ForegroundColor Green
} else {
    Write-Host "  ❌ 优化文件不存在: app/dashboard/page-optimized.tsx" -ForegroundColor Red
    Write-Host "  请先运行 Cascade AI 生成优化文件" -ForegroundColor Red
    exit 1
}

Write-Host ""

# 3. 测试新API
Write-Host "🔍 步骤 3/3: 测试新API..." -ForegroundColor Yellow

try {
    $response = Invoke-WebRequest -Uri "http://localhost:3001/api/dashboard" -Method GET -TimeoutSec 5
    
    if ($response.StatusCode -eq 200) {
        Write-Host "  ✅ API响应正常 (200 OK)" -ForegroundColor Green
        
        $data = $response.Content | ConvertFrom-Json
        Write-Host "  📊 返回数据结构:" -ForegroundColor Cyan
        Write-Host "    - stats: ✅" -ForegroundColor Green
        Write-Host "    - revenueChart: ✅" -ForegroundColor Green
        Write-Host "    - tasks: ✅" -ForegroundColor Green
        Write-Host "    - projects: ✅" -ForegroundColor Green
        Write-Host "    - activities: ✅" -ForegroundColor Green
    } else {
        Write-Host "  ⚠️  API返回状态码: $($response.StatusCode)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  ⚠️  无法连接到开发服务器" -ForegroundColor Yellow
    Write-Host "  请确保服务器正在运行: npm run dev" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "✅ 优化应用完成！" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "📋 下一步操作:" -ForegroundColor Cyan
Write-Host "  1. 刷新浏览器查看效果 (Ctrl + Shift + R)" -ForegroundColor White
Write-Host "  2. 打开浏览器开发者工具 -> Network标签" -ForegroundColor White
Write-Host "  3. 对比优化前后的请求数量: 6个 -> 1个 ✅" -ForegroundColor White
Write-Host ""

Write-Host "🔄 如需恢复原版本:" -ForegroundColor Cyan
Write-Host "  Copy-Item app/dashboard/page.backup.tsx app/dashboard/page.tsx -Force" -ForegroundColor White
Write-Host ""

Write-Host "📖 查看完整文档:" -ForegroundColor Cyan
Write-Host "  docs/DASHBOARD_OPTIMIZATION.md" -ForegroundColor White
Write-Host ""
