# RFQ (Request for Quotation) Feature Guide

## Overview

The RFQ feature allows you to send quotation requests to multiple suppliers, track their responses, and manage the entire supplier quotation process from a single interface.

## Features Implemented

### 1. **Database Schema**
- Extended `rfq_records` table with new fields:
  - `issue_date`: Date when RFQ is issued
  - `response_deadline`: Deadline for supplier responses
  - `required_by_date`: Date when products are needed
  - `special_instructions`: Additional terms and instructions
  - `attachments`: Supporting documents

- `rfq_supplier_records` table tracks:
  - Which suppliers received the RFQ
  - Send status (Pending, Sent, Failed)
  - Reply status (NoReply, Replied, Declined)
  - Timestamps and quotation data

### 2. **API Endpoints**

#### GET `/api/rfqs`
Get list of RFQs with optional filters:
- `project_id`: Filter by project
- `status`: Filter by status (Draft, Sent, Responded, Closed, Cancelled)

#### POST `/api/rfqs`
Create new RFQ with:
- Project information
- Supplier selection (multiple)
- Item list
- Dates and terms
- Attachments

#### GET `/api/rfqs/[id]`
Get detailed RFQ information including:
- All RFQ details
- Associated suppliers and their status
- Item list
- Project information

#### PATCH `/api/rfqs/[id]`
Update existing RFQ

#### DELETE `/api/rfqs/[id]`
Delete RFQ

### 3. **User Interface**

#### RFQ List Page (`/rfqs`)
- View all RFQs in a table format
- Filter by status
- Search by RFQ number or customer name
- Quick access to create new RFQ
- Status badges with color coding
- Shows supplier count for each RFQ

#### Create RFQ Page (`/rfqs/new`)
- Auto-generated RFQ number
- Date pickers for issue date, response deadline, and required-by date
- Multi-select supplier picker with badge display
- Dynamic item list with add/remove functionality
- Special instructions textarea
- File upload area for attachments
- Save as Draft or Send RFQ options

#### RFQ Detail Page (`/rfqs/[id]`)
- Complete RFQ information display
- Basic information card (project, customer, dates)
- Requested items table
- Supplier tracking table showing:
  - Send status
  - Reply status
  - Contact information
  - Timestamps
- Special instructions section
- Attachments list
- Edit and Delete actions

## Database Migration

**Important:** Run the following migration before using the RFQ feature:

```bash
# Navigate to your project root
cd d:\windsurf_wokespace\WedoCRM

# Run the migration using Supabase CLI
npx supabase db push
```

Or manually run the migration file:
```sql
-- File: supabase/migrations/011_extend_rfq_tables.sql
```

This migration adds:
- New fields to `rfq_records` table
- Indexes for better query performance
- Comments for status field documentation

## Usage Workflow

### 1. Create New RFQ
1. Navigate to `/rfqs` page
2. Click "New RFQ" button
3. Select project (required) - pass `?project_id=xxx` in URL
4. Fill in dates:
   - Issue date (auto-filled with today)
   - Response deadline (optional)
   - Required by date (optional)
5. Select suppliers from dropdown
   - Multiple suppliers can be selected
   - Selected suppliers appear as badges
6. Add items:
   - Enter item name/description
   - Enter SKU/Part number
   - Specify quantity
   - Click "Add Item" for multiple items
7. Add special instructions (optional)
8. Upload supporting documents (optional)
9. Choose action:
   - **Save as Draft**: Save for later editing
   - **Send RFQ**: Mark as sent and notify suppliers

### 2. View RFQ List
- All RFQs are displayed in a sortable table
- Use search to find specific RFQs
- Filter by status to see drafts, sent, responded, etc.
- Click any row to view details

### 3. View RFQ Details
- See complete RFQ information
- Track supplier responses
- View which suppliers have replied
- Check timestamps for sent and replied dates
- Edit or delete RFQ as needed

## Status Definitions

### RFQ Status
- **Draft**: RFQ created but not sent yet
- **Sent**: RFQ sent to suppliers
- **Responded**: At least one supplier has responded
- **Closed**: RFQ process completed
- **Cancelled**: RFQ cancelled

### Supplier Send Status
- **Pending**: Not yet sent to this supplier
- **Sent**: Successfully sent to supplier
- **Failed**: Failed to send (with error message)

### Supplier Reply Status
- **NoReply**: Waiting for supplier response
- **Replied**: Supplier has submitted quotation
- **Declined**: Supplier declined to quote

## Integration Points

### With Projects
- RFQs are linked to projects
- Can filter RFQs by project
- Project information displayed in RFQ details

### With Suppliers
- Multiple suppliers can be selected per RFQ
- Supplier contact information is displayed
- Track individual supplier response status

### With Products
- Items can be selected from product library (future enhancement)
- Product details auto-filled from library
- Item specifications tracked in RFQ

## Future Enhancements

1. **Email Integration**
   - Automatically send RFQ emails to suppliers
   - Email templates for RFQ notifications
   - Attachment handling in emails

2. **Supplier Portal**
   - Allow suppliers to view RFQs online
   - Submit quotations through web interface
   - Upload supporting documents

3. **Quotation Comparison**
   - Side-by-side comparison of supplier quotes
   - Automatic best price highlighting
   - Score suppliers based on response time and pricing

4. **Import/Export**
   - Import items from Excel/CSV
   - Export RFQ to PDF
   - Generate comparison reports

5. **Workflow Automation**
   - Auto-reminders for response deadlines
   - Approval workflow for RFQ creation
   - Notifications for supplier responses

## Technical Notes

### Type Definitions
Located in: `lib/types/rfq.ts`
- `RFQRecord`: Main RFQ entity
- `RFQSupplierRecord`: Supplier tracking
- `RFQItem`: Item within RFQ
- `RFQFormData`: Form submission data

### Components Used
- Shadcn/ui components for consistent UI
- MainLayout wrapper for authentication
- Responsive design for mobile/tablet/desktop

### API Authentication
- All API routes require user authentication
- Uses Supabase auth with server-side client
- Row-level security policies apply (to be configured)

## Troubleshooting

### "Project ID is required" error
- Ensure you pass `?project_id=xxx` when creating RFQ
- Or update the form to allow project selection

### Suppliers not loading
- Check `/api/suppliers` endpoint is working
- Verify `is_active` filter on suppliers
- Ensure user has permission to view suppliers

### Database errors
- Run the migration: `011_extend_rfq_tables.sql`
- Check Supabase connection
- Verify environment variables are set

## Related Documentation
- [Database Schema](../supabase/migrations/001_initial_schema_complete.sql)
- [API Routes](../app/api/rfqs/)
- [Type Definitions](../lib/types/rfq.ts)
