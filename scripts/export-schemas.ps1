# =====================================================
# Export all database table schemas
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

# Set environment variable (avoid password prompt)
$env:PGPASSWORD = $dbPassword

# Get all user tables
Write-Host "`nFetching table list..." -ForegroundColor Yellow
$tables = & psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -t -c @"
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE'
  AND table_name NOT LIKE 'pg_%'
  AND table_name NOT LIKE 'sql_%'
  AND table_name NOT IN ('schema_migrations', 'supabase_migrations', 'supabase_functions_migrations')
ORDER BY table_name;
"@

if (!$tables) {
    Write-Host "No tables found!" -ForegroundColor Red
    exit 1
}

# Export each table schema
$tableArray = $tables -split "`n" | Where-Object { $_.Trim() -ne "" }
$totalTables = $tableArray.Count
$currentTable = 0

Write-Host "`nFound $totalTables tables, starting export..." -ForegroundColor Green

foreach ($table in $tableArray) {
    $table = $table.Trim()
    if ($table -eq "") { continue }
    
    $currentTable++
    Write-Host "[$currentTable/$totalTables] Exporting: $table" -ForegroundColor Cyan
    
    $outputFile = Join-Path $outputDir "$table.sql"
    
    # Export table schema using pg_dump
    & pg_dump -h $dbHost -p $dbPort -U $dbUser -d $dbName `
        --schema-only `
        --table=public.$table `
        --no-owner `
        --no-privileges `
        --no-comments `
        | Out-File -FilePath $outputFile -Encoding UTF8
    
    if ($LASTEXITCODE -eq 0) {
        # Clean up file header
        $content = Get-Content $outputFile -Raw
        # Remove pg_dump version info comments
        $content = $content -replace '(?s)^--.*?\n\n', ''
        # Add friendly header
        $timestamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
        $header = "-- =====================================================`n"
        $header += "-- Table: $table`n"
        $header += "-- Generated: $timestamp`n"
        $header += "-- =====================================================`n`n"
        $content = $header + $content
        Set-Content -Path $outputFile -Value $content -Encoding UTF8
        
        Write-Host "  [OK] Saved to: $outputFile" -ForegroundColor Green
    } else {
        Write-Host "  [FAIL] Export failed!" -ForegroundColor Red
    }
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
        $summaryContent += "`n" + $content + "`n"
    }
}

Set-Content -Path $summaryFile -Value $summaryContent -Encoding UTF8
Write-Host "  [OK] Summary file: $summaryFile" -ForegroundColor Green

Write-Host "`n=========================================" -ForegroundColor Cyan
Write-Host "Export completed! Total: $totalTables tables" -ForegroundColor Green
Write-Host "Output directory: $outputDir" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan

# Clean up environment variable
Remove-Item Env:\PGPASSWORD
