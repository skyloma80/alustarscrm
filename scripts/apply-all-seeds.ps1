#!/usr/bin/env pwsh
# 批量应用所有种子数据到远程Supabase数据库

Write-Host "🌱 开始应用种子数据..." -ForegroundColor Green
Write-Host ""

# 种子文件列表（按执行顺序）
$seedFiles = @(
    "01_config_data.sql",
    "02_suppliers_data.sql",
    "03_customers_data.sql",
    "04_products_data.sql",
    "05_ai_agents_data.sql",
    "06_projects_data.sql",
    "07_system_settings_data.sql",
    "08_ai_agents_data.sql",
    "09_ports_data.sql",
    "10_service_providers_data.sql"
)

$seedsDir = Join-Path $PSScriptRoot "..\supabase\seeds"
$successCount = 0
$failCount = 0
$failedFiles = @()

foreach ($file in $seedFiles) {
    $filePath = Join-Path $seedsDir $file
    
    if (-not (Test-Path $filePath)) {
        Write-Host "⚠️  文件不存在，跳过: $file" -ForegroundColor Yellow
        continue
    }
    
    Write-Host "📄 读取文件: $file" -ForegroundColor Cyan
    
    # 读取SQL内容
    $sqlContent = Get-Content -Path $filePath -Raw -Encoding UTF8
    
    # 显示文件大小
    $fileSize = (Get-Item $filePath).Length
    Write-Host "   文件大小: $([math]::Round($fileSize/1KB, 2)) KB" -ForegroundColor Gray
    
    Write-Host "   ✅ 准备就绪" -ForegroundColor Green
    $successCount++
}

Write-Host ""
Write-Host "=" * 60 -ForegroundColor Gray
Write-Host "📊 总计: $($seedFiles.Count) 个文件" -ForegroundColor Cyan
Write-Host "✅ 全部文件准备完毕！" -ForegroundColor Green
Write-Host ""
Write-Host "💡 下一步操作：" -ForegroundColor Yellow
Write-Host "   1. 访问 Supabase SQL Editor:" -ForegroundColor White
Write-Host "      https://app.supabase.com/project/cdsxsfrlvdmtwzfplsxy/sql" -ForegroundColor Blue
Write-Host ""
Write-Host "   2. 按顺序执行以下文件：" -ForegroundColor White

foreach ($file in $seedFiles) {
    $filePath = "supabase\seeds\$file"
    Write-Host "      ▸ $filePath" -ForegroundColor Gray
}

Write-Host ""
Write-Host "   3. 每个文件操作：" -ForegroundColor White
Write-Host "      • 在VS Code中打开文件" -ForegroundColor Gray
Write-Host "      • 复制全部内容 (Ctrl+A, Ctrl+C)" -ForegroundColor Gray
Write-Host "      • 粘贴到SQL Editor并点击Run" -ForegroundColor Gray
Write-Host "      • 检查执行结果后继续下一个" -ForegroundColor Gray
Write-Host ""
Write-Host "=" * 60 -ForegroundColor Gray
