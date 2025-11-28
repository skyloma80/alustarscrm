@echo off
REM ============================================
REM 使用 pg_dump 导出干净的数据库结构
REM ============================================

echo 📊 开始从 PostgreSQL 导出数据库结构...
echo.

REM 数据库连接信息
set DB_HOST=aws-0-ap-southeast-1.pooler.supabase.com
set DB_PORT=6543
set DB_NAME=postgres
set DB_USER=postgres.cdsxsfrlvdmtwzfplsxy
set DB_PASSWORD=Wedo@2024

REM 输出文件
set OUTPUT_FILE=supabase\clean_schema_exported.sql

REM 检查 pg_dump 是否存在
where pg_dump >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 错误: 找不到 pg_dump 命令
    echo.
    echo 请安装 PostgreSQL 客户端工具:
    echo 1. 访问: https://www.postgresql.org/download/windows/
    echo 2. 下载并安装 PostgreSQL
    echo 3. 将 PostgreSQL\bin 添加到系统 PATH
    echo.
    echo 或者使用 Supabase Dashboard 手动导出
    pause
    exit /b 1
)

echo ✅ 找到 pg_dump 工具
echo.

REM 设置密码环境变量
set PGPASSWORD=%DB_PASSWORD%

REM 执行导出（仅导出结构，不导出数据）
echo 🔄 正在导出数据库结构...
pg_dump -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% ^
  --schema=public ^
  --schema-only ^
  --no-owner ^
  --no-privileges ^
  --no-comments ^
  --clean ^
  --if-exists ^
  -f %OUTPUT_FILE%

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ✅ 导出成功！
    echo 📁 文件位置: %OUTPUT_FILE%
    for %%A in (%OUTPUT_FILE%) do echo 📊 文件大小: %%~zA 字节
    echo.
    echo 💡 导出的是纯净的建表 SQL，可以直接用于初始化数据库
) else (
    echo.
    echo ❌ 导出失败，错误代码: %ERRORLEVEL%
    echo.
    echo 可能的原因:
    echo 1. 网络连接问题
    echo 2. 数据库密码错误
    echo 3. 防火墙阻止连接
)

REM 清除密码环境变量
set PGPASSWORD=

echo.
pause
