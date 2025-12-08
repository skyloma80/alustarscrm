# =====================================================
# 检查所有表的 created_at 和 created_by 字段
# =====================================================

$sqlFiles = Get-ChildItem -Path "d:\AlustarsCRM\docs\database\migrations-ordered\*.sql" | Where-Object { $_.Name -match '^\d{3}_' }

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "检查数据表字段..." -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

$results = @()

foreach ($file in $sqlFiles) {
    $tableName = $file.BaseName
    $content = Get-Content $file.FullName -Raw
    
    # 检查字段
    $hasCreatedAt = $content -match '\bcreated_at\b'
    $hasCreatedBy = $content -match '\bcreated_by\b'
    $hasUpdatedAt = $content -match '\bupdated_at\b'
    
    $result = [PSCustomObject]@{
        TableName = $tableName
        CreatedAt = $hasCreatedAt
        CreatedBy = $hasCreatedBy
        UpdatedAt = $hasUpdatedAt
    }
    
    $results += $result
    
    # 输出结果
    if ($hasCreatedAt -and $hasCreatedBy) {
        Write-Host "$tableName" -ForegroundColor Green -NoNewline
        Write-Host " - ✅ created_at ✅ created_by"
    } elseif ($hasCreatedAt) {
        Write-Host "$tableName" -ForegroundColor Yellow -NoNewline
        Write-Host " - ✅ created_at ❌ created_by"
    } elseif ($hasCreatedBy) {
        Write-Host "$tableName" -ForegroundColor Yellow -NoNewline
        Write-Host " - ❌ created_at ✅ created_by"
    } else {
        Write-Host "$tableName" -ForegroundColor Red -NoNewline
        Write-Host " - ❌ created_at ❌ created_by"
    }
}

Write-Host ""
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "统计汇总" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

$total = $results.Count
$withBoth = ($results | Where-Object { $_.CreatedAt -and $_.CreatedBy }).Count
$withCreatedAt = ($results | Where-Object { $_.CreatedAt }).Count
$withCreatedBy = ($results | Where-Object { $_.CreatedBy }).Count
$withNeither = ($results | Where-Object { -not $_.CreatedAt -and -not $_.CreatedBy }).Count

Write-Host "总表数: $total"
Write-Host "✅ 两个字段都有: $withBoth" -ForegroundColor Green
Write-Host "⚠️ 只有 created_at: $($withCreatedAt - $withBoth)" -ForegroundColor Yellow
Write-Host "⚠️ 只有 created_by: $($withCreatedBy - $withBoth)" -ForegroundColor Yellow
Write-Host "❌ 两个字段都没有: $withNeither" -ForegroundColor Red
Write-Host ""

# 列出缺少字段的表
$missingTables = $results | Where-Object { -not ($_.CreatedAt -and $_.CreatedBy) }
if ($missingTables.Count -gt 0) {
    Write-Host "=========================================" -ForegroundColor Cyan
    Write-Host "需要修复的表:" -ForegroundColor Yellow
    Write-Host "=========================================" -ForegroundColor Cyan
    foreach ($table in $missingTables) {
        $missing = @()
        if (-not $table.CreatedAt) { $missing += "created_at" }
        if (-not $table.CreatedBy) { $missing += "created_by" }
        $missingFields = $missing -join ', '
        Write-Host "$($table.TableName) - 缺少: $missingFields" -ForegroundColor Yellow
    }
}
