# Check created_at and created_by fields in all tables

$sqlFiles = Get-ChildItem -Path "d:\AlustarsCRM\docs\database\migrations-ordered\*.sql" | Where-Object { $_.Name -match '^\d{3}_' }

Write-Host "Checking table fields..." -ForegroundColor Cyan
Write-Host ""

$results = @()

foreach ($file in $sqlFiles) {
    $tableName = $file.BaseName
    $content = Get-Content $file.FullName -Raw
    
    $hasCreatedAt = $content -match '\bcreated_at\b'
    $hasCreatedBy = $content -match '\bcreated_by\b'
    $hasUpdatedAt = $content -match '\bupdated_at\b'
    
    $result = [PSCustomObject]@{
        TableName = $tableName
        CreatedAt = $hasCreatedAt
        CreatedBy = $hasCreatedBy
        UpdatedAt = $hasUpdatedAt
    }
    
    $results += $result
    
    if ($hasCreatedAt -and $hasCreatedBy) {
        Write-Host "$tableName" -ForegroundColor Green -NoNewline
        Write-Host " - OK (created_at + created_by)"
    } elseif ($hasCreatedAt) {
        Write-Host "$tableName" -ForegroundColor Yellow -NoNewline
        Write-Host " - MISSING created_by"
    } elseif ($hasCreatedBy) {
        Write-Host "$tableName" -ForegroundColor Yellow -NoNewline
        Write-Host " - MISSING created_at"
    } else {
        Write-Host "$tableName" -ForegroundColor Red -NoNewline
        Write-Host " - MISSING both"
    }
}

Write-Host ""
Write-Host "Summary:" -ForegroundColor Cyan

$total = $results.Count
$withBoth = ($results | Where-Object { $_.CreatedAt -and $_.CreatedBy }).Count
$withCreatedAt = ($results | Where-Object { $_.CreatedAt }).Count
$withCreatedBy = ($results | Where-Object { $_.CreatedBy }).Count
$withNeither = ($results | Where-Object { -not $_.CreatedAt -and -not $_.CreatedBy }).Count

Write-Host "Total tables: $total"
Write-Host "With both fields: $withBoth" -ForegroundColor Green
Write-Host "Only created_at: $($withCreatedAt - $withBoth)" -ForegroundColor Yellow
Write-Host "Only created_by: $($withCreatedBy - $withBoth)" -ForegroundColor Yellow
Write-Host "Missing both: $withNeither" -ForegroundColor Red
Write-Host ""

$missingTables = $results | Where-Object { -not ($_.CreatedAt -and $_.CreatedBy) }
if ($missingTables.Count -gt 0) {
    Write-Host "Tables need fixing:" -ForegroundColor Yellow
    foreach ($table in $missingTables) {
        $missing = @()
        if (-not $table.CreatedAt) { $missing += "created_at" }
        if (-not $table.CreatedBy) { $missing += "created_by" }
        $fields = $missing -join ", "
        Write-Host "  $($table.TableName) - missing: $fields"
    }
}
