// ==================== RFQ 模块类型定义 ====================
// 基于新的数据库架构（rfq_items 作为唯一数据源）

// ==================== 核心类型 ====================

// RFQ 主表
export interface RFQ {
  id: string;
  rfq_number: string;
  title: string;
  description?: string;
  project_id?: string;
  customer_id?: string;
  currency: string;
  incoterm?: string;
  payment_terms?: string;
  expected_delivery_date?: string;
  status: 'draft' | 'sent' | 'quoted' | 'closed';
  issue_date?: string;
  response_deadline?: string;
  required_by_date?: string;
  port_of_loading?: string;
  port_of_destination?: string;
  special_instructions?: string;
  attachments?: string[];
  agent_config?: AgentConfig;  // AI Agent 配置（提示词）
  ai_analysis?: AIAnalysisResult;  // AI 分析结果
  ai_analyzed_at?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

// RFQ 产品明细（⭐唯一数据源）
export interface RFQItem {
  id: string;
  rfq_id: string;
  product_id?: string;
  product_name: string;
  product_name_cn?: string;
  description?: string;
  sku?: string;
  part_number?: string;
  quantity: number;
  unit: string;
  target_price?: number;
  currency: string;
  required_specs?: Record<string, any>;
  sort_order: number;
  remarks?: string;
  created_at: string;
}

// 供应商发送记录
export interface RFQSupplier {
  id: string;
  rfq_id: string;
  supplier_id: string;
  sent_at?: string;
  sent_to_email?: string;
  send_status: 'pending' | 'sent' | 'failed' | 'bounced';
  replied_at?: string;
  reply_status: 'pending' | 'replied' | 'declined' | 'expired';
  notes?: string;
  created_at: string;
  updated_at: string;
  // 关联数据
  supplier?: Supplier;
}

// 供应商报价主表
export interface RFQQuotation {
  id: string;
  rfq_id: string;
  supplier_id: string;
  quotation_number?: string;
  quoted_by?: string;
  quoted_at: string;
  currency: string;
  incoterm?: string;
  payment_terms?: string;
  delivery_terms?: string;
  lead_time_days?: number;
  valid_from?: string;
  valid_until?: string;
  total_amount?: number;
  status: 'received' | 'under_review' | 'selected' | 'accepted' | 'rejected' | 'expired';
  quality_score?: number;
  price_score?: number;
  delivery_score?: number;
  overall_score?: number;
  notes?: string;
  ai_analysis?: Record<string, any>;
  created_at: string;
  updated_at: string;
  // 关联数据
  supplier?: Supplier;
  items?: RFQQuotationItem[];
}

// 报价明细
export interface RFQQuotationItem {
  id: string;
  quotation_id: string;
  product_id?: string;
  product_name: string;
  product_description?: string;
  specifications?: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total_price: number;
  moq?: number;
  lead_time_days?: number;
  origin_country?: string;
  is_selected: boolean;
  selection_reason?: string;
  notes?: string;
  created_at: string;
}

// 产品选择记录
export interface RFQProductSelection {
  id: string;
  rfq_id: string;
  product_id?: string;
  rfq_item_id?: string;
  selected_quotation_id: string;
  selected_quotation_item_id: string;
  selected_supplier_id: string;
  unit_price: number;
  currency: string;
  selection_reason?: string;
  selection_notes?: string;
  selected_by: string;
  selected_at: string;
  // 关联数据
  rfq_item?: RFQItem;
  supplier?: Supplier;
}

// ==================== 扩展类型 ====================

// RFQ 详情（包含所有关联数据）
export interface RFQDetail extends RFQ {
  project?: {
    id: string;
    name: string;
    project_number: string;
  };
  customer?: {
    id: string;
    name: string;
    email: string;
  };
  items: RFQItem[];
  suppliers: RFQSupplier[];
  quotations: RFQQuotation[];
  selections: RFQProductSelection[];
}

// 供应商信息
export interface Supplier {
  id: string;
  supplier_number: string;
  name: string;
  name_cn?: string;
  email?: string;
  phone?: string;
  country: string;
  city?: string;
  address?: string;
}

// ==================== 表单类型 ====================

// 创建 RFQ 请求
export interface CreateRFQRequest {
  title: string;
  description?: string;
  project_id?: string;
  customer_id?: string;
  currency?: string;
  incoterm?: string;
  payment_terms?: string;
  expected_delivery_date?: string;
  issue_date?: string;
  response_deadline?: string;
  required_by_date?: string;
  port_of_loading?: string;
  port_of_destination?: string;
  special_instructions?: string;
  attachments?: string[];
  
