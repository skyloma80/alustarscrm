/**
 * Incoterm 费用项配置
 * 定义不同贸易条款下适用的费用项
 */

// 费用项分类
export type CostCategory = 
  | 'PRODUCT_COST'      // 产品成本
  | 'PRODUCTION'        // 生产相关
  | 'LOGISTICS'         // 物流相关
  | 'CUSTOMS'           // 报关相关
  | 'INSURANCE'         // 保险相关
  | 'FINANCIAL'         // 财务相关
  | 'OTHER'             // 其他

// 费用项定义
export interface CostItemDefinition {
  code: string
  name_cn: string
  name_en: string
  category: CostCategory
  unit: string
  description?: string
}

// 所有费用项的定义
const COST_ITEM_DEFINITIONS: Record<string, CostItemDefinition> = {
  // 产品成本
  PRODUCT_COST: {
    code: 'PRODUCT_COST',
    name_cn: '产品成本',
    name_en: 'Product Cost',
    category: 'PRODUCT_COST',
    unit: '项',
    description: '产品采购成本',
  },

  // 生产相关
  PACKAGING: {
    code: 'PACKAGING',
    name_cn: '包装费',
    name_en: 'Packaging',
    category: 'PRODUCTION',
    unit: '项',
  },
  LABELING: {
    code: 'LABELING',
    name_cn: '贴标费',
    name_en: 'Labeling',
    category: 'PRODUCTION',
    unit: '项',
  },
  INSPECTION: {
    code: 'INSPECTION',
    name_cn: '质检费',
    name_en: 'Inspection',
    category: 'PRODUCTION',
    unit: '项',
  },

  // 物流相关
  INLAND_FREIGHT: {
    code: 'INLAND_FREIGHT',
    name_cn: '内陆运费',
    name_en: 'Inland Freight',
    category: 'LOGISTICS',
    unit: '项',
  },
  LOADING: {
    code: 'LOADING',
    name_cn: '装货费',
    name_en: 'Loading',
    category: 'LOGISTICS',
    unit: '项',
  },
  THC: {
    code: 'THC',
    name_cn: '码头操作费',
    name_en: 'Terminal Handling Charge',
    category: 'LOGISTICS',
    unit: '项',
  },
  OCEAN_FREIGHT: {
    code: 'OCEAN_FREIGHT',
    name_cn: '海运费',
    name_en: 'Ocean Freight',
    category: 'LOGISTICS',
    unit: '项',
  },
  AIR_FREIGHT: {
    code: 'AIR_FREIGHT',
    name_cn: '空运费',
    name_en: 'Air Freight',
    category: 'LOGISTICS',
    unit: '项',
  },
  UNLOADING: {
    code: 'UNLOADING',
    name_cn: '卸货费',
    name_en: 'Unloading',
    category: 'LOGISTICS',
    unit: '项',
  },
  DESTINATION_FREIGHT: {
    code: 'DESTINATION_FREIGHT',
    name_cn: '目的地运费',
    name_en: 'Destination Freight',
    category: 'LOGISTICS',
    unit: '项',
  },

  // 报关相关
  EXPORT_CUSTOMS: {
    code: 'EXPORT_CUSTOMS',
    name_cn: '出口报关费',
    name_en: 'Export Customs',
    category: 'CUSTOMS',
    unit: '项',
  },
  IMPORT_CUSTOMS: {
    code: 'IMPORT_CUSTOMS',
    name_cn: '进口报关费',
    name_en: 'Import Customs',
    category: 'CUSTOMS',
    unit: '项',
  },
  CUSTOMS_DUTY: {
    code: 'CUSTOMS_DUTY',
    name_cn: '关税',
    name_en: 'Customs Duty',
    category: 'CUSTOMS',
    unit: '项',
  },

  // 保险相关
  INSURANCE: {
    code: 'INSURANCE',
    name_cn: '保险费',
    name_en: 'Insurance',
    category: 'INSURANCE',
    unit: '项',
  },

  // 财务相关
  BANK_CHARGES: {
    code: 'BANK_CHARGES',
    name_cn: '银行费用',
    name_en: 'Bank Charges',
    category: 'FINANCIAL',
    unit: '项',
  },
  EXCHANGE_LOSS: {
    code: 'EXCHANGE_LOSS',
    name_cn: '汇兑损失',
    name_en: 'Exchange Loss',
    category: 'FINANCIAL',
    unit: '项',
  },

  // 其他
  OTHER: {
    code: 'OTHER',
    name_cn: '其他费用',
    name_en: 'Other',
    category: 'OTHER',
    unit: '项',
  },
}

