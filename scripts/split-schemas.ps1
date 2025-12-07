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
if (!(Test-Path $outputDir)) {
    New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
    Write-Host "Created directory: $outputDir" -ForegroundColor Green
}

# Read the complete schema file
$content = Get-Content $inputFile -Raw -Encoding UTF8

# Split by complete table sections
$tablePattern = '(?ms)-- Table: (\w+) \(Dependency Level: (\d+)\)\s*\nCREATE TABLE \1 \((.*?)\);(.*?)(?=\n-- Table: |\n-- ===|$)'
$matches = [regex]::Matches($content, $tablePattern)

if ($matches.Count -eq 0) {
    Write-Host "No tables found in the schema file!" -ForegroundColor Red
    exit 1
}

Write-Host "`nFound $($matches.Count) tables" -ForegroundColor Green
Write-Host "Splitting into individual files...`n" -ForegroundColor Yellow

$fileNumber = 1
$tablesByLevel = @{}

foreach ($match in $matches) {
    $tableName = $match.Groups[1].Value
    $depLevel = [int]$match.Groups[2].Value
    $columnsContent = $match.Groups[3].Value.Trim()
    $constraintsContent = $match.Groups[4].Value.Trim()
    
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

CREATE TABLE $tableName (
$columnsContent
);

"@
    
    # Add constraints and indexes if they exist
    if ($constraintsContent.Trim() -ne "") {
        $fileContent += $constraintsContent.Trim() + "`n"
    }
    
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
**Total Migrations**: $($matches.Count)

## Execution Order

These migration files are numbered in dependency order. Execute them sequentially:

``````bash
# Execute all migrations in order
psql -f 001_*.sql
psql -f 002_*.sql
...
``````

Or execute the complete schema:
``````bash
psql -f ../schemas-ordered/00_COMPLETE_SCHEMA.sql
``````

## Tables by Dependency Level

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
        $summaryContent += "- ``$($table.Number)_$($table.Name).sql```n"
    }
}

$summaryContent += @"


## File Naming Convention

- **Format**: ``{Number}_{TableName}.sql``
- **Number**: 3-digit sequence (001, 002, 003...)
- **TableName**: Exact table name from database

## Migration Best Practices

1. **Sequential Execution**: Always run migrations in number order
2. **One-Way**: These are schema exports, not reversible migrations
3. **Backup First**: Always backup before running migrations
4. **Test Locally**: Test on development environment first

## Related Files

- ``../schemas-ordered/00_COMPLETE_SCHEMA.sql`` - Complete schema in one file
- ``../schemas-ordered/DEPENDENCY_MAP.md`` - Dependency relationship map
- ``../../migrations/`` - Source migration files (historical)

"@

Set-Content -Path $summaryFile -Value $summaryContent -Encoding UTF8
Write-Host "[OK] Summary saved to: $summaryFile" -ForegroundColor Green

# Generate execution script
Write-Host "Generating execution script..." -ForegroundColor Yellow
$execScript = Join-Path $outputDir "run-all-migrations.ps1"
$execContent = @"
# Execute all migrations in order
# Usage: .\run-all-migrations.ps1

`$dbHost = "localhost"
`$dbPort = "54422"
`$dbName = "postgres"
`$dbUser = "postgres"
`$dbPassword = "postgres"

`$env:PGPASSWORD = `$dbPassword

Write-Host "Executing migrations in order..." -ForegroundColor Cyan

Get-ChildItem -Path . -Filter "*.sql" | 
    Where-Object { `$_.Name -match '^\d{3}_' } |
    Sort-Object Name |
    ForEach-Object {
        Write-Host "Executing: `$(`$_.Name)" -ForegroundColor Yellow
        psql -h `$dbHost -p `$dbPort -U `$dbUser -d `$dbName -f `$_.FullName
        if (`$LASTEXITCODE -ne 0) {
            Write-Host "Error executing `$(`$_.Name)!" -ForegroundColor Red
            Remove-Item Env:\PGPASSWORD
            exit 1
        }
    }

Remove-Item Env:\PGPASSWORD
Write-Host "All migrations executed successfully!" -ForegroundColor Green
"@

Set-Content -Path $execScript -Value $execContent -Encoding UTF8
Write-Host "[OK] Execution script: $execScript" -ForegroundColor Green

Write-Host "`n=========================================" -ForegroundColor Cyan
Write-Host "Split completed! Total: $($matches.Count) files" -ForegroundColor Green
Write-Host "Output directory: $outputDir" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan
