# Database Table Schemas

**Generated**: 2025-12-07 21:48:55  
**Total Tables**: 53

## 📋 Quick Reference

This directory contains the complete schema definitions for all database tables. Each file includes:
- Column definitions with data types
- Primary keys
- Unique constraints
- Foreign key relationships
- Indexes

## 📁 File List

### Configuration & Settings
- `app_config.sql` - Application configuration
- `user_settings.sql` - User preferences and settings

### Customer Management
- `customers.sql` - Customer master data
- `customer_contacts.sql` - Customer contact persons
- `leads.sql` - Sales leads

### Supplier Management
- `suppliers.sql` - Supplier master data
- `supplier_contacts.sql` - Supplier contact persons
- `supplier_bank_accounts.sql` - Supplier banking information

### Product Management
- `products.sql` - Product catalog
- `product_categories.sql` - Product categorization
- `product_cost_history.sql` - Historical cost tracking
- `products_projects.sql` - Product-project associations

### Project Management
- `projects.sql` - Project master data

### RFQ (Request for Quotation)
- `rfqs.sql` - RFQ master records
- `rfq_items.sql` - RFQ line items
- `rfq_suppliers.sql` - RFQ supplier invitations
- `rfq_quotations.sql` - Supplier quotations for RFQs
- `rfq_quotation_items.sql` - Quotation line items
- `rfq_product_selections.sql` - Product selections in RFQ

### Quotations
- `quotations.sql` - Customer quotation master
- `quotation_items.sql` - Quotation line items
- `quotation_cost_allocations.sql` - Cost breakdown
- `quotation_pricing_history.sql` - Price change history
- `quotation_drafts.sql` - Draft quotations
- `quotation_ai_insights.sql` - AI-generated insights
- `quotation_service_inquiries.sql` - Service-related quotations

### Sales Orders
- `orders.sql` - Sales order master
- `order_items.sql` - Order line items
- `order_payments.sql` - Customer payments
- `order_cost_allocations.sql` - Order cost breakdown
- `order_document_requirements.sql` - Required documents per order status

### Purchase Orders
- `purchase_orders.sql` - Purchase order master
- `purchase_order_items.sql` - PO line items
- `purchase_order_payments.sql` - Supplier payments

### Invoices
- `invoices.sql` - Proforma invoices (PI) and commercial invoices

### Logistics & Shipping
- `shipments.sql` - Shipment tracking
- `customs_clearance.sql` - Customs clearance records
- `freight_forwarders.sql` - Freight forwarder directory
- `shipping_lines.sql` - Shipping line directory
- `logistics_providers.sql` - Logistics provider directory
- `customs_brokers.sql` - Customs broker directory
- `inspection_agencies.sql` - Inspection agency directory
- `insurance_companies.sql` - Insurance company directory

### Reference Data
- `payment_terms.sql` - Payment term definitions
- `incoterm_cost_templates.sql` - Incoterm cost templates
- `ports.sql` - Port directory
- `certifications.sql` - Product certifications

### File Management
- `files.sql` - File storage metadata

### Templates & Utilities
- `templates.sql` - Document templates
- `audit_logs.sql` - Audit trail
- `service_inquiry_records.sql` - Service inquiry tracking
- `document_processing_jobs.sql` - Background job processing
- `extracted_records.sql` - Data extraction records

## 🔍 How to Use

### View a Single Table
```bash
# Open the specific table file
cat docs/database/schemas/orders.sql
```

### View All Tables
```bash
# The summary file contains all tables
cat docs/database/schemas/00_ALL_TABLES.sql
```

### Search for Specific Fields
```bash
# Example: Find all tables with 'status' field
grep -r "status" docs/database/schemas/*.sql
```

### Compare Changes
```bash
# After making migrations, re-export and compare
git diff docs/database/schemas/
```

## 🔄 Updating Schemas

When you make database changes:

```powershell
# Re-run the export script
.\scripts\export-schemas-v2.ps1
```

This will regenerate all schema files with the latest structure.

## 📊 Table Statistics

| Category | Count |
|----------|-------|
| Customer Management | 3 |
| Supplier Management | 3 |
| Product Management | 4 |
| RFQ System | 6 |
| Quotation System | 7 |
| Order Management | 8 |
| Purchase Orders | 3 |
| Logistics | 9 |
| Reference Data | 5 |
| System | 5 |
| **Total** | **53** |

## 🎯 Key Tables to Review

### Core Business Flow
1. `rfqs.sql` → RFQ creation
2. `rfq_quotations.sql` → Supplier quotations
3. `quotations.sql` → Customer quotations
4. `orders.sql` → Sales orders
5. `purchase_orders.sql` → Purchase orders
6. `shipments.sql` → Logistics
7. `invoices.sql` → Invoicing

### Master Data
- `customers.sql`
- `suppliers.sql`
- `products.sql`
- `projects.sql`

### Financial
- `order_payments.sql`
- `purchase_order_payments.sql`
- `invoices.sql`

## ⚙️ Technical Notes

- All tables use `text` type for IDs (UUID format)
- Timestamps are `timestamp with time zone`
- JSON fields use `jsonb` type for better indexing
- Foreign keys enforce referential integrity
- Indexes optimize common query patterns

## 📝 Maintenance

- Export frequency: After major migrations
- Version control: Optional (can be gitignored if too large)
- Review: Use for documentation and code reviews
