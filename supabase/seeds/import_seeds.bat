@echo off
REM =====================================================
REM 种子数据导入脚本
REM 按顺序导入所有种子数据
REM =====================================================

echo.
echo ====================================
echo       导入种子数据
echo ====================================
echo.

REM 设置数据库连接信息
set PGHOST=localhost
set PGPORT=54322
set PGUSER=postgres
set PGDATABASE=postgres
set PGPASSWORD=postgres

echo 将导入以下文件:
echo   1. config_data.sql
echo   2. suppliers_data.sql
echo   3. customers_data.sql
echo.

set /p confirm="是否继续? (y/n): "
if /i not "%confirm%"=="y" (
    echo 操作已取消
    exit /b
)

echo.
echo ====================================
echo.

REM 导入配置数据
echo [1/3] 导入配置数据...
psql -h %PGHOST% -p %PGPORT% -U %PGUSER% -d %PGDATABASE% -f config_data.sql
if %errorlevel% equ 0 (
    echo   [OK] 配置数据导入成功
) else (
    echo   [ERROR] 配置数据导入失败
)
echo.

REM 导入供应商数据
echo [2/3] 导入供应商数据...
psql -h %PGHOST% -p %PGPORT% -U %PGUSER% -d %PGDATABASE% -f suppliers_data.sql
if %errorlevel% equ 0 (
    echo   [OK] 供应商数据导入成功
) else (
    echo   [ERROR] 供应商数据导入失败
)
echo.

REM 导入客户数据
echo [3/3] 导入客户数据...
psql -h %PGHOST% -p %PGPORT% -U %PGUSER% -d %PGDATABASE% -f customers_data.sql
if %errorlevel% equ 0 (
    echo   [OK] 客户数据导入成功
) else (
    echo   [ERROR] 客户数据导入失败
)
echo.

echo ====================================
echo       导入完成
echo ====================================
echo.
echo 访问 http://localhost:54323 查看数据
echo.

pause
