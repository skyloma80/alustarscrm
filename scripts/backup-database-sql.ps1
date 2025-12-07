# =====================================================
# Backup Database using SQL queries (no version issues)
# =====================================================

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Starting database backup..." -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# Database connection info
$dbHost = "localhost"
$dbPort = "54422"
$dbName = "postgres"
$dbUser = "postgres"
$dbPassword = "postgres"

$env:PGPASSWORD = $dbPassword

# Create backup directory
$timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$backupDir = ".\backups\$timestamp"
if (!(Test-Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
    Write-Host "Created backup directory: $backupDir`n" -ForegroundColor Green
}

# Get all table names
Write-Host "[1/3] Getting table list..." -ForegroundColor Yellow
$tablesQuery = @"
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE'
  AND table_name NOT LIKE 'pg_%'
ORDER BY table_name;
"@

$tables = psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -t -A -c $tablesQuery
$tableArray = ($tables -split "`n" | Where-Object { $_.Trim() -ne "" })
Write-Host "  ✓ Found $($tableArray.Count) tables`n" -ForegroundColor Green

# Backup each table
Write-Host "[2/3] Backing up table data..." -ForegroundColor Yellow
$dataDir = Join-Path $backupDir "data"
New-Item -ItemType Directory -Path $dataDir -Force | Out-Null

$totalTables = $tableArray.Count
$currentTable = 0

foreach ($table in $tableArray) {
    $table = $table.Trim()
    if ($table -eq "") { continue }
    
    $currentTable++
    Write-Host "  [$currentTable/$totalTables] $table" -ForegroundColor Gray
    
    $outputFile = Join-Path $dataDir "$table.csv"
    $outputFile = $outputFile.Replace('\', '/')
    
    # Export to CSV
    $copyQuery = "\COPY (SELECT * FROM $table) TO '$outputFile' WITH CSV HEADER"
    psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -c $copyQuery | Out-Null
}

Write-Host "  ✓ Data exported to CSV files`n" -ForegroundColor Green

# Export schema using information_schema
Write-Host "[3/3] Exporting schema..." -ForegroundColor Yellow
$schemaFile = Join-Path $backupDir "schema_export.sql"

# Get schema using psql
$schemaQuery = @"
-- Export all table structures
SELECT 
  'CREATE TABLE ' || table_name || E';\n' ||
  '-- Columns for ' || table_name || E'\n' ||
  string_agg(
    'ALTER TABLE ' || table_name || ' ADD COLUMN ' || 
    column_name || ' ' || data_type ||
    CASE 
      WHEN character_maximum_length IS NOT NULL THEN '(' || character_maximum_length || ')'
      WHEN numeric_precision IS NOT NULL THEN '(' || numeric_precision || ',' || numeric_scale || ')'
      ELSE ''
    END ||
    CASE WHEN is_nullable = 'NO' THEN ' NOT NULL' ELSE '' END ||
    CASE WHEN column_default IS NOT NULL THEN ' DEFAULT ' || column_default ELSE '' END ||
    E';\n',
    ''
  ) as create_script
FROM information_schema.columns
WHERE table_schema = 'public'
GROUP BY table_name
ORDER BY table_name;
"@

psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -t -A -c $schemaQuery > $schemaFile

Write-Host "  ✓ Schema exported`n" -ForegroundColor Green

# Create restore script
Write-Host "Creating restore instructions..." -ForegroundColor Yellow
$restoreScript = Join-Path $backupDir "RESTORE_INSTRUCTIONS.md"
$restoreContent = @"
# Database Restore Instructions

**Backup Date**: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')  
**Database**: $dbName  
**Tables**: $($tableArray.Count)

## Quick Restore

### Option 1: Use Supabase db reset (Recommended)
``````powershell
# This will recreate all tables from migrations
supabase db reset
``````

### Option 2: Manual CSV Import

``````powershell
# Set password
`${env:PGPASSWORD} = "postgres"

# Import each table
cd data
Get-ChildItem *.csv | ForEach-Object {
    `$table = `$_.BaseName
    Write-Host "Importing `$table..."
    psql -h localhost -p 54422 -U postgres -d postgres -c "\COPY `$table FROM '`$(`$_.FullName)' WITH CSV HEADER"
}
``````

## Backup Contents

### 1. Data Files (CSV)
Located in ``data/`` directory:
"@

foreach ($table in $tableArray) {
    $table = $table.Trim()
    if ($table -ne "") {
        $restoreContent += "- ``$table.csv```n"
    }
}

$restoreContent += @"

### 2. Schema Export
- ``schema_export.sql`` - Table structures

## Important Notes

⚠️ **Before Restoring**:
1. Make sure Supabase is running (``supabase start``)
2. Backup current data if needed
3. Schema must be created before importing data

✅ **Recommended Restore Process**:
1. Run ``supabase db reset`` to recreate schema
2. Import data from CSV files if needed

## Critical Tables Backed Up
- customers
- suppliers
- products
- projects
- orders
- quotations
- rfqs
- purchase_orders

All $($tableArray.Count) tables have been backed up.
"@

Set-Content -Path $restoreScript -Value $restoreContent -Encoding UTF8
Write-Host "  ✓ Restore instructions created`n" -ForegroundColor Green

# Clean up
Remove-Item Env:\PGPASSWORD

# Summary
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Backup completed successfully!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "`nBackup location:" -ForegroundColor White
Write-Host "  $backupDir" -ForegroundColor Cyan
Write-Host "`nBackup contents:" -ForegroundColor White
Write-Host "  - data/*.csv              ($($tableArray.Count) tables)" -ForegroundColor Gray
Write-Host "  - schema_export.sql       (Schema reference)" -ForegroundColor Gray
Write-Host "  - RESTORE_INSTRUCTIONS.md (How to restore)" -ForegroundColor Gray
Write-Host "`nTo restore:" -ForegroundColor Yellow
Write-Host "  1. Run 'supabase db reset' to recreate schema" -ForegroundColor Gray
Write-Host "  2. Import CSV files if needed" -ForegroundColor Gray
Write-Host "  3. See RESTORE_INSTRUCTIONS.md for details" -ForegroundColor Gray
Write-Host "=========================================" -ForegroundColor Cyan
