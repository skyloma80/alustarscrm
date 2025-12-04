// =====================================================
// 订单管理系统类型定义
// =====================================================

// ==================== 订单相关 ====================

export type OrderStatus = 
  | 'draft'           // 草稿
  | 'confirmed'       // 已确认
  | 'procurement'     // 采购中
  | 'ready_to_ship'   // 待发货
  | 'shipped'         // 已发货
  | 'delivered'       // 已交付
  | 'completed';      // 已完成

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  draft: '草稿',
  confirmed: '已确认',
  procurement: '采购中',
  ready_to_ship: '待发货',
  shipped: '已发货',
  delivered: '已交付',
  completed: '已完成'
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  draft: 'gray',
  confirmed: 'blue',
  procurement: 'yellow',
  ready_to_ship: 'purple',
  shipped: 'orange',
  delivered: 'green',
  completed: 'emerald'
};

// 订单状态流转顺序
export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'draft',
  'confirmed',
  'procurement',
  'ready_to_ship',
  'shipped',
  'delivered',
  'completed'
];

// ==================== 收付款相关 ====================

export type PaymentType = 
  | 'deposit'   // 定金
  | 'progress'  // 进度款
  | 'final'     // 尾款
  | 'full';     // 全款

export const PAYMENT_TYPE_LABELS: Record<PaymentType, string> = {
  deposit: '定金',
  progress: '进度款',
  final: '尾款',
  full: '全款'
};

export type PaymentMethod = 
  | 'T/T'
  | 'L/C'
  | 'PayPal'
  | 'Western Union'
  | 'Cash'
  | 'Other';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  'T/T': '电汇',
  'L/C': '信用证',
  'PayPal': 'PayPal',
  'Western Union': '西联汇款',
  'Cash': '现金',
  'Other': '其他'
};

export type VerificationStatus = 
  | 'pending'   // 待核实
  | 'verified'  // 已核实
  | 'rejected'; // 已拒绝

export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  pending: '待核实',
  verified: '已核实',
  rejected: '已拒绝'
};

export interface OrderPayment {
  id: string;
  order_id: string;
  payment_type: PaymentType;
  amount: number;
  currency: string;
  payment_date: string;
  payment_method?: PaymentMethod;
  bank_reference?: string;
  receiving_bank?: string;
  receipt_files?: PaymentReceiptFile[];
  verification_status: VerificationStatus;
  verified_by?: string;
  verified_at?: string;
  notes?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentReceiptFile {
  file_id: string;
  file_name: string;
  file_path: string;
}

// ==================== 发货批次相关 ====================

export type TransportMode = 
  | 'sea'     // 海运
  | 'air'     // 空运
  | 'land'    // 陆运
  | 'express'; // 快递

export const TRANSPORT_MODE_LABELS: Record<TransportMode, string> = {
  sea: '海运',
  air: '空运',
  land: '陆运',
  express: '快递'
};

export type ShipmentStatus = 
  | 'preparing'         // 准备中
  | 'customs_clearing'  // 报关中
  | 'loaded'            // 已装运
  | 'in_transit'        // 运输中
  | 'arrived'           // 已到港
  | 'delivered';        // 已交付

export const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  preparing: '准备中',
  customs_clearing: '报关中',
  loaded: '已装运',
  in_transit: '运输中',
  arrived: '已到港',
  delivered: '已交付'
};

export const SHIPMENT_STATUS_COLORS: Record<ShipmentStatus, string> = {
  preparing: 'gray',
  customs_clearing: 'yellow',
  loaded: 'blue',
  in_transit: 'purple',
  arrived: 'orange',
  delivered: 'green'
};

export type ContainerType = 
  | '20GP'
  | '40GP'
  | '40HQ'
  | '45HQ';

export const CONTAINER_TYPE_LABELS: Record<ContainerType, string> = {
  '20GP': '20英尺普通柜',
  '40GP': '40英尺普通柜',
  '40HQ': '40英尺高柜',
  '45HQ': '45英尺高柜'
};

export type BLType = 
  | 'original'  // 正本
  | 'telex'     // 电放
  | 'seaway';   // 海运单

export const BL_TYPE_LABELS: Record<BLType, string> = {
  original: '正本提单',
  telex: '电放提单',
  seaway: '海运单'
};

export interface ShipmentItem {
  product_id: string;
  product_name: string;
  product_name_cn?: string;
  quantity: number;
  unit: string;
  sku?: string;
  part_number?: string;
}

export interface LoadingPhoto {
  file_id: string;
  file_name: string;
  file_path: string;
  photo_type: 'empty_container' | 'loading' | 'loaded' | 'sealed' | 'seal_number';
}

export interface Shipment {
  id: string;
  order_id: string;
  shipment_number: string;
  batch_number: number;
  items: ShipmentItem[];
  
  // 发货信息
  shipment_date?: string;
  estimated_delivery_date?: string;
  actual_delivery_date?: string;
  
  // 运输方式
  transport_mode?: TransportMode;
  
  // 海运信息
  carrier?: string;
  vessel_name?: string;
  voyage_number?: string;
  container_number?: string;
  container_type?: ContainerType;
  seal_number?: string;
  
  // 空运信息
  flight_number?: string;
  awb_number?: string;
  
  // 港口/机场
  port_of_loading?: string;
  port_of_discharge?: string;
  
  // 提单信息
  bl_number?: string;
  bl_type?: BLType;
  bl_date?: string;
  
  // 货代信息
  freight_forwarder?: string;
  booking_number?: string;
  
  // 装运日期
  etd?: string; // 预计离港
  atd?: string; // 实际离港
  eta?: string; // 预计到港
  ata?: string; // 实际到港
  
  // 状态
  status: ShipmentStatus;
  