  // ⭐ 产品列表
  items: Array<{
    product_id?: string;
    product_name: string;
    product_name_cn?: string;
    description?: string;
    sku?: string;
    part_number?: string;
    quantity: number;
    unit?: string;
    target_price?: number;
    currency?: string;
    required_specs?: Record<string, any>;
    remarks?: string;
    sort_order?: number;
  }>;
}

// 更新 RFQ 请求
export interface UpdateRFQRequest extends Partial<CreateRFQRequest> {
  id: string;
}

// 发送 RFQ 请求
export interface SendRFQRequest {
  supplier_ids: string[];
  email_subject?: string;
  email_body?: string;
  attachments?: string[];
}

// 提交报价请求
export interface SubmitQuotationRequest {
  supplier_id: string;
  quotation_number?: string;
  quoted_by?: string;
  currency?: string;
  incoterm?: string;
  payment_terms?: string;
  delivery_terms?: string;
  lead_time_days?: number;
  valid_until?: string;
  notes?: string;
  
  // 报价明细
  items: Array<{
    product_id?: string;
    product_name: string;
    product_description?: string;
    specifications?: string;
    quantity: number;
    unit?: string;
    unit_price: number;
    moq?: number;
    lead_time_days?: number;
    origin_country?: string;
    notes?: string;
  }>;
}

// 产品选择请求
export interface SelectProductsRequest {
  selections: Array<{
    rfq_item_id: string;
    quotation_id: string;
    quotation_item_id: string;
    supplier_id: string;
    unit_price: number;
    currency?: string;
    selection_reason?: string;
    selection_notes?: string;
  }>;
}

// ==================== AI 配置类型 ====================

// AI Agent 配置（提示词等）- 简化设计，参考 Zela CRM
export interface AgentConfig {
  enabled: boolean;
  prompt: string;  // 统一的 AI 提示词（包含角色定义、分析要求、输出格式等）
  model?: string;  // AI 模型名称，如 deepseek-chat, gpt-4
  temperature?: number;  // 创造性参数 0-2
  max_tokens?: number;  // 最大输出长度
  variables?: string[];  // 可用的变量列表，如 {{rfq_number}}, {{rfq_items}}, {{quotations}}
}

// ==================== AI 分析类型 ====================

// AI 分析结果
export interface AIAnalysisResult {
  analyzed_at: string;
  recommendations: AIRecommendation[];
  cost_analysis: CostAnalysis;
  risk_assessment: RiskAssessment;
}

// AI 推荐
export interface AIRecommendation {
  type: 'overall' | 'product';
  product_name?: string;
  rfq_item_id?: string;
  best_supplier_id: string;
  best_supplier_name: string;
  best_price: number;
  reason: string;
  alternatives?: Array<{
    supplier_id: string;
    supplier_name: string;
    price: number;
    pros: string[];
    cons: string[];
  }>;
}

// 成本分析
export interface CostAnalysis {
  recommended_total: number;
  single_supplier_best: number;
  savings_amount: number;
  savings_percentage: number;
  breakdown: Array<{
    product_name: string;
    recommended_price: number;
    best_single_price: number;
  }>;
}

// 风险评估
export interface RiskAssessment {
  risk_level: 'low' | 'medium' | 'high';
  multi_supplier_complexity: string;
  delivery_coordination: string;
  quality_consistency: string;
  recommendations: string[];
}

// ==================== 列表和分页 ====================

// RFQ 列表项
export interface RFQListItem extends RFQ {
  project_name?: string;
  customer_name?: string;
  items_count: number;
  suppliers_count: number;
  quotations_count: number;
}

// 分页参数
export interface PaginationParams {
  page: number;
  pageSize: number;
}

// 分页结果
export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// RFQ 筛选参数
export interface RFQFilters {
  status?: RFQ['status'];
  project_id?: string;
  customer_id?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
}

// ==================== API 响应类型 ====================

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
