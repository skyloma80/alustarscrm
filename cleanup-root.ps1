# 根目录清理脚本
# 用途：整理根目录，移动文档和脚本到对应目录

Write-Host "🧹 开始清理根目录..." -ForegroundColor Cyan

# 1. 创建目标目录
Write-Host "`n📁 创建目录结构..." -ForegroundColor Yellow
$directories = @(
    "docs\history",
    "scripts\debug",
    "tools\cloudflare"
)

foreach ($dir in $directories) {
    if (!(Test-Path $dir)) {
        New-Item -ItemType Directory -Force -Path $dir | Out-Null
        Write-Host "  ✅ 创建: $dir" -ForegroundColor Green
    } else {
        Write-Host "  ℹ️  已存在: $dir" -ForegroundColor Gray
    }
}

# 2. 移动开发文档
Write-Host "`n📄 移动开发文档到 docs\history\..." -ForegroundColor Yellow

$devDocs = @(
    "BUILD_SUCCESS.md",
    "CLEANUP_CUSTOMS_DOCUMENTS.md",
    "CLEANUP_REPORT.md",
    "COMPARISON_QUOTATION_PDF_VS_RECEIPT.md",
    "DATABASE_ERROR_FIX_GUIDE.md",
    "DOCUMENT_INTEGRATION_WITH_PO.md",
    "FIX_404_ERROR.md",
    "FIX_FILES_CATEGORY.md",
    "FIX_PO_CLICK_ISSUE.md",
    "IMPLEMENTATION_COMPLETE.md",
    "MIGRATION_RENUMBER_PLAN.md",
    "MIGRATION_TO_CONSTANTS_COMPLETE.md",
    "NEXTJS15_PARAMS_FIX.md",
    "PARAMS_FIX_COMPLETE.md",
    "PAYMENT_RECEIPT_UPLOAD.md",
    "PORTS_REFACTORING_PLAN.md",
    "PURCHASE_ORDER_DETAIL_ENHANCEMENT.md",
    "PURCHASE_ORDER_PAYMENT_IMPLEMENTATION_COMPLETE.md",
    "PURCHASE_ORDER_PAYMENT_PROPOSAL.md",
    "PURCHASE_ORDER_TROUBLESHOOTING.md",
    "QUOTATION_TO_ORDER_COST_FIX.md",
    "RECEIPT_FILE_INTEGRATION_COMPLETE.md",
    "RECEIPT_FILE_INTEGRATION_PLAN.md",
    "RECEIPT_UPLOAD_IMPROVEMENT_COMPLETE.md",
    "RECEIPT_VERIFICATION_FIX.md",
    "RECOVERY_GUIDE.md",
    "SESSION_SUMMARY_TASK_INTEGRATION.md",
    "SHIPMENT_CONFIG_MIGRATION.md",
    "SHIPMENT_CONFIG_OPTIMIZATION.md",
    "SHIPMENT_MANAGEMENT_COMPLETE.md",
    "SHIPMENT_PAGE_OPTIMIZATION.md",
    "SHIPMENT_PAGE_OPTIMIZATION_TODO.md",
    "TABLE_USAGE_REPORT.md",
    "TASK_AUTO_GENERATION_INTEGRATION_COMPLETE.md",
    "TASK_AUTO_GENERATION_TEST_GUIDE.md",
    "TASK_MANAGEMENT_IMPLEMENTATION.md",
    "TEST_CHECKLIST.md",
    "UNUSED_TABLES_SUMMARY.md",
    "URGENT_FIX_STEPS.md",
    "URL_OPTIMIZATION_PROPOSAL.md"
)

$movedDocs = 0
foreach ($doc in $devDocs) {
    if (Test-Path $doc) {
        Move-Item -Path $doc -Destination "docs\history\" -Force
        Write-Host "  ✅ 移动: $doc" -ForegroundColor Green
        $movedDocs++
    }
}
Write-Host "  📊 共移动 $movedDocs 个文档" -ForegroundColor Cyan

# 3. 移动 SQL 调试脚本
Write-Host "`n🔧 移动 SQL 脚本到 scripts\debug\..." -ForegroundColor Yellow

$sqlFiles = @(
    "clean_migration_records.sql",
    "debug-currency.sql",
    "debug-query.sql",
    "diagnose_database.sql",
    "fix_smtp_config.sql",
    "fix_smtp_en.sql",
    "quick_verify.sql",
    "verify_config.sql",
    "verify_migration_50.sql",
    "verify_po_features.sql"
)

$movedSql = 0
foreach ($sql in $sqlFiles) {
    if (Test-Path $sql) {
        Move-Item -Path $sql -Destination "scripts\debug\" -Force
        Write-Host "  ✅ 移动: $sql" -ForegroundColor Green
        $movedSql++
    }
}
Write-Host "  📊 共移动 $movedSql 个 SQL 文件" -ForegroundColor Cyan

# 4. 移动 Cloudflare 工具
Write-Host "`n☁️  移动 Cloudflare 工具到 tools\cloudflare\..." -ForegroundColor Yellow

$cfFiles = Get-ChildItem -Path . -Filter "cloudflared*" -File
$movedCf = 0
foreach ($file in $cfFiles) {
    Move-Item -Path $file.FullName -Destination "tools\cloudflare\" -Force
    Write-Host "  ✅ 移动: $($file.Name)" -ForegroundColor Green
    $movedCf++
}
Write-Host "  📊 共移动 $movedCf 个 Cloudflare 文件" -ForegroundColor Cyan

