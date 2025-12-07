# =====================================================
# Split complete schema into numbered migration files
# Format: 001_table_name.sql, 002_table_name.sql, etc.
# =====================================================

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Splitting schema into migration files..." -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# Input and output paths
$inputFile = ".\docs\database\schemas-ordered\00_COMPLETE_SCHEMA.sql"
$outputDir = ".\docs\database\migrations-ordered"

# Check if input file exists
if (!(Test-Path $inputFile)) {
    Write-Host "Error: Input file not found: $inputFile" -ForegroundColor Red
    Write-Host "Please run .\scripts\export-schemas-ordered.ps1 first" -ForegroundColor Yellow
    exit 1
}

# Create output directory
if (Test-Path $outputDir) {
    Remove-Item -Path "$outputDir\*" -Recurse -Force
}
New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
Write-Host "Created directory: $outputDir" -ForegroundColor Green

# Read the complete schema file
$content = Get-Content $inputFile -Raw -Encoding UTF8

# Split by table: from "-- Table:" to next "-- Table:" or dependency separator
# Capture everything including constraints and indexes
$tablePattern = '(?s)-- Table: (\w+) \(Dependency Level: (\d+)\)\r?\n(.*?)(?=\r?\n-- Table: |\r?\n-- ===|$)'
$tableMatches = [regex]::Matches($content, $tablePattern)

if ($tableMatches.Count -eq 0) {
    Write-Host "No tables found in the schema file!" -ForegroundColor Red
    exit 1
}

Write-Host "`nFound $($tableMatches.Count) tables" -ForegroundColor Green
Write-Host "Sorting by dependency level...`n" -ForegroundColor Yellow

# Extract all tables with their info
$allTables = @()
foreach ($match in $tableMatches) {
    $allTables += @{
        Name = $match.Groups[1].Value
        Level = [int]$match.Groups[2].Value
        Content = $match.Groups[3].Value.Trim()
        Match = $match
    }
}

# Sort by level first, then by name
$sortedTables = $allTables | Sort-Object -Property @{Expression={$_.Level}}, @{Expression={$_.Name}}

Write-Host "Generating migration files in dependency order...`n" -ForegroundColor Yellow

$fileNumber = 1
$tablesByLevel = @{}

foreach ($tableInfo in $sortedTables) {
    $tableName = $tableInfo.Name
    $depLevel = $tableInfo.Level
    $tableContent = $tableInfo.Content
    
    # Format file number with leading zeros (001, 002, etc.)
    $fileNum = "{0:D3}" -f $fileNumber
    $fileName = "${fileNum}_${tableName}.sql"
    $filePath = Join-Path $outputDir $fileName
    
    # Build complete file content
    $timestamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
    $fileContent = @"
-- =====================================================
-- Migration: $fileNum
-- Table: $tableName
-- Dependency Level: $depLevel
-- Generated: $timestamp
-- =====================================================

$tableContent
"@
    
    # Save to file
    Set-Content -Path $filePath -Value $fileContent -Encoding UTF8
    
    # Track by level for summary
    if (!$tablesByLevel.ContainsKey($depLevel)) {
        $tablesByLevel[$depLevel] = @()
    }
    $tablesByLevel[$depLevel] += @{
        Number = $fileNum
        Name = $tableName
    }
    
    Write-Host "[$fileNum] Level $depLevel - $tableName" -ForegroundColor Cyan
    
    $fileNumber++
}

# Generate summary file
Write-Host "`nGenerating summary..." -ForegroundColor Yellow
$summaryFile = Join-Path $outputDir "000_README.md"
$timestamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
$summaryContent = @"
# Database Migration Files

**Generated**: $timestamp  
**Total Migrations**: $($tableMatches.Count)

## 🚀 Quick Start

### Execute All Migrations
``````powershell
# Run the execution script
cd docs\database\migrations-ordered
.\run-all-migrations.ps1
``````

### Execute Individual Migration
``````powershell
psql -h localhost -p 54422 -U postgres -d postgres -f 001_quotation_pricing_history.sql
``````

### Execute Complete Schema
``````bash
psql -h localhost -p 54422 -U postgres -d postgres -f ../schemas-ordered/00_COMPLETE_SCHEMA.sql
``````

## 📋 Tables by Dependency Level

"@

