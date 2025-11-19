@echo off
echo ========================================================
echo 清理旧RFQ表代码
echo ========================================================
echo.
echo 本脚本将自动替换代码中的旧表名：
echo   - rfq_records → rfqs
echo   - rfq_supplier_records → rfq_suppliers
echo.
echo ⚠️  警告：此操作将修改代码文件！
echo 建议先提交或备份当前代码。
echo.
pause

echo.
echo 执行清理脚本...
echo.

powershell -ExecutionPolicy Bypass -File "%~dp0cleanup-old-rfq-tables.ps1"

if errorlevel 1 (
    echo.
    echo ❌ 清理脚本执行失败
    pause
    exit /b 1
)

echo.
echo ✅ 清理完成
pause
