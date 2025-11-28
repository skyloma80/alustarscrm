# 按模块分组导出 Supabase Schema
# 将大的 schema 文件拆分为多个小文件，便于管理和使用

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "按模块分组导出 Schema" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$DB_URL = "postgresql://postgres:postgres@127.0.0.1:54422/postgres"
$OUTPUT_DIR = "supabase/schema_modules"

# 创建输出目录
New-Item -ItemType Directory -Force -Path $OUTPUT_DIR | Out-Null

Write-Host "📁 输出目录: $OUTPUT_DIR" -ForegroundColor Cyan
Write-Host ""

# 定义模块分组
$modules = @(
    @{
        Name = "01_functions"
        Description = "数据库函数和触发器"
        Tables = @()
        Filter = "functions"
    },
    @{
        Name = "02_core_business"
        Description = "核心业务表（客户、供应商、产品、项目）"
        Tables = @(
            "customers", "customer_contacts", 
            "suppliers", "supplier_contacts", "supplier_bank_accounts",
            "products", "product_categories", "products_projects",
            "projects", "project_documents"
        )
    },
    @{
        Name = "03_rfq_quotations"
        Description = "询价和报价管理"
        Tables = @(
            "rfqs", "rfq_items", "rfq_suppliers",
            "rfq_quotations", "rfq_quotation_items",
            "quotation_ai_insights", "quotation_costing_items",
            "rfq_product_selections"
        )
    },
    @{
        Name = "04_orders"
        Description = "采购和销售订单"
        Tables = @(
            "purchase_orders", "purchase_order_items",
            "sales_orders", "sales_order_items"
        )
    },
    @{
        Name = "05_ai_agents"
        Description = "AI智能助手"
        Tables = @(
            "ai_agents", "agent_prompts", "agent_executions",
            "agent_use_cases"
        )
    },
    @{
        Name = "06_documents"
        Description = "文档和文件管理"
        Tables = @(
            "document_processing_jobs", "extracted_records",
            "files"
        )
    },
    @{
        Name = "07_services"
        Description = "物流和服务商"
        Tables = @(
            "logistics_providers", "freight_forwarders",
            "customs_brokers", "inspection_agencies",
            "insurance_companies", "service_inquiry_records"
        )
    },
    @{
        Name = "08_config"
        Description = "配置表（港口、贸易术语、认证等）"
        Tables = @(
            "ports", "incoterms", "payment_terms", 
            "shipping_methods", "container_types",
            "certifications", "audit_logs", "user_settings"
        )
    }
)

# 函数：使用 pg_dump 导出指定表
function Export-Tables {
    param(
        [string]$OutputFile,
        [array]$Tables
    )
    
    $args = @(
        $DB_URL,
        "--no-owner",
        "--no-privileges",
        "--schema=public"
    )
    
    foreach ($table in $Tables) {
        $args += "--table=public.$table"
    }
    
    $output = & pg_dump @args 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        # 添加文件头
        $header = @"
-- =====================================================
-- WedoCRM Schema Export - $(Split-Path $OutputFile -Leaf)
-- 生成时间: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
-- =====================================================

"@
        $content = $header + ($output -join "`n")
        Set-Content -Path $OutputFile -Value $content -Encoding UTF8
        return $true
    } else {
        Write-Host "  ❌ 导出失败: $($output -join "`n")" -ForegroundColor Red
        return $false
    }
}

# 函数：使用 pg_dump 导出函数
function Export-Functions {
    param([string]$OutputFile)
    
    $args = @(
        $DB_URL,
        "--no-owner",
        "--no-privileges",
        "--schema=public",
        "--section=pre-data",
        "--exclude-table=*"
    )
    
    Write-Host "  🔧 导出数据库函数..." -ForegroundColor Yellow
    $output = & pg_dump @args 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        # 过滤出函数定义
        $lines = $output -split "`n"
        $functionLines = $lines | Where-Object { 
            $_ -match "CREATE.*FUNCTION|ALTER FUNCTION|COMMENT ON FUNCTION" -or
            ($inFunction -and $_ -notmatch "^CREATE TABLE|^ALTER TABLE")
        }
        
        $header = @"
-- =====================================================
-- WedoCRM Schema Export - Functions
-- 生成时间: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
-- 包含所有数据库函数和触发器
-- =====================================================

"@
        $content = $header + ($functionLines -join "`n")
        Set-Content -Path $OutputFile -Value $content -Encoding UTF8
        return $true
    }
    return $false
}

