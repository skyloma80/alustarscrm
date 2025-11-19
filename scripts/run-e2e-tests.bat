@echo off
echo ========================================
echo  智能报价系统 - 自动化测试
echo ========================================
echo.

:: 检查开发服务器是否运行
echo 正在检查开发服务器...
curl -s http://localhost:3000 >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ 开发服务器未运行！
    echo.
    echo 请先启动开发服务器：
    echo    npm run dev
    echo.
    pause
    exit /b 1
)

echo ✅ 开发服务器正在运行
echo.
echo 开始运行自动化测试...
echo ========================================
echo.

:: 运行测试
node tests\e2e\quotation-system.test.js

:: 保存退出码
set TEST_EXIT_CODE=%errorlevel%

echo.
echo ========================================
if %TEST_EXIT_CODE% equ 0 (
    echo ✅ 所有测试通过！
) else (
    echo ❌ 部分测试失败，请查看上方日志
)
echo ========================================
echo.
echo 截图保存位置: tests\screenshots\
echo.

pause
exit /b %TEST_EXIT_CODE%
