# Database Migration Files

**Generated**: 2025-12-08 09:50:00  
**Total Migrations**: 55

## 馃殌 Quick Start

### Execute All Migrations
```powershell
# Run the execution script
cd docs\database\migrations-ordered
.\run-all-migrations.ps1
```

### Execute Individual Migration
```powershell
psql -h localhost -p 54422 -U postgres -d postgres -f 001_quotation_pricing_history.sql
```

### Execute Complete Schema
```bash
psql -h localhost -p 54422 -U postgres -d postgres -f ../schemas-ordered/00_COMPLETE_SCHEMA.sql
```

## 馃搵 Tables by Dependency Level

### Level 0 (Base Tables - No Dependencies)

- `001_app_config.sql` - `app_config`
- `002_audit_logs.sql` - `audit_logs`
- `003_certifications.sql` - `certifications`
- `004_customers.sql` - `customers`
- `005_customs_brokers.sql` - `customs_brokers`
- `006_files.sql` - `files`
- `007_freight_forwarders.sql` - `freight_forwarders`
- `008_incoterm_cost_templates.sql` - `incoterm_cost_templates`
- `009_inspection_agencies.sql` - `inspection_agencies`
- `010_insurance_companies.sql` - `insurance_companies`
- `011_logistics_providers.sql` - `logistics_providers`
- `012_order_document_requirements.sql` - `order_document_requirements`
- `013_payment_terms.sql` - `payment_terms`
- `014_ports.sql` - `ports`
- `015_product_categories.sql` - `product_categories`
- `016_service_inquiry_records.sql` - `service_inquiry_records`
- `017_shipping_lines.sql` - `shipping_lines`
- `018_suppliers.sql` - `suppliers`
- `019_templates.sql` - `templates`
- `020_user_settings.sql` - `user_settings`

### Level 1

- `021_customer_contacts.sql` - `customer_contacts`
- `022_leads.sql` - `leads`
- `023_projects.sql` - `projects`
- `024_supplier_bank_accounts.sql` - `supplier_bank_accounts`
- `025_supplier_contacts.sql` - `supplier_contacts`

### Level 2

- `026_document_processing_jobs.sql` - `document_processing_jobs`
- `027_products.sql` - `products`
- `028_quotations.sql` - `quotations`
- `029_rfqs.sql` - `rfqs`

### Level 3

- `030_extracted_records.sql` - `extracted_records`
- `031_orders.sql` - `orders`
- `032_quotation_ai_insights.sql` - `quotation_ai_insights`
- `033_quotation_drafts.sql` - `quotation_drafts`
- `034_quotation_items.sql` - `quotation_items`
- `035_quotation_pricing_history.sql` - `quotation_pricing_history`
- `036_rfq_items.sql` - `rfq_items`
- `037_rfq_quotations.sql` - `rfq_quotations`
- `038_rfq_suppliers.sql` - `rfq_suppliers`

### Level 4

- `039_order_cost_allocations.sql` - `order_cost_allocations`
- `040_order_items.sql` - `order_items`
- `041_order_payments.sql` - `order_payments`
- `042_purchase_orders.sql` - `purchase_orders`
- `043_quotation_cost_allocations.sql` - `quotation_cost_allocations`
- `044_quotation_service_inquiries.sql` - `quotation_service_inquiries`
- `045_rfq_quotation_items.sql` - `rfq_quotation_items`
- `046_shipments.sql` - `shipments`

### Level 5

- `047_customs_clearance.sql` - `customs_clearance`
- `048_invoices.sql` - `invoices`
- `049_product_cost_history.sql` - `product_cost_history`
- `050_products_projects.sql` - `products_projects`
- `051_purchase_order_items.sql` - `purchase_order_items`
- `052_purchase_order_payments.sql` - `purchase_order_payments`
- `053_rfq_product_selections.sql` - `rfq_product_selections`

### Level 6

- `054_tasks.sql` - `tasks`
- `055_task_templates.sql` - `task_templates`


## 馃摑 File Naming Convention

- **Format**: `{Number}_{TableName}.sql`
- **Number**: 3-digit sequence (001, 002, 003...)
- **TableName**: Exact table name from database

## 鉁?Migration Best Practices

1. **Sequential Execution**: Always run migrations in number order (001 鈫?002 鈫?003...)
2. **Dependency Order**: Lower numbers have fewer dependencies, higher numbers depend on lower ones
3. **Backup First**: Always backup your database before running migrations
4. **Test Locally**: Test on development environment first
5. **One Direction**: These are schema exports, not reversible migrations

## 馃敘 Execution Order

### Level 0 (No Dependencies)
Base tables with no foreign key dependencies. Can be created in any order within this level.

### Level 1
Tables that depend only on Level 0 tables.

### Level 2
Tables that depend on Level 0 and/or Level 1 tables.

### Level 3-5
Higher dependency levels. Must be created after all lower levels.

## 馃搨 Related Files

- `../schemas-ordered/00_COMPLETE_SCHEMA.sql` - Complete schema in one file
- `../schemas-ordered/DEPENDENCY_MAP.md` - Visual dependency map
- `../../migrations/` - Historical migration files
- `../../schemas/` - Individual table schemas (alphabetical)

## 馃洜锔?Troubleshooting

### Foreign Key Errors
If you get foreign key constraint errors:
1. Check you're running migrations in order (001, 002, 003...)
2. Ensure all referenced tables exist
3. Check dependency level - lower levels must be created first

### Table Already Exists
If table already exists:
```sql
DROP TABLE IF EXISTS table_name CASCADE;
```
Then rerun the migration.

