@echo off
echo ========================================
echo  迁移到新RFQ表结构
echo ========================================
echo.

:: 检查Supabase是否运行
echo 正在检查Supabase状态...
supabase status >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Supabase未运行！
    echo.
    echo 请先启动Supabase：
    echo    supabase start
    echo.
    pause
    exit /b 1
)

echo ✅ Supabase正在运行
echo.
echo ========================================
echo 开始运行迁移...
echo ========================================
echo.

:: 1. 创建新的RFQ表结构
echo [1/2] 创建新的RFQ表结构...
supabase db execute --file supabase/migrations/23_create_new_rfq_structure.sql
if %errorlevel% equ 0 (
    echo ✅ 新RFQ表结构创建成功
) else (
    echo ❌ 新RFQ表结构创建失败
    pause
    exit /b 1
)
echo.

:: 2. 更新rfq_quotations表
echo [2/2] 更新rfq_quotations表...
supabase db execute --file supabase/migrations/24_update_rfq_quotations_for_new_structure.sql
if %errorlevel% equ 0 (
    echo ✅ rfq_quotations表更新成功
) else (
    echo ❌ rfq_quotations表更新失败
    pause
    exit /b 1
)
echo.

echo ========================================
echo 📊 迁移完成！
echo ========================================
echo.
echo ✅ 新表结构已创建:
echo    - rfqs (RFQ主表)
echo    - rfq_items (RFQ产品项)
echo    - rfq_quotations.rfq_new_id (新外键)
echo.
echo 📋 下一步:
echo    1. 需要手动将现有数据迁移到新表
echo    2. 或者使用测试种子数据: npm run seed:test
echo    3. 更新前端代码以使用新表结构
echo.
echo ⚠️  注意事项:
echo    - 旧表 rfq_records 仍然存在，可以保留作为备份
echo    - rfq_quotations 表同时支持新旧RFQ表引用
echo    - 需要逐步迁移现有的RFQ数据
echo.
pause
