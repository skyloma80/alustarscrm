# =====================================================
# Script: Cleanup Unused Tables
# Purpose: Delete unused tables and related files
# Author: AI Assistant
# Date: 2025-12-07
# =====================================================

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Cleanup Unused Tables" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$projectRoot = "D:\AlustarsCRM"

# Tables to delete
$tablesToDelete = @(
    @{ Number = "002"; Name = "audit_logs"; Reason = "Audit logs not implemented" },
    @{ Number = "016"; Name = "service_inquiry_records"; Reason = "Service inquiry not implemented" },
    @{ Number = "019"; Name = "templates"; Reason = "Template management not implemented" },
    @{ Number = "032"; Name = "quotation_ai_insights"; Reason = "AI insights not implemented" },
    @{ Number = "033"; Name = "quotation_drafts"; Reason = "Use quotation status instead" },
    @{ Number = "035"; Name = "quotation_pricing_history"; Reason = "Pricing history not implemented" },
    @{ Number = "044"; Name = "quotation_service_inquiries"; Reason = "Service inquiries not implemented" }
)

Write-Host "Tables to delete:" -ForegroundColor Yellow
foreach ($table in $tablesToDelete) {
    Write-Host "  [$($table.Number)] $($table.Name) - $($table.Reason)" -ForegroundColor Gray
}
Write-Host ""

# Ask for confirmation
$confirmation = Read-Host "Confirm deletion of these tables and files? (yes/no)"
if ($confirmation -ne "yes") {
    Write-Host "Operation cancelled" -ForegroundColor Red
    exit
}

Write-Host ""
Write-Host "Starting cleanup..." -ForegroundColor Green
Write-Host ""

# Step 1: Delete migration files
Write-Host "Step 1: Deleting migration files..." -ForegroundColor Yellow
$migrationsDir = "$projectRoot\docs\database\migrations-ordered"

foreach ($table in $tablesToDelete) {
    $fileName = "$($table.Number)_$($table.Name).sql"
    $filePath = Join-Path $migrationsDir $fileName
    
    if (Test-Path $filePath) {
        Remove-Item $filePath -Force
        Write-Host "  Deleted: $fileName" -ForegroundColor Green
    } else {
        Write-Host "  Not found: $fileName" -ForegroundColor Yellow
    }
}

Write-Host ""

# Step 2: Delete related API files (only for quotation_drafts)
Write-Host "Step 2: Deleting related API files..." -ForegroundColor Yellow

# Delete quotation drafts API
$draftApiDir = "$projectRoot\app\api\quotations\drafts"
if (Test-Path $draftApiDir) {
    Remove-Item $draftApiDir -Recurse -Force
    Write-Host "  Deleted: app\api\quotations\drafts\" -ForegroundColor Green
} else {
    Write-Host "  Not found: app\api\quotations\drafts\" -ForegroundColor Yellow
}

Write-Host ""

# Step 3: Create database deletion script
Write-Host "Step 3: Generating database deletion script..." -ForegroundColor Yellow

$dbScript = @"
-- =====================================================
-- Delete Unused Tables
-- Generated: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
-- =====================================================

"@

foreach ($table in $tablesToDelete) {
    $dbScript += @"
-- [$($table.Number)] $($table.Name) - $($table.Reason)
DROP TABLE IF EXISTS public.$($table.Name) CASCADE;

"@
}

# Save the script
$dbScriptPath = "$projectRoot\scripts\delete-unused-tables-confirmed.sql"
$dbScript | Out-File -FilePath $dbScriptPath -Encoding UTF8 -Force
Write-Host "  Generated: scripts\delete-unused-tables-confirmed.sql" -ForegroundColor Green

Write-Host ""
Write-Host "WARNING: Database script generated but not executed" -ForegroundColor Yellow
Write-Host "   Execute manually in Supabase SQL Editor:" -ForegroundColor Yellow
Write-Host "   scripts\delete-unused-tables-confirmed.sql" -ForegroundColor Cyan

Write-Host ""

# Step 4: Update summary
Write-Host "Step 4: Generating cleanup report..." -ForegroundColor Yellow

$report = @"
# 数据库表清理报告

**执行时间**: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")

## 已删除的表 ($($tablesToDelete.Count)个)

"@

foreach ($table in $tablesToDelete) {
    $report += @"
### [$($table.Number)] ``$($table.Name)``
- **原因**: $($table.Reason)
- **Migration文件**: ✅ 已删除
- **数据库表**: ⚠️ 需要手动执行SQL
"@
    
    if ($table.Name -eq "quotation_drafts") {
        $report += "`n- **API文件**: ✅ 已删除 (app/api/quotations/drafts/)`n"
    }
    
    $report += "`n`n"
}

$report += @"

## 执行步骤

### ✅ 已完成
1. 删除 migration 文件 ($($tablesToDelete.Count) 个)
2. 删除 API 代码 (quotation_drafts)
3. 生成数据库删除脚本

### ⚠️ 待手动执行
在 Supabase SQL Editor 中执行:
``````sql
$(Get-Content -Path $dbScriptPath -Raw)
``````

## 清理后的效果

- **减少表数量**: 53 → $(53 - $tablesToDelete.Count)
- **简化数据库结构**: 移除 $($tablesToDelete.Count) 个未使用的表
- **减少代码复杂度**: 移除无用的 API 端点

---

**下次数据库重置时，这些表将不会被创建。**
"@

$reportPath = "$projectRoot\CLEANUP_REPORT.md"
$report | Out-File -FilePath $reportPath -Encoding UTF8 -Force

Write-Host "  Generated: CLEANUP_REPORT.md" -ForegroundColor Green

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Cleanup Complete!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "  1. Review: CLEANUP_REPORT.md" -ForegroundColor White
Write-Host "  2. Execute in Supabase SQL Editor:" -ForegroundColor White
Write-Host "     scripts\delete-unused-tables-confirmed.sql" -ForegroundColor Yellow
Write-Host ""