# Add tables by level
$sortedLevels = $tablesByLevel.Keys | Sort-Object
foreach ($level in $sortedLevels) {
    $summaryContent += "`n### Level $level"
    if ($level -eq 0) {
        $summaryContent += " (Base Tables - No Dependencies)`n`n"
    } else {
        $summaryContent += "`n`n"
    }
    
    $tables = $tablesByLevel[$level] | Sort-Object { [int]$_.Number }
    foreach ($table in $tables) {
        $summaryContent += "- ``$($table.Number)_$($table.Name).sql`` - ``$($table.Name)```n"
    }
}

$summaryContent += @"


## 📝 File Naming Convention

- **Format**: ``{Number}_{TableName}.sql``
- **Number**: 3-digit sequence (001, 002, 003...)
- **TableName**: Exact table name from database

## ✅ Migration Best Practices

1. **Sequential Execution**: Always run migrations in number order (001 → 002 → 003...)
2. **Dependency Order**: Lower numbers have fewer dependencies, higher numbers depend on lower ones
3. **Backup First**: Always backup your database before running migrations
4. **Test Locally**: Test on development environment first
5. **One Direction**: These are schema exports, not reversible migrations

## 🔢 Execution Order

### Level 0 (No Dependencies)
Base tables with no foreign key dependencies. Can be created in any order within this level.

### Level 1
Tables that depend only on Level 0 tables.

### Level 2
Tables that depend on Level 0 and/or Level 1 tables.

### Level 3-5
Higher dependency levels. Must be created after all lower levels.

## 📂 Related Files

- ``../schemas-ordered/00_COMPLETE_SCHEMA.sql`` - Complete schema in one file
- ``../schemas-ordered/DEPENDENCY_MAP.md`` - Visual dependency map
- ``../../migrations/`` - Historical migration files
- ``../../schemas/`` - Individual table schemas (alphabetical)

## 🛠️ Troubleshooting

### Foreign Key Errors
If you get foreign key constraint errors:
1. Check you're running migrations in order (001, 002, 003...)
2. Ensure all referenced tables exist
3. Check dependency level - lower levels must be created first

### Table Already Exists
If table already exists:
``````sql
DROP TABLE IF EXISTS table_name CASCADE;
``````
Then rerun the migration.

"@

Set-Content -Path $summaryFile -Value $summaryContent -Encoding UTF8
Write-Host "[OK] Summary saved to: $summaryFile" -ForegroundColor Green

# Generate execution script
Write-Host "Generating execution script..." -ForegroundColor Yellow
$execScript = Join-Path $outputDir "run-all-migrations.ps1"
$execContent = @"
# =====================================================
# Execute all migrations in dependency order
# =====================================================

`$dbHost = "localhost"
`$dbPort = "54422"
`$dbName = "postgres"
`$dbUser = "postgres"
`$dbPassword = "postgres"

`$env:PGPASSWORD = `$dbPassword

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Executing migrations in order..." -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

`$migrations = Get-ChildItem -Path . -Filter "*.sql" | 
    Where-Object { `$_.Name -match '^\d{3}_' } |
    Sort-Object Name

Write-Host "Total migrations: `$(`$migrations.Count)`n" -ForegroundColor Green

`$currentMigration = 0
foreach (`$migration in `$migrations) {
    `$currentMigration++
    Write-Host "[`$currentMigration/`$(`$migrations.Count)] Executing: `$(`$migration.Name)" -ForegroundColor Yellow
    
    psql -h `$dbHost -p `$dbPort -U `$dbUser -d `$dbName -f `$migration.FullName
    
    if (`$LASTEXITCODE -ne 0) {
        Write-Host "✗ Error executing `$(`$migration.Name)!" -ForegroundColor Red
        Remove-Item Env:\PGPASSWORD
        exit 1
    }
    
    Write-Host "  ✓ Success" -ForegroundColor Green
}

Remove-Item Env:\PGPASSWORD

Write-Host "`n=========================================" -ForegroundColor Cyan
Write-Host "All migrations executed successfully!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan
"@

Set-Content -Path $execScript -Value $execContent -Encoding UTF8
Write-Host "[OK] Execution script: $execScript" -ForegroundColor Green

Write-Host "`n=========================================" -ForegroundColor Cyan
Write-Host "Split completed! Total: $($matches.Count) files" -ForegroundColor Green
Write-Host "Output directory: $outputDir" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan
