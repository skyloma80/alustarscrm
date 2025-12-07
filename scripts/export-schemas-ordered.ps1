# =====================================================
# Export database schemas in dependency order
# Tables are sorted by foreign key dependencies
# =====================================================

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Exporting schemas in dependency order..." -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# Create output directory
$outputDir = ".\docs\database\schemas-ordered"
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

Write-Host "`nAnalyzing table dependencies..." -ForegroundColor Yellow

# Get tables sorted by dependency order (topological sort)
$dependencyQuery = @"
WITH RECURSIVE dependencies AS (
    -- Base tables (no foreign key dependencies)
    SELECT 
        t.table_name,
        0 AS depth,
        ARRAY[t.table_name] AS path
    FROM information_schema.tables t
    WHERE t.table_schema = 'public' 
      AND t.table_type = 'BASE TABLE'
      AND t.table_name NOT LIKE 'pg_%'
      AND t.table_name NOT LIKE 'sql_%'
      AND t.table_name NOT IN ('schema_migrations', 'supabase_migrations', 'supabase_functions_migrations')
      AND NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints tc
        JOIN information_schema.constraint_column_usage ccu 
          ON tc.constraint_name = ccu.constraint_name
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND tc.table_name = t.table_name
          AND ccu.table_name != t.table_name
      )
    
    UNION
    
    -- Dependent tables
    SELECT DISTINCT
        tc.table_name,
        d.depth + 1,
        d.path || tc.table_name
    FROM dependencies d
    JOIN information_schema.table_constraints tc 
      ON tc.constraint_type = 'FOREIGN KEY'
    JOIN information_schema.constraint_column_usage ccu 
      ON tc.constraint_name = ccu.constraint_name
    WHERE ccu.table_name = d.table_name
      AND tc.table_name != ccu.table_name
      AND NOT (tc.table_name = ANY(d.path))
      AND d.depth < 10
)
SELECT DISTINCT ON (table_name) 
    table_name,
    depth
FROM dependencies
ORDER BY table_name, depth DESC;
"@

$orderedTables = & psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -t -A -F'|' -c $dependencyQuery

if (!$orderedTables) {
    Write-Host "Failed to analyze dependencies!" -ForegroundColor Red
    Remove-Item Env:\PGPASSWORD
    exit 1
}

# Parse and sort tables by depth
$tableList = @()
foreach ($line in $orderedTables -split "`n") {
    if ($line.Trim() -eq "") { continue }
    $parts = $line.Split('|')
    if ($parts.Length -ge 2) {
        $tableList += @{
            Name = $parts[0].Trim()
            Depth = [int]$parts[1].Trim()
        }
    }
}

# Sort by depth (ascending)
$tableList = $tableList | Sort-Object -Property Depth, Name

$totalTables = $tableList.Count
Write-Host "Found $totalTables tables, starting export..." -ForegroundColor Green

# Generate summary header
$timestamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
$summaryContent = @"
-- =====================================================
-- All Tables in Dependency Order
-- Generated: $timestamp
-- Total Tables: $totalTables
-- 
-- Usage: Tables are ordered by foreign key dependencies.
-- You can execute this file directly to recreate schema.
-- =====================================================

"@

$currentTable = 0
$lastDepth = -1

