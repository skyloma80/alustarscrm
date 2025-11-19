# Reset database and run all migrations
Write-Host "Resetting database and running migrations..." -ForegroundColor Cyan

$env:PGPASSWORD = "postgres"

# Reset database - Drop and recreate schema
Write-Host "`nStep 1: Resetting database..." -ForegroundColor Yellow
Write-Host "  Dropping all tables..." -ForegroundColor Gray

# Drop all tables in public schema
$dropScript = @"
DO `$`$ DECLARE
    r RECORD;
BEGIN
    -- Drop all tables
    FOR r IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
        EXECUTE 'DROP TABLE IF EXISTS public.' || quote_ident(r.tablename) || ' CASCADE';
    END LOOP;
    
    -- Drop all sequences
    FOR r IN (SELECT sequence_name FROM information_schema.sequences WHERE sequence_schema = 'public') LOOP
        EXECUTE 'DROP SEQUENCE IF EXISTS public.' || quote_ident(r.sequence_name) || ' CASCADE';
    END LOOP;
    
    -- Drop all functions
    FOR r IN (SELECT routine_name FROM information_schema.routines WHERE routine_schema = 'public' AND routine_type = 'FUNCTION') LOOP
        EXECUTE 'DROP FUNCTION IF EXISTS public.' || quote_ident(r.routine_name) || ' CASCADE';
    END LOOP;
    
    -- Drop all views
    FOR r IN (SELECT table_name FROM information_schema.views WHERE table_schema = 'public') LOOP
        EXECUTE 'DROP VIEW IF EXISTS public.' || quote_ident(r.table_name) || ' CASCADE';
    END LOOP;
END `$`$;
"@

Write-Output $dropScript | psql -h localhost -p 54322 -U postgres -d postgres -q

if ($LASTEXITCODE -ne 0) {
    Write-Host "Database reset failed!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

Write-Host "  Running migrations..." -ForegroundColor Gray

# Run all migrations in order
$migrationFiles = Get-ChildItem "..\supabase\migrations\*.sql" | Sort-Object Name

foreach ($file in $migrationFiles) {
    Write-Host "    $($file.Name)" -ForegroundColor DarkGray
    psql -h localhost -p 54322 -U postgres -d postgres -f $file.FullName -q
    if ($LASTEXITCODE -ne 0) {
        Write-Host "  Migration $($file.Name) failed!" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
}

Write-Host "`nStep 2: Running seeds..." -ForegroundColor Yellow

# Run seed files in order
$seedFiles = @(
    "00_user.sql",
    "01_config_data.sql",
    "02_suppliers_data.sql",
    "03_customers_data.sql",
    "04_products_data.sql",
    "05_ai_agents_data.sql",
    "06_projects_data.sql",
    "11_rfq_test_data.sql"
)

foreach ($file in $seedFiles) {
    $filePath = "..\supabase\seeds\$file"
    if (Test-Path $filePath) {
        Write-Host "  Loading $file..." -ForegroundColor Gray
        psql -h localhost -p 54322 -U postgres -d postgres -f $filePath -q
        if ($LASTEXITCODE -ne 0) {
            Write-Host "  Failed to load $file" -ForegroundColor Red
        }
    }
}

Write-Host "`nDatabase reset and migration completed!" -ForegroundColor Green
Write-Host "You can now run: npm run dev" -ForegroundColor Cyan

Read-Host "`nPress Enter to exit"
