@echo off
REM =====================================================
REM 快速导入种子数据（无提示）
REM =====================================================

set PGHOST=localhost
set PGPORT=54322
set PGUSER=postgres
set PGDATABASE=postgres
set PGPASSWORD=postgres

echo 导入种子数据...
echo.

psql -h %PGHOST% -p %PGPORT% -U %PGUSER% -d %PGDATABASE% -f config_data.sql
psql -h %PGHOST% -p %PGPORT% -U %PGUSER% -d %PGDATABASE% -f suppliers_data.sql
psql -h %PGHOST% -p %PGPORT% -U %PGUSER% -d %PGDATABASE% -f customers_data.sql

echo.
echo 完成！