  // 物流追踪
  tracking_url?: string;
  
  // 装柜照片
  loading_photos?: LoadingPhoto[];
  
  // 备注
  notes?: string;
  
  // 审计字段
  created_by?: string;
  created_at: string;
  updated_at: string;
  
  // 关联数据（查询时可能包含）
  customs_clearance?: CustomsClearance;
  commercial_invoice?: Invoice;
}

// ==================== 报关相关 ====================

export type CustomsStatus = 
  | 'preparing'     // 准备中
  | 'submitted'     // 已申报
  | 'under_review'  // 审核中
  | 'inspection'    // 查验中
  | 'cleared'       // 已放行
  | 'rejected';     // 被退单

export const CUSTOMS_STATUS_LABELS: Record<CustomsStatus, string> = {
  preparing: '准备中',
  submitted: '已申报',
  under_review: '审核中',
  inspection: '查验中',
  cleared: '已放行',
  rejected: '被退单'
};

export const CUSTOMS_STATUS_COLORS: Record<CustomsStatus, string> = {
  preparing: 'gray',
  submitted: 'blue',
  under_review: 'yellow',
  inspection: 'orange',
  cleared: 'green',
  rejected: 'red'
};

export interface CustomsDocument {
  file_id: string;
  file_name: string;
  file_path: string;
  doc_type: 'commercial_invoice' | 'packing_list' | 'customs_declaration' | 'certificate_of_origin' | 'other';
}

export interface CustomsClearance {
  id: string;
  shipment_id: string;
  
  // 报关信息
  customs_declaration_number?: string;
  customs_date?: string;
  customs_office?: string;
  customs_broker?: string;
  
  // 商业发票号
  commercial_invoice_number?: string;
  
  // 报关状态
  status: CustomsStatus;
  
  // 报关流程时间线
  submitted_at?: string;
  cleared_at?: string;
  
  // 报关文档
  documents?: CustomsDocument[];
  
  // 备注
  notes?: string;
  
  // 审计字段
  created_by?: string;
  created_at: string;
  updated_at: string;
}

// ==================== 发票相关 ====================

export type InvoiceType = 
  | 'proforma'    // 形式发票
  | 'commercial'; // 商业发票

export const INVOICE_TYPE_LABELS: Record<InvoiceType, string> = {
  proforma: '形式发票（PI）',
  commercial: '商业发票（CI）'
};

export type InvoiceStatus = 
  | 'draft'      // 草稿
  | 'sent'       // 已发送
  | 'confirmed'  // 已确认
  | 'cancelled'; // 已取消

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: '草稿',
  sent: '已发送',
  confirmed: '已确认',
  cancelled: '已取消'
};

export interface InvoiceItem {
  product_id: string;
  name: string;
  name_cn?: string;
  hs_code?: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total: number;
  origin?: string; // 原产地
  sku?: string;
  part_number?: string;
}

export interface CustomerInfo {
  name: string;
  address: string;
  contact?: string;
  phone?: string;
  email?: string;
}

export interface Invoice {
  id: string;
  invoice_type: InvoiceType;
  invoice_number: string;
  order_id: string;
  shipment_id?: string; // 商业发票关联批次
  
  // 基本信息
  invoice_date: string;
  due_date?: string;
  
  // 客户信息（快照）
  customer_info: CustomerInfo;
  
  // 产品明细
  items: InvoiceItem[];
  
  // 金额
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  currency: string;
  
  // 付款条款
  payment_terms?: string;
  
  // 贸易条款
  incoterm?: string;
  delivery_terms?: string;
  
  // 状态
  status: InvoiceStatus;
  
  // 发票文件
  file_path?: string;
  
  // 备注
  notes?: string;
  
  // 审计字段
  created_by?: string;
  created_at: string;
  updated_at: string;
}

// ==================== 文档要求配置 ====================

export interface DocumentRequirement {
  id: string;
  order_status: OrderStatus;
  document_type: string;
  document_name: string;
  is_required: boolean;
  sort_order: number;
  description?: string;
  created_at: string;
}

// ==================== 文档检查结果 ====================

export interface DocumentCheckResult {
  order_status: OrderStatus;
  required_documents: DocumentRequirement[];
  uploaded_documents: string[]; // 已上传的文档类型
  missing_documents: DocumentRequirement[]; // 缺失的必需文档
  is_complete: boolean; // 文档是否齐全
}

// ==================== 工具函数 ====================

// 获取下一个状态
export function getNextStatus(currentStatus: OrderStatus): OrderStatus | null {
  const currentIndex = ORDER_STATUS_FLOW.indexOf(currentStatus);
  if (currentIndex === -1 || currentIndex === ORDER_STATUS_FLOW.length - 1) {
    return null;
  }
  return ORDER_STATUS_FLOW[currentIndex + 1];
}

// 获取上一个状态
export function getPreviousStatus(currentStatus: OrderStatus): OrderStatus | null {
  const currentIndex = ORDER_STATUS_FLOW.indexOf(currentStatus);
  if (currentIndex <= 0) {
    return null;
  }
  return ORDER_STATUS_FLOW[currentIndex - 1];
}

// 判断是否可以推进到目标状态
export function canAdvanceToStatus(currentStatus: OrderStatus, targetStatus: OrderStatus): boolean {
  const currentIndex = ORDER_STATUS_FLOW.indexOf(currentStatus);
  const targetIndex = ORDER_STATUS_FLOW.indexOf(targetStatus);
  return targetIndex === currentIndex + 1;
}

// 获取状态进度百分比
export function getStatusProgress(status: OrderStatus): number {
  const index = ORDER_STATUS_FLOW.indexOf(status);
  if (index === -1) return 0;
  return Math.round((index / (ORDER_STATUS_FLOW.length - 1)) * 100);
}
