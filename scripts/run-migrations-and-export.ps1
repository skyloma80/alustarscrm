# 在本地运行迁移并导出干净建表语句

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "本地迁移执行与架构导出" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 步骤1：检查 Supabase 状态
Write-Host "📍 步骤 1/5: 检查 Supabase 状态..." -ForegroundColor Yellow
$status = supabase status 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Supabase 未运行" -ForegroundColor Red
    Write-Host ""
    Write-Host "🚀 正在启动 Supabase..." -ForegroundColor Yellow
    supabase start
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ 启动失败" -ForegroundColor Red
        exit 1
    }
}
Write-Host "✅ Supabase 正在运行" -ForegroundColor Green
Write-Host ""

# 步骤2：重置数据库并应用所有迁移
Write-Host "📍 步骤 2/5: 重置数据库并应用迁移..." -ForegroundColor Yellow
Write-Host "⚠️  这会清空所有数据并重新应用迁移" -ForegroundColor Yellow
Write-Host ""
$confirm = Read-Host "是否继续? (Y/N)"
if ($confirm -ne "Y" -and $confirm -ne "y") {
    Write-Host "❌ 已取消" -ForegroundColor Red
    exit 0
}

Write-Host ""
Write-Host "🔄 执行 supabase db reset..." -ForegroundColor Yellow
supabase db reset
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ 数据库重置失败" -ForegroundColor Red
    exit 1
}
Write-Host "✅ 迁移应用成功" -ForegroundColor Green
Write-Host ""

# 步骤3：查看迁移列表
Write-Host "📍 步骤 3/5: 查看已应用的迁移..." -ForegroundColor Yellow
supabase migration list --local
Write-Host ""

# 步骤4：使用 pg_dump 导出架构
Write-Host "📍 步骤 4/5: 导出数据库架构..." -ForegroundColor Yellow

$outputPath = "supabase\complete_schema_local.sql"
$dbUrl = "postgresql://postgres:postgres@127.0.0.1:54422/postgres"

Write-Host "🔍 连接到: $dbUrl" -ForegroundColor Cyan

# 检查 pg_dump 是否可用
$pgDumpExists = Get-Command pg_dump -ErrorAction SilentlyContinue
if (-not $pgDumpExists) {
    Write-Host "⚠️  pg_dump 未找到，尝试使用 Supabase CLI..." -ForegroundColor Yellow
    
    # 使用 supabase db dump
    Write-Host "🚀 执行 supabase db dump..." -ForegroundColor Yellow
    supabase db dump -f $outputPath --local --data-only=false
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ 导出失败" -ForegroundColor Red
        Write-Host ""
        Write-Host "💡 替代方案: 使用 Supabase Studio" -ForegroundColor Yellow
        Write-Host "   1. 访问 http://127.0.0.1:54423" -ForegroundColor White
        Write-Host "   2. SQL Editor -> 右上角 -> Export SQL" -ForegroundColor White
        exit 1
    }
} else {
    Write-Host "✅ 找到 pg_dump" -ForegroundColor Green
    
    # 使用 pg_dump 导出
    $pgDumpCmd = "pg_dump `"$dbUrl`" --schema=public --schema-only --no-owner --no-privileges --clean --if-exists"
    Write-Host "🚀 执行导出..." -ForegroundColor Yellow
    
    $output = Invoke-Expression $pgDumpCmd
    
    # 清理输出
    $cleanedSQL = $output -join "`n"
    $cleanedSQL = $cleanedSQL -replace "(?m)^--.*$", ""
    $cleanedSQL = $cleanedSQL -replace "(?m)^SET .*$", ""
    $cleanedSQL = $cleanedSQL -replace "(?m)^\s*$", ""
    $cleanedSQL = $cleanedSQL -replace "`n`n`n+", "`n`n"
    $cleanedSQL = $cleanedSQL.Trim()
    
    # 添加文件头
    $header = @"
-- ==================== WedoCRM 完整数据库架构 ====================
-- 从本地 Supabase 导出
-- 生成时间: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
-- 包含所有迁移的累积结果
-- 这是一个纯净的建表 SQL，不包含 ALTER 操作
-- =====================================================================

"@
    
    $finalSQL = $header + $cleanedSQL
    
    # 保存到文件
    Set-Content -Path $outputPath -Value $finalSQL -Encoding UTF8
}

Write-Host "✅ 架构导出成功" -ForegroundColor Green
Write-Host ""

# 步骤5：显示结果
Write-Host "📍 步骤 5/5: 导出完成!" -ForegroundColor Yellow
if (Test-Path $outputPath) {
    $fileSize = (Get-Item $outputPath).Length
    $fileSizeKB = [math]::Round($fileSize / 1024, 2)
    $lineCount = (Get-Content $outputPath).Count
    
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "✅ 导出成功!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "📁 文件位置: $outputPath" -ForegroundColor Cyan
    Write-Host "📊 文件大小: $fileSizeKB KB" -ForegroundColor Cyan
    Write-Host "📄 总行数: $lineCount" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "💡 这个文件包含所有迁移应用后的最终表结构" -ForegroundColor Yellow
    Write-Host "💡 可用于新环境的数据库初始化" -ForegroundColor Yellow
}

Write-Host ""
pause
