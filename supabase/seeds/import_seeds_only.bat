@echo off
echo ==============================================
echo       WedoCRM Seed Data Import (No Reset)
echo ==============================================
echo.

REM Check if running in correct directory
if not exist "01_config_data.sql" goto :directory_error

echo Importing seed data (preserving existing users)...
echo.

echo [1/6] Importing configuration data...
set PGPASSWORD=postgres
psql -h localhost -p 54322 -U postgres -d postgres -f 01_config_data.sql
if errorlevel 1 goto :config_error

echo [2/6] Importing supplier data...
psql -h localhost -p 54322 -U postgres -d postgres -f 02_suppliers_data.sql
if errorlevel 1 goto :supplier_error

echo [3/6] Importing customer data...
psql -h localhost -p 54322 -U postgres -d postgres -f 03_customers_data.sql
if errorlevel 1 goto :customer_error

echo [4/6] Importing product data...
psql -h localhost -p 54322 -U postgres -d postgres -f 04_products_data.sql
if errorlevel 1 goto :product_error

echo [5/6] Importing project data...
psql -h localhost -p 54322 -U postgres -d postgres -f 06_projects_data.sql
if errorlevel 1 goto :project_error

echo [6/6] Importing AI Agent configuration...
psql -h localhost -p 54322 -U postgres -d postgres -f 05_ai_agents_data.sql
if errorlevel 1 goto :agent_error

echo.
echo ==============================================
echo         Seed Data Import Completed! 
echo ==============================================
echo.
echo Imported data includes:
echo - Configuration data
echo - 2 suppliers with contacts
echo - 2 customers with contacts
echo - 2 products with categories
echo - 2 projects with different stages
echo - AI Agent configuration
echo.
echo ADMIN USER REGISTRATION
echo ==============================================
echo.
echo Please register admin user through the app:
echo 1. Visit registration page
echo 2. Click "Fill Admin Credentials" button
echo 3. Email: admin@alustars.com
echo 4. Password: admin123
echo.
echo You can now test all modules
echo.
goto :end

:directory_error
echo Error: Please run this script in supabase\seeds directory
pause
exit /b 1

:config_error
echo Error: Configuration data import failed
pause
exit /b 1

:supplier_error
echo Error: Supplier data import failed
pause
exit /b 1

:customer_error
echo Error: Customer data import failed
pause
exit /b 1

:product_error
echo Error: Product data import failed
pause
exit /b 1

:project_error
echo Error: Project data import failed
pause
exit /b 1

:agent_error
echo Error: AI Agent configuration import failed
pause
exit /b 1

:end
pause