# 检查 pg_dump 是否可用
Write-Host "🔍 检查 pg_dump 工具..." -ForegroundColor Yellow
$pgDump = Get-Command pg_dump -ErrorAction SilentlyContinue

if (-not $pgDump) {
    Write-Host "❌ 未找到 pg_dump 工具" -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 请安装 PostgreSQL 客户端工具" -ForegroundColor Yellow
    Write-Host "   下载地址: https://www.postgresql.org/download/" -ForegroundColor Gray
    exit 1
}

Write-Host "✅ pg_dump 已找到: $($pgDump.Source)" -ForegroundColor Green
Write-Host ""

# 导出各个模块
$successCount = 0
$failCount = 0

foreach ($module in $modules) {
    $outputFile = Join-Path $OUTPUT_DIR "$($module.Name).sql"
    Write-Host "📦 导出模块: $($module.Description)" -ForegroundColor Cyan
    
    if ($module.Filter -eq "functions") {
        $success = Export-Functions -OutputFile $outputFile
    } else {
        $success = Export-Tables -OutputFile $outputFile -Tables $module.Tables
    }
    
    if ($success) {
        $size = (Get-Item $outputFile).Length / 1KB
        Write-Host "  ✅ 已生成: $($module.Name).sql ($([math]::Round($size, 2)) KB)" -ForegroundColor Green
        $successCount++
    } else {
        $failCount++
    }
    Write-Host ""
}

# 生成汇总文件
Write-Host "📋 生成汇总索引文件..." -ForegroundColor Cyan
$indexContent = @"
# WedoCRM Schema 模块化文档

## 📊 导出信息
- **导出时间**: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
- **导出模块数**: $($modules.Count)
- **成功**: $successCount
- **失败**: $failCount

## 📁 模块列表

"@

foreach ($module in $modules) {
    $indexContent += @"

### $($module.Name)
**描述**: $($module.Description)  
**文件**: ``$($module.Name).sql``
"@
    if ($module.Tables -and $module.Tables.Count -gt 0) {
        $indexContent += "`n**包含表**: $($module.Tables -join ', ')`n"
    }
}

$indexContent += @"


## 🚀 使用方法

### 1. 在新环境中初始化完整数据库

``````bash
# 按顺序执行所有模块
cd supabase/schema_modules
psql -d your_database -f 01_functions.sql
psql -d your_database -f 02_core_business.sql
psql -d your_database -f 03_rfq_quotations.sql
psql -d your_database -f 04_orders.sql
psql -d your_database -f 05_ai_agents.sql
psql -d your_database -f 06_documents.sql
psql -d your_database -f 07_services.sql
psql -d your_database -f 08_config.sql
``````

### 2. 只导入特定模块

``````bash
# 例如：只导入核心业务表
psql -d your_database -f 02_core_business.sql
``````

### 3. 在 Supabase Dashboard 中使用

1. 访问 SQL Editor
2. 打开对应的模块 SQL 文件
3. 复制内容并执行

## 📝 注意事项

- 建议按编号顺序执行，因为可能存在依赖关系
- 01_functions.sql 应该最先执行（函数可能被其他模块使用）
- 执行前确保数据库为空，或使用 DROP 语句清理

"@

$indexFile = Join-Path $OUTPUT_DIR "README.md"
Set-Content -Path $indexFile -Value $indexContent -Encoding UTF8

Write-Host "✅ 索引文件已生成: README.md" -ForegroundColor Green
Write-Host ""

# 显示汇总
Write-Host "========================================" -ForegroundColor Green
Write-Host "✅ 导出完成!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "📊 统计:" -ForegroundColor Cyan
Write-Host "  - 成功: $successCount" -ForegroundColor Green
Write-Host "  - 失败: $failCount" -ForegroundColor $(if ($failCount -gt 0) { "Red" } else { "Green" })
Write-Host ""
Write-Host "📁 输出位置: $OUTPUT_DIR" -ForegroundColor Cyan
Write-Host "📖 查看 README.md 了解使用方法" -ForegroundColor Yellow
Write-Host ""

pause
