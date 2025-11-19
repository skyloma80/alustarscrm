@echo off
echo ========================================================
echo 迁移到新的RFQ系统
echo ========================================================
echo.
echo 本脚本将执行以下操作：
echo 1. 修复 rfq_product_selections 表结构
echo 2. 删除旧的 RFQ 表（rfq_records, rfq_supplier_records）
echo 3. 统一使用新的 RFQ 表（rfqs, rfq_items, rfq_quotations）
echo.
echo ⚠️  警告：此操作将删除旧表的所有数据！
echo.
pause

echo.
echo ========================================================
echo 步骤 1/2: 修复 rfq_product_selections 表
echo ========================================================
echo.

set MIGRATION_FILE_1=..\supabase\migrations\24_fix_rfq_product_selections.sql

if not exist "%MIGRATION_FILE_1%" (
    echo ❌ 错误：找不到迁移文件 %MIGRATION_FILE_1%
    pause
    exit /b 1
)

echo 执行迁移文件 24...
$env:PGPASSWORD = "postgres"
psql -h localhost -p 54322 -U postgres -d postgres -f "%MIGRATION_FILE_1%"

if errorlevel 1 goto migration_error

echo ✅ 步骤 1 完成
echo.

echo ========================================================
echo 步骤 2/2: 删除旧表并统一使用新表
echo ========================================================
echo.

set MIGRATION_FILE_2=..\supabase\migrations\25_remove_old_rfq_tables.sql

if not exist "%MIGRATION_FILE_2%" (
    echo ❌ 错误：找不到迁移文件 %MIGRATION_FILE_2%
    pause
    exit /b 1
)

echo 执行迁移文件 25...
psql -h localhost -p 54322 -U postgres -d postgres -f "%MIGRATION_FILE_2%"

if errorlevel 1 goto migration_error

echo ✅ 步骤 2 完成
echo.

echo ========================================================
echo ✅ 迁移完成！
echo ========================================================
echo.
echo 已完成的修改：
echo.
echo 【删除的旧表】
echo   - rfq_records
echo   - rfq_supplier_records
echo.
echo 【新的RFQ系统】
echo   - rfqs (主表)
echo   - rfq_items (产品明细)
echo   - rfq_quotations (供应商报价)
echo   - rfq_quotation_items (报价明细)
echo.
echo 【修复的表】
echo   - rfq_product_selections
echo     * 添加 rfq_item_id 字段
echo     * product_id 改为可空
echo     * 外键引用新的 rfqs 表
echo.
echo 【更新的功能】
echo   - 触发器：sync_cost_from_rfq_selection
echo   - 业务函数：has_quotations, get_rfq_quotation_summary, get_rfq_price_stats
echo   - RLS策略：rfq_quotations 表权限
echo.
pause
exit /b 0

:migration_error
echo.
echo ========================================================
echo ❌ 迁移执行失败
echo ========================================================
echo.
echo 请检查上述错误信息
echo.
echo 可能的原因：
echo 1. 数据库连接失败
echo 2. 旧表中仍有数据引用
echo 3. 权限不足
echo.
pause
exit /b 1
