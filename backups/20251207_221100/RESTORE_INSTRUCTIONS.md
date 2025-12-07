# Database Restore Instructions

**Backup Date**: 2025-12-07 22:11:05  
**Database**: postgres  
**Tables**: 53

## Quick Restore

### Option 1: Use Supabase db reset (Recommended)
```powershell
# This will recreate all tables from migrations
supabase db reset
```

### Option 2: Manual CSV Import

```powershell
# Set password
${env:PGPASSWORD} = "postgres"

# Import each table
cd data
Get-ChildItem *.csv | ForEach-Object {
    $table = $_.BaseName
    Write-Host "Importing $table..."
    psql -h localhost -p 54422 -U postgres -d postgres -c "\COPY $table FROM '$($_.FullName)' WITH CSV HEADER"
}
```

## Backup Contents

### 1. Data Files (CSV)
Located in `data/` directory:- `app_config.csv`
- `audit_logs.csv`
- `certifications.csv`
- `customer_contacts.csv`
- `customers.csv`
- `customs_brokers.csv`
- `customs_clearance.csv`
- `document_processing_jobs.csv`
- `extracted_records.csv`
- `files.csv`
- `freight_forwarders.csv`
- `incoterm_cost_templates.csv`
- `inspection_agencies.csv`
- `insurance_companies.csv`
- `invoices.csv`
- `leads.csv`
- `logistics_providers.csv`
- `order_cost_allocations.csv`
- `order_document_requirements.csv`
- `order_items.csv`
- `order_payments.csv`
- `orders.csv`
- `payment_terms.csv`
- `ports.csv`
- `product_categories.csv`
- `product_cost_history.csv`
- `products.csv`
- `products_projects.csv`
- `projects.csv`
- `purchase_order_items.csv`
- `purchase_order_payments.csv`
- `purchase_orders.csv`
- `quotation_ai_insights.csv`
- `quotation_cost_allocations.csv`
- `quotation_drafts.csv`
- `quotation_items.csv`
- `quotation_pricing_history.csv`
- `quotation_service_inquiries.csv`
- `quotations.csv`
- `rfq_items.csv`
- `rfq_product_selections.csv`
- `rfq_quotation_items.csv`
- `rfq_quotations.csv`
- `rfq_suppliers.csv`
- `rfqs.csv`
- `service_inquiry_records.csv`
- `shipments.csv`
- `shipping_lines.csv`
- `supplier_bank_accounts.csv`
- `supplier_contacts.csv`
- `suppliers.csv`
- `templates.csv`
- `user_settings.csv`

### 2. Schema Export
- `schema_export.sql` - Table structures

## Important Notes

鈿狅笍 **Before Restoring**:
1. Make sure Supabase is running (`supabase start`)
2. Backup current data if needed
3. Schema must be created before importing data

鉁?**Recommended Restore Process**:
1. Run `supabase db reset` to recreate schema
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

All 53 tables have been backed up.
