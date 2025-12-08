# =====================================================
# Script: Find Unused Database Tables
# Purpose: Scan all database tables and find which ones are not used in the codebase
# Author: AI Assistant
# Date: 2025-12-07
# =====================================================

# Set encoding for proper output
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Database Tables Usage Analysis" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Define paths
$projectRoot = "D:\AlustarsCRM"
$migrationsDir = "$projectRoot\docs\database\migrations-ordered"
$searchDirs = @(
    "$projectRoot\app",
    "$projectRoot\components",
    "$projectRoot\lib",
    "$projectRoot\hooks"
)

# Extract table names from migration files
Write-Host "Step 1: Extracting table names from migration files..." -ForegroundColor Yellow

$tables = @()
$sqlFiles = Get-ChildItem -Path $migrationsDir -Filter "*.sql" | Sort-Object Name

foreach ($file in $sqlFiles) {
    $content = Get-Content -Path $file.FullName -Raw -Encoding UTF8
    
    # Match: CREATE TABLE table_name
    if ($content -match 'CREATE TABLE\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(') {
        $tableName = $Matches[1]
        $tables += [PSCustomObject]@{
            TableName = $tableName
            FileName = $file.Name
            MigrationNumber = $file.BaseName.Split('_')[0]
        }
    }
}

Write-Host "  Found $($tables.Count) tables" -ForegroundColor Green
Write-Host ""

# Search for table usage in code
Write-Host "Step 2: Searching for table usage in codebase..." -ForegroundColor Yellow
Write-Host ""

$results = @()
$totalTables = $tables.Count
$currentTable = 0

