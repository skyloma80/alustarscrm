// RFQ (Request for Quotation) Types

export interface RFQItem {
  id?: string;
  product_id?: string;
  product_name: string;
  product_name_cn?: string;
  sku?: string;
  part_number?: string;
  description?: string;
  quantity: number;
  unit: string;
  target_price?: number;
  currency?: string;
  required_specs?: Record<string, any>;
  specs?: Record<string, any>;
  sort_order?: number;
  remarks?: string;
}

// AI分析结果类型
export interface AIAnalysisMetadata {
  model: string;
  temperature?: number;
  analyzed_at: string;
  version: string;
  quotations_count: number;
}

export interface AIItemRecommendation {
  item_name: string;
  best_supplier_id: string;
  best_supplier_name: string;
  unit_price: number;
  reason: string;
  alternatives?: Array<{
    supplier_id: string;
    supplier_name: string;
    unit_price: number;
    note: string;
  }>;
}

export interface AICostAnalysis {
  recommended_plan_total: number;
  single_supplier_min_total: number;
  savings: number;
  savings_percentage: number;
}

export interface AIRiskAssessment {
  multi_supplier_complexity: string;
  recommendation: string;
}

export interface AIAnalysisResult {
  overall_recommendation: {
    best_supplier_id: string;
    best_supplier_name: string;
    reason: string;
  };
  item_recommendations: AIItemRecommendation[];
  cost_analysis: AICostAnalysis;
  risk_assessment: AIRiskAssessment;
  analysis_metadata?: AIAnalysisMetadata;
}

export interface RFQRecord {
  id: string;
  project_id: string;
  customer_id?: string;
  rfq_number: string;
  title: string;
  description?: string;
  issue_date: string;
  response_deadline?: string;
  required_by_date?: string;
  created_by: string;
  sent_at?: string;
  items: RFQItem[];
  documents?: any;
  attachments?: string[];
  currency: string;
  incoterm?: string;
  payment_terms?: string;
  port_of_loading?: string;
  port_of_destination?: string;
  special_instructions?: string;
  status: 'draft' | 'sent' | 'quoted' | 'closed';
  notes?: string;
  ai_analysis?: AIAnalysisResult; // AI分析结果
  ai_analyzed_at?: string; // AI分析时间
  agent_config?: any; // AI Agent配置
  created_at: string;
  updated_at: string;
}

export interface RFQSupplierRecord {
  id: string;
  rfq_id: string;
  supplier_id: string;
  quotation?: SupplierQuotation | null;
  send_status: 'pending' | 'sent' | 'failed' | 'bounced';
  send_error?: string;
  sent_at?: string;
  reply_status: 'pending' | 'replied' | 'declined' | 'expired';
  replied_at?: string;
  reply_content?: string;
  reply_attachments?: any;
  quotation_source?: string;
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
  part_number?: string;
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
  delivery_terms?: string;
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
