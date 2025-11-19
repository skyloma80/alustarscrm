@echo off
echo ========================================
echo  导入测试数据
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
echo 开始导入种子数据...
echo ========================================
echo.

:: 1. 产品数据
echo [1/2] 导入产品数据...
supabase db execute --file supabase/seeds/04_products_data.sql
if %errorlevel% equ 0 (
    echo ✅ 产品数据导入成功
) else (
    echo ❌ 产品数据导入失败
)
echo.

:: 2. RFQ测试数据
echo [2/2] 导入RFQ测试数据...
supabase db execute --file supabase/seeds/11_rfq_test_data.sql
if %errorlevel% equ 0 (
    echo ✅ RFQ测试数据导入成功
) else (
    echo ❌ RFQ测试数据导入失败
)
echo.

echo ========================================
echo 📊 数据导入完成！
echo ========================================
echo.
echo 📋 已导入的数据:
echo    ✅ 产品数据 (6个产品)
echo    ✅ RFQ测试数据 (1个RFQ，3个报价)
echo.
echo 🧪 测试用途:
echo    1. AI智能分析测试
echo    2. 混合采购推荐测试
echo    3. 报价草稿自动保存测试
echo    4. E2E自动化测试
echo.
echo 🚀 开始测试:
echo    访问: http://localhost:3000/rfqs
echo    查找: RFQ-TEST-2024-001
echo    点击: 比价分析 / Comparison
echo    运行: AI智能分析
echo.
echo 或运行E2E测试:
echo    npm run test:e2e
echo.
pause
