// RFQ (Request for Quotation) Types

export interface RFQItem {
  id?: string;
  product_id?: string;
  product_name: string;
  sku?: string;
  part_number?: string;
  description?: string;
  quantity: number;
  unit: string;
  specs?: Record<string, any>;
  remarks?: string;
}

export interface RFQRecord {
  id: string;
  project_id: string;
  rfq_number: string;
  issue_date: string;
  response_deadline?: string;
  required_by_date?: string;
  sent_by: string;
  sent_at?: string;
  items: RFQItem[];
  documents?: any;
  attachments?: string[];
  currency: string;
  incoterm?: string;
  port_of_loading?: string;
  port_of_destination?: string;
  special_instructions?: string;
  status: 'Draft' | 'Sent' | 'Responded' | 'Closed' | 'Cancelled';
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface RFQSupplierRecord {
  id: string;
  rfq_id: string;
  supplier_id: string;
  supplier_name?: string;
  send_status: 'Pending' | 'Sent' | 'Failed';
  send_error?: string;
  sent_at?: string;
  reply_status: 'NoReply' | 'Replied' | 'Declined';
  replied_at?: string;
  reply_content?: string;
  reply_attachments?: any;
  quotation?: any;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface RFQFormData {
  project_id: string;
  issue_date: string;
  response_deadline?: string;
  required_by_date?: string;
  supplier_ids: string[];
  items: RFQItem[];
  currency: string;
  incoterm?: string;
  port_of_loading?: string;
  port_of_destination?: string;
  special_instructions?: string;
  attachments?: string[];
  status: 'Draft' | 'Sent';
}

export interface Supplier {
  id: string;
  supplier_number: string;
  name: string;
  name_cn?: string;
  type: string;
  country: string;
  email?: string;
  phone?: string;
  is_active: boolean;
}

// Supplier Quotation Types
export interface QuotationItem {
  rfq_item_id?: string;
  product_name: string;
  sku?: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total_price: number;
  lead_time_days?: number;
  specifications?: Record<string, any>;
  notes?: string;
}

export interface AdditionalCost {
  type: string;
  amount: number;
  description?: string;
}

export interface SupplierQuotation {
  total_price: number;
  currency: string;
  lead_time_days?: number;
  payment_terms?: string;
  shipping_terms?: string;
  incoterm?: string;
  port_of_loading?: string;
  port_of_destination?: string;
  validity_days?: number;
  items: QuotationItem[];
  additional_costs?: AdditionalCost[];
  notes?: string;
  contact_person?: string;
  contact_email?: string;
  contact_phone?: string;
}

// Extended RFQSupplierRecord with full supplier details
export interface RFQSupplierRecordWithDetails extends RFQSupplierRecord {
  suppliers?: Supplier;
}

// Quotation comparison data
export interface QuotationComparison {
  rfq: RFQRecord;
  suppliers: Array<{
    supplier: Supplier;
    record: RFQSupplierRecord;
    quotation?: SupplierQuotation;
    is_preferred?: boolean;
  }>;
}
