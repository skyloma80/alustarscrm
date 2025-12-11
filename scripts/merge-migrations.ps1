# ======================================
# 📦 合并所有迁移文件为单个 SQL
# ======================================
# 用于在 Supabase Dashboard 一次性执行

$migrationsPath = ".\supabase\migrations"
$outputFile = ".\supabase\merged-migrations.sql"

Write-Host "🔨 合并迁移文件..." -ForegroundColor Cyan
Write-Host ""

# 清空输出文件
"-- ==========================================" | Out-File -FilePath $outputFile -Encoding UTF8
"-- 🚀 AlustarsCRM 数据库迁移" | Out-File -FilePath $outputFile -Encoding UTF8 -Append
"-- 项目ID: bqdihfhjqjfvmzbhkvub" | Out-File -FilePath $outputFile -Encoding UTF8 -Append
"-- 生成时间: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" | Out-File -FilePath $outputFile -Encoding UTF8 -Append
"-- ==========================================" | Out-File -FilePath $outputFile -Encoding UTF8 -Append
"" | Out-File -FilePath $outputFile -Encoding UTF8 -Append

# 获取所有 SQL 文件（排除 README）
$migrationFiles = Get-ChildItem -Path $migrationsPath -Filter "*.sql" | 
                  Where-Object { $_.Name -notlike "README*" } |
                  Sort-Object Name

Write-Host "找到 $($migrationFiles.Count) 个迁移文件:" -ForegroundColor Green
Write-Host ""

$count = 1
foreach ($file in $migrationFiles) {
    Write-Host "  [$count/$($migrationFiles.Count)] $($file.Name)" -ForegroundColor Gray
    
    # 添加文件分隔符
    "" | Out-File -FilePath $outputFile -Encoding UTF8 -Append
    "-- ==========================================" | Out-File -FilePath $outputFile -Encoding UTF8 -Append
    "-- 文件 $count/$($migrationFiles.Count): $($file.Name)" | Out-File -FilePath $outputFile -Encoding UTF8 -Append
    "-- ==========================================" | Out-File -FilePath $outputFile -Encoding UTF8 -Append
    "" | Out-File -FilePath $outputFile -Encoding UTF8 -Append
    
    # 添加文件内容
    Get-Content $file.FullName -Encoding UTF8 | Out-File -FilePath $outputFile -Encoding UTF8 -Append
    
    $count++
}

Write-Host ""
Write-Host "✅ 合并完成！" -ForegroundColor Green
Write-Host ""
Write-Host "📄 输出文件: $outputFile" -ForegroundColor Cyan
Write-Host ""
Write-Host "📋 下一步:" -ForegroundColor Yellow
Write-Host "  1. 打开 Supabase SQL Editor:" -ForegroundColor Gray
Write-Host "     https://supabase.com/dashboard/project/bqdihfhjqjfvmzbhkvub/sql/new" -ForegroundColor White
Write-Host ""
Write-Host "  2. 复制 $outputFile 的全部内容" -ForegroundColor Gray
Write-Host ""
Write-Host "  3. 粘贴到 SQL Editor 并点击 'Run'" -ForegroundColor Gray
Write-Host ""
Write-Host "⚠️  提示: 如果文件太大，可以分批执行（每次10-20个文件）" -ForegroundColor Yellow
Write-Host ""

# 打开输出文件
Write-Host "🚀 自动打开合并后的 SQL 文件..." -ForegroundColor Cyan
Start-Process notepad $outputFile
