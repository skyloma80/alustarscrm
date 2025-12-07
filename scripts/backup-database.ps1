# =====================================================
# Backup Supabase Local Database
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

# Set environment variable
$env:PGPASSWORD = $dbPassword

# Create backup directory
$timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$backupDir = ".\backups\$timestamp"
if (!(Test-Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
    Write-Host "Created backup directory: $backupDir" -ForegroundColor Green
}

# Backup file paths
$schemaBackup = Join-Path $backupDir "schema.sql"
$dataBackup = Join-Path $backupDir "data.sql"
$fullBackup = Join-Path $backupDir "full_backup.sql"

# 1. Backup schema only
Write-Host "`n[1/3] Backing up schema..." -ForegroundColor Yellow
pg_dump -h $dbHost -p $dbPort -U $dbUser -d $dbName `
    --schema-only `
    --no-owner `
    --no-privileges `
    -f $schemaBackup

if ($LASTEXITCODE -eq 0) {
    $schemaSize = (Get-Item $schemaBackup).Length / 1KB
    Write-Host "  ✓ Schema backed up: $([math]::Round($schemaSize, 2)) KB" -ForegroundColor Green
} else {
    Write-Host "  ✗ Schema backup failed!" -ForegroundColor Red
    Remove-Item Env:\PGPASSWORD
    exit 1
}

# 2. Backup data only
Write-Host "`n[2/3] Backing up data..." -ForegroundColor Yellow
pg_dump -h $dbHost -p $dbPort -U $dbUser -d $dbName `
    --data-only `
    --no-owner `
    --no-privileges `
    -f $dataBackup

if ($LASTEXITCODE -eq 0) {
    $dataSize = (Get-Item $dataBackup).Length / 1KB
    Write-Host "  ✓ Data backed up: $([math]::Round($dataSize, 2)) KB" -ForegroundColor Green
} else {
    Write-Host "  ✗ Data backup failed!" -ForegroundColor Red
    Remove-Item Env:\PGPASSWORD
    exit 1
}

# 3. Backup full database (schema + data)
Write-Host "`n[3/3] Creating full backup..." -ForegroundColor Yellow
pg_dump -h $dbHost -p $dbPort -U $dbUser -d $dbName `
    --no-owner `
    --no-privileges `
    -f $fullBackup

if ($LASTEXITCODE -eq 0) {
    $fullSize = (Get-Item $fullBackup).Length / 1KB
    Write-Host "  ✓ Full backup created: $([math]::Round($fullSize, 2)) KB" -ForegroundColor Green
} else {
    Write-Host "  ✗ Full backup failed!" -ForegroundColor Red
    Remove-Item Env:\PGPASSWORD
    exit 1
}

# 4. Backup individual tables (for safety)
Write-Host "`n[4/4] Backing up critical tables individually..." -ForegroundColor Yellow
$criticalTables = @(
    'customers',
    'suppliers', 
    'products',
    'projects',
    'orders',
    'quotations',
    'rfqs',
    'purchase_orders'
)

$tablesDir = Join-Path $backupDir "tables"
New-Item -ItemType Directory -Path $tablesDir -Force | Out-Null

foreach ($table in $criticalTables) {
    $tableFile = Join-Path $tablesDir "$table.sql"
    pg_dump -h $dbHost -p $dbPort -U $dbUser -d $dbName `
        --table=public.$table `
        --no-owner `
        --no-privileges `
        -f $tableFile
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✓ $table" -ForegroundColor Green
    } else {
        Write-Host "  ⚠ $table (skipped)" -ForegroundColor Yellow
    }
}

# 5. Create restore script
Write-Host "`nCreating restore script..." -ForegroundColor Yellow
$restoreScript = Join-Path $backupDir "restore.ps1"
$restoreContent = @"
# =====================================================
# Restore Database from Backup
# Created: $timestamp
# =====================================================

`$dbHost = "localhost"
`$dbPort = "54422"
`$dbName = "postgres"
`$dbUser = "postgres"
`$dbPassword = "postgres"

`$env:PGPASSWORD = `$dbPassword

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Restoring database from backup..." -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# Option 1: Restore full backup (recommended)
Write-Host "`nRestoring full backup..." -ForegroundColor Yellow
psql -h `$dbHost -p `$dbPort -U `$dbUser -d `$dbName -f full_backup.sql

if (`$LASTEXITCODE -eq 0) {
    Write-Host "✓ Database restored successfully!" -ForegroundColor Green
} else {
    Write-Host "✗ Restore failed!" -ForegroundColor Red
}

Remove-Item Env:\PGPASSWORD

Write-Host "`n=========================================" -ForegroundColor Cyan
Write-Host "Restore completed!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan
"@

Set-Content -Path $restoreScript -Value $restoreContent -Encoding UTF8
Write-Host "  ✓ Restore script created: restore.ps1" -ForegroundColor Green

# 6. Create backup info file
$infoFile = Join-Path $backupDir "backup_info.txt"
$infoContent = @"
Database Backup Information
===========================
Backup Date: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
Database: $dbName
Host: ${dbHost}:${dbPort}

Files:
------
1. full_backup.sql    - Complete database (schema + data)
2. schema.sql         - Schema only
3. data.sql           - Data only
4. tables/            - Individual critical tables
5. restore.ps1        - Restore script

Restore Instructions:
--------------------
To restore the database:
1. cd backups\$timestamp
2. .\restore.ps1

Or manually:
psql -h localhost -p 54422 -U postgres -d postgres -f full_backup.sql

Critical Tables Backed Up:
--------------------------
"@

foreach ($table in $criticalTables) {
    $infoContent += "- $table`n"
}

Set-Content -Path $infoFile -Value $infoContent -Encoding UTF8

# Clean up
Remove-Item Env:\PGPASSWORD

# Summary
Write-Host "`n=========================================" -ForegroundColor Cyan
Write-Host "Backup completed successfully!" -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "`nBackup location:" -ForegroundColor White
Write-Host "  $backupDir" -ForegroundColor Cyan
Write-Host "`nBackup files:" -ForegroundColor White
Write-Host "  - full_backup.sql     (Complete backup)" -ForegroundColor Gray
Write-Host "  - schema.sql          (Schema only)" -ForegroundColor Gray
Write-Host "  - data.sql            (Data only)" -ForegroundColor Gray
Write-Host "  - tables/*            (Individual tables)" -ForegroundColor Gray
Write-Host "  - restore.ps1         (Restore script)" -ForegroundColor Gray
Write-Host "  - backup_info.txt     (Backup information)" -ForegroundColor Gray
Write-Host "`nTo restore:" -ForegroundColor Yellow
Write-Host "  cd $backupDir" -ForegroundColor Gray
Write-Host "  .\restore.ps1" -ForegroundColor Gray
Write-Host "=========================================" -ForegroundColor Cyan