foreach ($table in $tables) {
    $currentTable++
    $tableName = $table.TableName
    
    Write-Progress -Activity "Scanning tables" -Status "Checking $tableName ($currentTable/$totalTables)" -PercentComplete (($currentTable / $totalTables) * 100)
    
    $usageCount = 0
    $usageLocations = @()
    
    foreach ($dir in $searchDirs) {
        if (Test-Path $dir) {
            # Search for table name in code files using multiple patterns
            $patterns = @(
                "from\(['`"]$tableName['`"]\)",           # .from('table_name')
                "from\(`"$tableName`"\)",                  # .from("table_name")
                "\.table\(['`"]$tableName['`"]\)",        # .table('table_name')
                "`"$tableName`"",                          # "table_name" as string
                "'$tableName'",                            # 'table_name' as string
                "\b$tableName\b"                           # table_name as identifier
            )
            
            foreach ($pattern in $patterns) {
                $foundMatches = Get-ChildItem -Path $dir -Recurse -Include "*.ts","*.tsx","*.js","*.jsx" -ErrorAction SilentlyContinue | 
                    Select-String -Pattern $pattern -ErrorAction SilentlyContinue
                
                if ($foundMatches) {
                    foreach ($match in $foundMatches) {
                        $relativePath = $match.Path.Replace($projectRoot, "").TrimStart('\')
                        $lineNum = $match.LineNumber
                        $location = "${relativePath}:${lineNum}"
                        if ($usageLocations -notcontains $location) {
                            $usageCount++
                            $usageLocations += $location
                        }
                    }
                }
            }
        }
    }
    
    # Also search in migration files (for foreign keys, etc.)
    $migrationMatches = Get-ChildItem -Path $migrationsDir -Filter "*.sql" | 
        Where-Object { $_.Name -ne $table.FileName } |
        Select-String -Pattern "\b$tableName\b" -SimpleMatch -ErrorAction SilentlyContinue
    
    if ($migrationMatches) {
        foreach ($match in $migrationMatches) {
            $fileName = "migrations\" + $match.Filename
            $lineNum = $match.LineNumber
            $usageLocations += "${fileName}:${lineNum}"
        }
    }
    
    $results += [PSCustomObject]@{
        MigrationNumber = $table.MigrationNumber
        TableName = $tableName
        FileName = $table.FileName
        UsageCount = $usageCount
        UsedInMigrations = $migrationMatches.Count
        Status = if ($usageCount -eq 0) { "⚠️  UNUSED" } else { "✅ Used" }
        UsageLocations = $usageLocations
    }
}

Write-Progress -Activity "Scanning tables" -Completed

# Generate report
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   ANALYSIS RESULTS" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Summary
$unusedTables = $results | Where-Object { $_.UsageCount -eq 0 }
$usedTables = $results | Where-Object { $_.UsageCount -gt 0 }

Write-Host "📊 Summary:" -ForegroundColor Cyan
Write-Host "  Total Tables: $($results.Count)" -ForegroundColor White
Write-Host "  ✅ Used: $($usedTables.Count)" -ForegroundColor Green
Write-Host "  ⚠️  Unused: $($unusedTables.Count)" -ForegroundColor Red
Write-Host ""

# Show unused tables
if ($unusedTables.Count -gt 0) {
    Write-Host "⚠️  UNUSED TABLES (可以考虑删除):" -ForegroundColor Red
    Write-Host "================================================" -ForegroundColor Red
    
    foreach ($table in $unusedTables | Sort-Object MigrationNumber) {
        Write-Host ""
        Write-Host "  [$($table.MigrationNumber)] $($table.TableName)" -ForegroundColor Yellow
        Write-Host "    File: $($table.FileName)" -ForegroundColor Gray
        
        if ($table.UsedInMigrations -gt 0) {
            Write-Host "    Note: Referenced in $($table.UsedInMigrations) other migration(s) (FK/constraint)" -ForegroundColor Cyan
        } else {
            Write-Host "    Note: Not referenced anywhere - SAFE TO DELETE" -ForegroundColor Red
        }
    }
    
    Write-Host ""
}

# Show used tables
if ($usedTables.Count -gt 0) {
    Write-Host ""
    Write-Host "✅ USED TABLES:" -ForegroundColor Green
    Write-Host "================================================" -ForegroundColor Green
    
    foreach ($table in $usedTables | Sort-Object -Descending UsageCount | Select-Object -First 20) {
        Write-Host "  $($table.TableName): $($table.UsageCount) references" -ForegroundColor White
    }
    
    if ($usedTables.Count -gt 20) {
        Write-Host "  ... and $($usedTables.Count - 20) more tables" -ForegroundColor Gray
    }
    
    Write-Host ""
}

# Export detailed report to file
$reportPath = "$projectRoot\TABLE_USAGE_REPORT.md"
$reportContent = @"
# Database Tables Usage Report

**Generated**: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")

## Summary

- **Total Tables**: $($results.Count)
- **Used Tables**: $($usedTables.Count)
- **Unused Tables**: $($unusedTables.Count)

## ⚠️ Unused Tables

$(if ($unusedTables.Count -gt 0) {
    $unusedTables | Sort-Object MigrationNumber | ForEach-Object {
        $warning = if ($_.UsedInMigrations -eq 0) { "⚠️ **SAFE TO DELETE**" } else { "Referenced in $($_.UsedInMigrations) migration(s) (FK/constraint)" }
        @"

### [$($_.MigrationNumber)] ``$($_.TableName)``

- **File**: ``$($_.FileName)``
- **Status**: $warning
- **Code Usage**: 0 references
- **Migration Usage**: $($_.UsedInMigrations) references

"@
    }
} else {
    "None - All tables are being used!"
})

## ✅ Used Tables

| Table Name | Code References | Migration Number | File |
|------------|----------------|------------------|------|
$(
    $usedTables | Sort-Object -Descending UsageCount | ForEach-Object {
        "| ``$($_.TableName)`` | $($_.UsageCount) | $($_.MigrationNumber) | ``$($_.FileName)`` |"
    }
)

## Detailed Usage Locations

$(
    $results | Where-Object { $_.UsageCount -gt 0 } | Sort-Object TableName | ForEach-Object {
        @"

### ``$($_.TableName)`` ($($_.UsageCount) references)

$(
    $_.UsageLocations | ForEach-Object {
        "- ``$_``"
    }
)

"@
    }
)

---

**Note**: This report shows which tables are actively used in the TypeScript/JavaScript codebase. Tables only referenced in other migrations (via foreign keys) are flagged for review.
"@

$reportContent | Out-File -FilePath $reportPath -Encoding UTF8 -Force

Write-Host "📄 Detailed report saved to: TABLE_USAGE_REPORT.md" -ForegroundColor Cyan
Write-Host ""

# Generate deletion script for unused tables
if ($unusedTables.Count -gt 0) {
    $deletionScriptPath = "$projectRoot\scripts\delete-unused-tables.sql"
    
    $deletionScript = @"
-- =====================================================
-- Script: Delete Unused Tables
-- Generated: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
-- Purpose: Remove tables that are not used in the codebase
-- =====================================================
-- 
-- ⚠️ WARNING: Review this script carefully before executing!
-- Some tables may be planned for future use.
--
-- Tables to delete: $($unusedTables.Count)
-- 

"@

    # Safe to delete (not referenced in migrations)
    $safeTables = $unusedTables | Where-Object { $_.UsedInMigrations -eq 0 }
    if ($safeTables.Count -gt 0) {
        $deletionScript += @"

-- =====================================================
-- SAFE TO DELETE (Not referenced anywhere)
-- =====================================================

"@
        foreach ($table in $safeTables | Sort-Object MigrationNumber) {
            $deletionScript += @"
-- [$($table.MigrationNumber)] $($table.TableName)
DROP TABLE IF EXISTS public.$($table.TableName) CASCADE;

"@
        }
    }
    
    # Need review (referenced in other migrations)
    $reviewTables = $unusedTables | Where-Object { $_.UsedInMigrations -gt 0 }
    if ($reviewTables.Count -gt 0) {
        $deletionScript += @"

-- =====================================================
-- REVIEW NEEDED (Referenced in other migrations)
-- These tables have foreign key references from other tables
-- =====================================================

"@
        foreach ($table in $reviewTables | Sort-Object MigrationNumber) {
            $deletionScript += @"
-- [$($table.MigrationNumber)] $($table.TableName)
-- Referenced in $($table.UsedInMigrations) migration(s)
-- DROP TABLE IF EXISTS public.$($table.TableName) CASCADE;

"@
        }
    }
    
    $deletionScript | Out-File -FilePath $deletionScriptPath -Encoding UTF8 -Force
    Write-Host "🗑️  Deletion script saved to: scripts\delete-unused-tables.sql" -ForegroundColor Cyan
    Write-Host ""
}

Write-Host "✅ Analysis complete!" -ForegroundColor Green
Write-Host ""
