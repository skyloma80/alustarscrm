# =====================================================
# Export all database table schemas (Pure SQL version)
# Generate one SQL file per table
# =====================================================

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Starting schema export..." -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# Create output directory
$outputDir = ".\docs\database\schemas"
if (!(Test-Path $outputDir)) {
    New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
    Write-Host "Created directory: $outputDir" -ForegroundColor Green
}

# Supabase local database connection info
$dbHost = "localhost"
$dbPort = "54422"
$dbName = "postgres"
$dbUser = "postgres"
$dbPassword = "postgres"

# Set environment variable
$env:PGPASSWORD = $dbPassword

# Get all user tables
Write-Host "`nFetching table list..." -ForegroundColor Yellow
$tablesOutput = & psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -t -A -c @"
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE'
  AND table_name NOT LIKE 'pg_%'
  AND table_name NOT LIKE 'sql_%'
  AND table_name NOT IN ('schema_migrations', 'supabase_migrations', 'supabase_functions_migrations')
ORDER BY table_name;
"@

if (!$tablesOutput) {
    Write-Host "No tables found!" -ForegroundColor Red
    Remove-Item Env:\PGPASSWORD
    exit 1
}

$tableArray = $tablesOutput -split "`n" | Where-Object { $_.Trim() -ne "" }
$totalTables = $tableArray.Count

Write-Host "`nFound $totalTables tables, starting export..." -ForegroundColor Green

# SQL query template to get table DDL
$ddlQuery = @'
SELECT 
  'CREATE TABLE ' || table_name || ' (' || E'\n' ||
  string_agg(
    '  ' || column_name || ' ' || 
    CASE 
      WHEN data_type = 'character varying' THEN 'varchar(' || character_maximum_length || ')'
      WHEN data_type = 'numeric' AND numeric_precision IS NOT NULL THEN 
        'numeric(' || numeric_precision || ',' || numeric_scale || ')'
      WHEN data_type = 'USER-DEFINED' THEN udt_name
      ELSE data_type
    END ||
    CASE WHEN is_nullable = 'NO' THEN ' NOT NULL' ELSE '' END ||
    CASE WHEN column_default IS NOT NULL THEN ' DEFAULT ' || column_default ELSE '' END,
    ',' || E'\n'
    ORDER BY ordinal_position
  ) || E'\n);' AS create_statement
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = '{TABLE_NAME}'
GROUP BY table_schema, table_name;
'@

$currentTable = 0

foreach ($table in $tableArray) {
    $table = $table.Trim()
    if ($table -eq "") { continue }
    
    $currentTable++
    Write-Host "[$currentTable/$totalTables] Exporting: $table" -ForegroundColor Cyan
    
    $outputFile = Join-Path $outputDir "$table.sql"
    $timestamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
    
    # Header
    $content = "-- =====================================================`n"
    $content += "-- Table: $table`n"
    $content += "-- Generated: $timestamp`n"
    $content += "-- =====================================================`n`n"
    
    # Get CREATE TABLE statement
    $query = $ddlQuery -replace '\{TABLE_NAME\}', $table
    $createStmt = & psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -t -A -c $query
    
    if ($createStmt) {
        $content += $createStmt + "`n`n"
    }
    
    # Get primary key
    $pkQuery = @"
SELECT 
  'ALTER TABLE $table ADD CONSTRAINT ' || conname || ' PRIMARY KEY (' || 
  string_agg(a.attname, ', ' ORDER BY array_position(conkey, a.attnum)) || ');'
FROM pg_constraint c
JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
WHERE c.conrelid = '$table'::regclass AND c.contype = 'p'
GROUP BY conname;
"@
    $pk = & psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -t -A -c $pkQuery
    if ($pk) {
        $content += $pk + "`n`n"
    }
    
    # Get unique constraints
    $uqQuery = @"
SELECT 
  'ALTER TABLE $table ADD CONSTRAINT ' || conname || ' UNIQUE (' || 
  string_agg(a.attname, ', ' ORDER BY array_position(conkey, a.attnum)) || ');'
FROM pg_constraint c
JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
WHERE c.conrelid = '$table'::regclass AND c.contype = 'u'
GROUP BY conname;
"@
    $uq = & psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -t -A -c $uqQuery
    if ($uq) {
        $content += $uq + "`n`n"
    }
    
    # Get foreign keys
    $fkQuery = @"
SELECT 
  'ALTER TABLE $table ADD CONSTRAINT ' || c.conname || ' FOREIGN KEY (' || 
  string_agg(a.attname, ', ' ORDER BY array_position(c.conkey, a.attnum)) || 
  ') REFERENCES ' || (SELECT relname FROM pg_class WHERE oid = c.confrelid) || 
  ' (' || (
    SELECT string_agg(af.attname, ', ' ORDER BY array_position(c.confkey, af.attnum))
    FROM pg_attribute af
    WHERE af.attnum = ANY(c.confkey) AND af.attrelid = c.confrelid
  ) || ');'
FROM pg_constraint c
JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
WHERE c.conrelid = '$table'::regclass AND c.contype = 'f'
GROUP BY c.conname, c.confrelid, c.confkey;
"@
    $fk = & psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -t -A -c $fkQuery
    if ($fk) {
        $fkLines = $fk -split "`n" | Where-Object { $_.Trim() -ne "" }
        foreach ($fkLine in $fkLines) {
            $content += $fkLine + "`n"
        }
        $content += "`n"
    }
    
    # Get indexes
    $idxQuery = @"
SELECT indexdef || ';'
FROM pg_indexes
WHERE schemaname = 'public' AND tablename = '$table'
  AND indexname NOT LIKE '%_pkey';
"@
    $idx = & psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -t -A -c $idxQuery
    if ($idx) {
        $idxLines = $idx -split "`n" | Where-Object { $_.Trim() -ne "" }
        foreach ($idxLine in $idxLines) {
            $content += $idxLine + "`n"
        }
    }
    
    # Save to file
    Set-Content -Path $outputFile -Value $content -Encoding UTF8
    Write-Host "  [OK] Saved to: $outputFile" -ForegroundColor Green
}

# Generate summary file
Write-Host "`nGenerating summary file..." -ForegroundColor Yellow
$summaryFile = Join-Path $outputDir "00_ALL_TABLES.sql"
$timestamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
$summaryContent = "-- =====================================================`n"
$summaryContent += "-- All Tables Schema Summary`n"
$summaryContent += "-- Generated: $timestamp`n"
$summaryContent += "-- Total Tables: $totalTables`n"
$summaryContent += "-- =====================================================`n`n"

foreach ($table in $tableArray) {
    $table = $table.Trim()
    if ($table -eq "") { continue }
    
    $tableFile = Join-Path $outputDir "$table.sql"
    if (Test-Path $tableFile) {
        $content = Get-Content $tableFile -Raw
        $summaryContent += $content + "`n`n"
    }
}

Set-Content -Path $summaryFile -Value $summaryContent -Encoding UTF8
Write-Host "  [OK] Summary file: $summaryFile" -ForegroundColor Green

Write-Host "`n=========================================" -ForegroundColor Cyan
Write-Host "Export completed! Total: $totalTables tables" -ForegroundColor Green
Write-Host "Output directory: $outputDir" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan

# Clean up
Remove-Item Env:\PGPASSWORD