// 不同 Incoterm 适用的费用项
const INCOTERM_COST_ITEMS: Record<string, string[]> = {
  // EXW - Ex Works（工厂交货）
  EXW: [
    'PRODUCT_COST',
    'PACKAGING',
    'LABELING',
    'INSPECTION',
  ],

  // FCA - Free Carrier（货交承运人）
  FCA: [
    'PRODUCT_COST',
    'PACKAGING',
    'LABELING',
    'INSPECTION',
    'INLAND_FREIGHT',
    'EXPORT_CUSTOMS',
  ],

  // FAS - Free Alongside Ship（船边交货）
  FAS: [
    'PRODUCT_COST',
    'PACKAGING',
    'LABELING',
    'INSPECTION',
    'INLAND_FREIGHT',
    'EXPORT_CUSTOMS',
  ],

  // FOB - Free On Board（船上交货）
  FOB: [
    'PRODUCT_COST',
    'PACKAGING',
    'LABELING',
    'INSPECTION',
    'INLAND_FREIGHT',
    'LOADING',
    'THC',
    'EXPORT_CUSTOMS',
  ],

  // CFR - Cost and Freight（成本加运费）
  CFR: [
    'PRODUCT_COST',
    'PACKAGING',
    'LABELING',
    'INSPECTION',
    'INLAND_FREIGHT',
    'LOADING',
    'THC',
    'OCEAN_FREIGHT',
    'EXPORT_CUSTOMS',
  ],

  // CIF - Cost, Insurance and Freight（成本、保险费加运费）
  CIF: [
    'PRODUCT_COST',
    'PACKAGING',
    'LABELING',
    'INSPECTION',
    'INLAND_FREIGHT',
    'LOADING',
    'THC',
    'OCEAN_FREIGHT',
    'INSURANCE',
    'EXPORT_CUSTOMS',
  ],

  // CPT - Carriage Paid To（运费付至）
  CPT: [
    'PRODUCT_COST',
    'PACKAGING',
    'LABELING',
    'INSPECTION',
    'INLAND_FREIGHT',
    'LOADING',
    'OCEAN_FREIGHT',
    'EXPORT_CUSTOMS',
  ],

  // CIP - Carriage and Insurance Paid To（运费、保险费付至）
  CIP: [
    'PRODUCT_COST',
    'PACKAGING',
    'LABELING',
    'INSPECTION',
    'INLAND_FREIGHT',
    'LOADING',
    'OCEAN_FREIGHT',
    'INSURANCE',
    'EXPORT_CUSTOMS',
  ],

  // DAP - Delivered At Place（目的地交货）
  DAP: [
    'PRODUCT_COST',
    'PACKAGING',
    'LABELING',
    'INSPECTION',
    'INLAND_FREIGHT',
    'LOADING',
    'THC',
    'OCEAN_FREIGHT',
    'INSURANCE',
    'EXPORT_CUSTOMS',
    'UNLOADING',
    'DESTINATION_FREIGHT',
  ],

  // DPU - Delivered at Place Unloaded（卸货地交货）
  DPU: [
    'PRODUCT_COST',
    'PACKAGING',
    'LABELING',
    'INSPECTION',
    'INLAND_FREIGHT',
    'LOADING',
    'THC',
    'OCEAN_FREIGHT',
    'INSURANCE',
    'EXPORT_CUSTOMS',
    'UNLOADING',
  ],

  // DDP - Delivered Duty Paid（完税后交货）
  DDP: [
    'PRODUCT_COST',
    'PACKAGING',
    'LABELING',
    'INSPECTION',
    'INLAND_FREIGHT',
    'LOADING',
    'THC',
    'OCEAN_FREIGHT',
    'INSURANCE',
    'EXPORT_CUSTOMS',
    'UNLOADING',
    'DESTINATION_FREIGHT',
    'IMPORT_CUSTOMS',
    'CUSTOMS_DUTY',
  ],
}

/**
 * 获取指定 Incoterm 适用的费用项代码列表
 */
export function getCostItemsByIncoterm(incoterm: string): string[] {
  const normalizedIncoterm = incoterm.toUpperCase()
  return INCOTERM_COST_ITEMS[normalizedIncoterm] || INCOTERM_COST_ITEMS.FOB
}

/**
 * 获取费用项的定义
 */
export function getCostItemDefinition(code: string): CostItemDefinition | undefined {
  return COST_ITEM_DEFINITIONS[code]
}

/**
 * 获取所有费用项定义
 */
export function getAllCostItemDefinitions(): Record<string, CostItemDefinition> {
  return COST_ITEM_DEFINITIONS
}

/**
 * 获取指定分类的费用项
 */
export function getCostItemsByCategory(category: CostCategory): CostItemDefinition[] {
  return Object.values(COST_ITEM_DEFINITIONS).filter(item => item.category === category)
}