foreach ($tableInfo in $tableList) {
    $table = $tableInfo.Name
    $depth = $tableInfo.Depth
    
    $currentTable++
    
    # Add section separator for new depth level
    if ($depth -ne $lastDepth) {
        Write-Host "`n--- Depth Level $depth ---" -ForegroundColor Magenta
        $summaryContent += "`n-- =====================================================`n"
        $summaryContent += "-- Dependency Level: $depth`n"
        $summaryContent += "-- =====================================================`n`n"
        $lastDepth = $depth
    }
    
    Write-Host "[$currentTable/$totalTables] [Depth $depth] Exporting: $table" -ForegroundColor Cyan
    
    # Get CREATE TABLE statement
    $columnsQuery = @"
SELECT 
  '  ' || column_name || ' ' || 
  CASE 
    WHEN data_type = 'character varying' THEN 'VARCHAR(' || character_maximum_length || ')'
    WHEN data_type = 'numeric' AND numeric_precision IS NOT NULL THEN 
      'NUMERIC(' || numeric_precision || ',' || numeric_scale || ')'
    WHEN data_type = 'ARRAY' THEN 
      CASE 
        WHEN udt_name = '_text' THEN 'TEXT[]'
        WHEN udt_name = '_varchar' THEN 'VARCHAR[]'
        ELSE udt_name
      END
    WHEN data_type = 'USER-DEFINED' THEN udt_name
    ELSE UPPER(data_type)
  END ||
  CASE WHEN is_nullable = 'NO' THEN ' NOT NULL' ELSE '' END ||
  CASE WHEN column_default IS NOT NULL THEN ' DEFAULT ' || column_default ELSE '' END AS column_def
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = '$table'
ORDER BY ordinal_position;
"@
    
    $columns = & psql -h $dbHost -p $dbPort -U $dbUser -d $dbName -t -A -c $columnsQuery
    
    if ($columns) {
        $tableContent = "-- Table: $table (Dependency Level: $depth)`n"
        $tableContent += "CREATE TABLE $table (`n"
        
        $columnLines = ($columns -split "`n" | Where-Object { $_.Trim() -ne "" })
        for ($i = 0; $i -lt $columnLines.Length; $i++) {
            $tableContent += $columnLines[$i]
            if ($i -lt $columnLines.Length - 1) {
                $tableContent += ","
            }
            $tableContent += "`n"
        }
        
        $tableContent += ");`n`n"
        $summaryContent += $tableContent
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
        $summaryContent += "-- Primary Key`n"
        $summaryContent += $pk + "`n`n"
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
        $summaryContent += "-- Unique Constraints`n"
        $uqLines = $uq -split "`n" | Where-Object { $_.Trim() -ne "" }
        foreach ($uqLine in $uqLines) {
            $summaryContent += $uqLine + "`n"
        }
        $summaryContent += "`n"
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
        $summaryContent += "-- Foreign Keys`n"
        $fkLines = $fk -split "`n" | Where-Object { $_.Trim() -ne "" }
        foreach ($fkLine in $fkLines) {
            $summaryContent += $fkLine + "`n"
        }
        $summaryContent += "`n"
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
        $summaryContent += "-- Indexes`n"
        $idxLines = $idx -split "`n" | Where-Object { $_.Trim() -ne "" }
        foreach ($idxLine in $idxLines) {
            $summaryContent += $idxLine + "`n"
        }
        $summaryContent += "`n"
    }
    
    Write-Host "  [OK] Exported" -ForegroundColor Green
}

# Save summary file
$summaryFile = Join-Path $outputDir "00_COMPLETE_SCHEMA.sql"
Set-Content -Path $summaryFile -Value $summaryContent -Encoding UTF8
Write-Host "`n[OK] Complete schema saved to: $summaryFile" -ForegroundColor Green

# Generate dependency map
Write-Host "`nGenerating dependency map..." -ForegroundColor Yellow
$depMapContent = "# Table Dependency Map`n`n"
$depMapContent += "Generated: $timestamp`n`n"
$depMapContent += "## Tables by Dependency Level`n`n"

$lastDepth = -1
foreach ($tableInfo in $tableList) {
    if ($tableInfo.Depth -ne $lastDepth) {
        $depMapContent += "`n### Level $($tableInfo.Depth) - Base " + 
            $(if ($tableInfo.Depth -eq 0) { "Tables (No Dependencies)" } else { "Tables" }) + "`n`n"
        $lastDepth = $tableInfo.Depth
    }
    $depMapContent += "- ``$($tableInfo.Name)```n"
}

$depMapFile = Join-Path $outputDir "DEPENDENCY_MAP.md"
Set-Content -Path $depMapFile -Value $depMapContent -Encoding UTF8
Write-Host "[OK] Dependency map saved to: $depMapFile" -ForegroundColor Green

Write-Host "`n=========================================" -ForegroundColor Cyan
Write-Host "Export completed! Total: $totalTables tables" -ForegroundColor Green
Write-Host "Output directory: $outputDir" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan

# Clean up
Remove-Item Env:\PGPASSWORD
