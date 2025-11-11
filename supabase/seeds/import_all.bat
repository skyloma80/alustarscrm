@echo off
REM Import all seed data to local Supabase

set PGPASSWORD=postgres

echo.
echo Importing seed data...
echo.

echo [1/3] Config data...
psql -h localhost -p 54322 -U postgres -d postgres -f config_data.sql
echo.

echo [2/3] Suppliers data...
psql -h localhost -p 54322 -U postgres -d postgres -f suppliers_data.sql
echo.

echo [3/3] Customers data...
psql -h localhost -p 54322 -U postgres -d postgres -f customers_data.sql
echo.

echo Done!
echo.
pause