# 5. 删除编译缓存
Write-Host "`n🗑️  删除编译缓存..." -ForegroundColor Yellow

if (Test-Path "tsconfig.tsbuildinfo") {
    Remove-Item -Path "tsconfig.tsbuildinfo" -Force
    Write-Host "  ✅ 删除: tsconfig.tsbuildinfo" -ForegroundColor Green
}

# 6. 创建索引文件
Write-Host "`n📝 创建历史文档索引..." -ForegroundColor Yellow

$indexContent = @"
# 开发历史文档索引

本目录包含项目开发过程中的所有历史记录和修复文档。

## 📂 分类

### 功能实现
- BUILD_SUCCESS.md
- IMPLEMENTATION_COMPLETE.md
- TASK_MANAGEMENT_IMPLEMENTATION.md
- SESSION_SUMMARY_TASK_INTEGRATION.md
- TASK_AUTO_GENERATION_INTEGRATION_COMPLETE.md

### Bug 修复
- FIX_404_ERROR.md
- FIX_FILES_CATEGORY.md
- FIX_PO_CLICK_ISSUE.md
- DATABASE_ERROR_FIX_GUIDE.md
- QUOTATION_TO_ORDER_COST_FIX.md
- RECEIPT_VERIFICATION_FIX.md
- NEXTJS15_PARAMS_FIX.md
- PARAMS_FIX_COMPLETE.md

### 订单管理
- PURCHASE_ORDER_DETAIL_ENHANCEMENT.md
- PURCHASE_ORDER_PAYMENT_IMPLEMENTATION_COMPLETE.md
- PURCHASE_ORDER_PAYMENT_PROPOSAL.md
- PURCHASE_ORDER_TROUBLESHOOTING.md

### 收款和付款
- PAYMENT_RECEIPT_UPLOAD.md
- RECEIPT_FILE_INTEGRATION_COMPLETE.md
- RECEIPT_FILE_INTEGRATION_PLAN.md
- RECEIPT_UPLOAD_IMPROVEMENT_COMPLETE.md

### 发货管理
- SHIPMENT_CONFIG_MIGRATION.md
- SHIPMENT_CONFIG_OPTIMIZATION.md
- SHIPMENT_MANAGEMENT_COMPLETE.md
- SHIPMENT_PAGE_OPTIMIZATION.md
- SHIPMENT_PAGE_OPTIMIZATION_TODO.md

### 数据迁移
- MIGRATION_RENUMBER_PLAN.md
- MIGRATION_TO_CONSTANTS_COMPLETE.md

### 清理和重构
- CLEANUP_CUSTOMS_DOCUMENTS.md
- CLEANUP_REPORT.md
- PORTS_REFACTORING_PLAN.md
- URL_OPTIMIZATION_PROPOSAL.md

### 文档集成
- DOCUMENT_INTEGRATION_WITH_PO.md
- COMPARISON_QUOTATION_PDF_VS_RECEIPT.md

### 测试和故障恢复
- TEST_CHECKLIST.md
- RECOVERY_GUIDE.md
- URGENT_FIX_STEPS.md

### 数据库分析
- TABLE_USAGE_REPORT.md
- UNUSED_TABLES_SUMMARY.md

### 自动化测试
- TASK_AUTO_GENERATION_TEST_GUIDE.md

---

**注意**：这些文档是历史记录，主要用于参考。当前的开发指南请查看 `docs/development/`。
"@

Set-Content -Path "docs\history\README.md" -Value $indexContent -Encoding UTF8
Write-Host "  ✅ 创建: docs\history\README.md" -ForegroundColor Green

# 7. 统计信息
Write-Host "`n📊 清理统计：" -ForegroundColor Cyan
Write-Host "  - 移动文档: $movedDocs 个" -ForegroundColor White
Write-Host "  - 移动SQL: $movedSql 个" -ForegroundColor White
Write-Host "  - 移动工具: $movedCf 个" -ForegroundColor White

# 8. 显示清理后的根目录
Write-Host "`n📂 清理后的根目录文件：" -ForegroundColor Cyan
$rootFiles = Get-ChildItem -Path . -File | Where-Object { 
    $_.Name -notlike ".*" -and 
    $_.Name -ne "cleanup-root.ps1" -and
    $_.Name -ne "CLEANUP_ROOT_DIRECTORY.md"
}
foreach ($file in $rootFiles) {
    Write-Host "  - $($file.Name)" -ForegroundColor Gray
}

Write-Host "`n✅ 清理完成！" -ForegroundColor Green
Write-Host ""
Write-Host "💡 提示：" -ForegroundColor Yellow
Write-Host "  1. 查看历史文档: cd docs\history\" -ForegroundColor White
Write-Host "  2. 查看SQL脚本: cd scripts\debug\" -ForegroundColor White
Write-Host "  3. 如需恢复，可以从 Git 历史恢复" -ForegroundColor White
Write-Host ""
Write-Host "🔧 建议的下一步：" -ForegroundColor Yellow
Write-Host "  git add ." -ForegroundColor White
Write-Host "  git commit -m '清理：整理根目录，移动文档和脚本到对应目录'" -ForegroundColor White
