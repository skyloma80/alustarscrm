/**
 * 贸易条款费用项映射配置
 * Incoterms Cost Items Configuration
 * 
 * 根据国际贸易术语解释通则(Incoterms 2020)定义
 * 每种贸易条款规定了买卖双方的费用责任分界点
 */

// 费用项类型定义
export type CostItemCode = 
  // 生产与备货阶段
  | 'PRODUCT_COST'           // 产品成本
  | 'QC_INSPECTION'          // 质检费用
  | 'CERTIFICATION'          // 产品认证
  | 'LABELING'               // 标签制作
  | 'PACKAGING'              // 包装费用
  
  // 国内物流阶段
  | 'INLAND_FREIGHT'         // 国内运输
  | 'WAREHOUSE_FEE'          // 仓储费用
  | 'LOADING_FEE'            // 装卸费用
  | 'PALLETIZING'            // 打托费用
  
  // 报关与清关
  | 'CUSTOMS_EXPORT'         // 出口报关
  | 'COMMODITY_INSPECTION'   // 商检费用
  | 'FUMIGATION'             // 熏蒸费用
  | 'CERTIFICATE_ORIGIN'     // 产地证
  
  // 港口费用
  | 'THC'                    // 码头操作费(Terminal Handling Charge)
  | 'DOC_FEE'                // 文件费
  | 'VGM_FEE'                // 称重费(Verified Gross Mass)
  | 'SEAL_FEE'               // 铅封费
  
  // 国际运输
  | 'OCEAN_FREIGHT'          // 海运费
  | 'AIR_FREIGHT'            // 空运费
  | 'BUNKER_FEE'             // 燃油附加费
  | 'PEAK_SEASON_SURCHARGE'  // 旺季附加费
  | 'EMERGENCY_FEE'          // 紧急费用
  
  // 保险
  | 'CARGO_INSURANCE'        // 货物保险
  
  // 目的港费用
  | 'IMPORT_CUSTOMS'         // 进口清关
  | 'IMPORT_TAX'             // 进口关税
  | 'DESTINATION_THC'        // 目的港码头费
  | 'DELIVERY_FEE';          // 目的地配送

// 费用项详细信息
export interface CostItemDefinition {
  code: CostItemCode;
  name: string;
  name_cn: string;
  category: 'PRODUCTION' | 'DOMESTIC_LOGISTICS' | 'EXPORT_CLEARANCE' | 'PORT' | 'INTERNATIONAL' | 'INSURANCE' | 'IMPORT';
  description: string;
  unit?: string;
  serviceProviderType?: string;  // 对应的服务商类型
}

// 所有费用项定义
export const COST_ITEM_DEFINITIONS: Record<CostItemCode, CostItemDefinition> = {
  'PRODUCT_COST': {
    code: 'PRODUCT_COST',
    name: 'Product Cost',
    name_cn: '产品成本',
    category: 'PRODUCTION',
    description: '采购订单(PO)自动汇总，不可手动编辑',
  },
  'QC_INSPECTION': {
    code: 'QC_INSPECTION',
    name: 'QC Inspection',
    name_cn: '质检费用',
    category: 'PRODUCTION',
    description: '产品质量检验费用',
    unit: '批',
    serviceProviderType: 'inspection_agencies',
  },
  'CERTIFICATION': {
    code: 'CERTIFICATION',
    name: 'Certification',
    name_cn: '产品认证',
    category: 'PRODUCTION',
    description: 'CE、FCC、RoHS等认证费用',
    serviceProviderType: 'certification_bodies',
  },
  'LABELING': {
    code: 'LABELING',
    name: 'Labeling',
    name_cn: '标签制作',
    category: 'PRODUCTION',
    description: '产品标签、条码制作',
  },
  'PACKAGING': {
    code: 'PACKAGING',
    name: 'Packaging',
    name_cn: '包装费用',
    category: 'PRODUCTION',
    description: '特殊包装材料和人工费用',
  },
  'INLAND_FREIGHT': {
    code: 'INLAND_FREIGHT',
    name: 'Inland Freight',
    name_cn: '国内运输',
    category: 'DOMESTIC_LOGISTICS',
    description: '工厂到港口的国内运输费用',
    unit: '柜',
    serviceProviderType: 'logistics_providers',
  },
  'WAREHOUSE_FEE': {
    code: 'WAREHOUSE_FEE',
    name: 'Warehouse Fee',
    name_cn: '仓储费用',
    category: 'DOMESTIC_LOGISTICS',
    description: '临时仓储费用',
    unit: '天',
  },
  'LOADING_FEE': {
    code: 'LOADING_FEE',
    name: 'Loading Fee',
    name_cn: '装卸费用',
    category: 'DOMESTIC_LOGISTICS',
    description: '装卸货物的人工费用',
  },
  'PALLETIZING': {
    code: 'PALLETIZING',
    name: 'Palletizing',
    name_cn: '打托费用',
    category: 'DOMESTIC_LOGISTICS',
    description: '货物打托盘费用',
  },
  'CUSTOMS_EXPORT': {
    code: 'CUSTOMS_EXPORT',
    name: 'Export Customs',
    name_cn: '出口报关',
    category: 'EXPORT_CLEARANCE',
    description: '出口报关代理费用',
    serviceProviderType: 'customs_brokers',
  },
  'COMMODITY_INSPECTION': {
    code: 'COMMODITY_INSPECTION',
    name: 'Commodity Inspection',
    name_cn: '商检费用',
    category: 'EXPORT_CLEARANCE',
    description: '商品检验检疫费用',
    serviceProviderType: 'inspection_agencies',
  },
  'FUMIGATION': {
    code: 'FUMIGATION',
    name: 'Fumigation',
    name_cn: '熏蒸费用',
    category: 'EXPORT_CLEARANCE',
    description: '木质包装熏蒸消毒费用',
  },
  'CERTIFICATE_ORIGIN': {
    code: 'CERTIFICATE_ORIGIN',
    name: 'Certificate of Origin',
    name_cn: '产地证',
    category: 'EXPORT_CLEARANCE',
    description: 'CO产地证办理费用',
  },
  'THC': {
    code: 'THC',
    name: 'THC',
    name_cn: '码头操作费',
    category: 'PORT',
    description: '起运港码头操作费',
    unit: '柜',
  },
  'DOC_FEE': {
    code: 'DOC_FEE',
    name: 'Documentation Fee',
    name_cn: '文件费',
    category: 'PORT',
    description: '单据处理费用',
  },
  'VGM_FEE': {
    code: 'VGM_FEE',
    name: 'VGM Fee',
    name_cn: '称重费',
    category: 'PORT',
    description: '集装箱称重验证费用',
  },
  'SEAL_FEE': {
    code: 'SEAL_FEE',
    name: 'Seal Fee',
    name_cn: '铅封费',
    category: 'PORT',
    description: '集装箱铅封费用',
  },
  'OCEAN_FREIGHT': {
    code: 'OCEAN_FREIGHT',
    name: 'Ocean Freight',
    name_cn: '海运费',
    category: 'INTERNATIONAL',
    description: '国际海运运输费用',
    unit: '柜',
    serviceProviderType: 'freight_forwarders',
  },
  'AIR_FREIGHT': {
    code: 'AIR_FREIGHT',
    name: 'Air Freight',
    name_cn: '空运费',
    category: 'INTERNATIONAL',
    description: '国际空运运输费用',
    unit: 'kg',
    serviceProviderType: 'freight_forwarders',
  },
  'BUNKER_FEE': {
    code: 'BUNKER_FEE',
    name: 'Bunker Fee',
    name_cn: '燃油附加费',
    category: 'INTERNATIONAL',
    description: '燃油价格波动附加费',
  },
  'PEAK_SEASON_SURCHARGE': {
    code: 'PEAK_SEASON_SURCHARGE',
    name: 'Peak Season Surcharge',
    name_cn: '旺季附加费',
    category: 'INTERNATIONAL',
    description: '旺季运输附加费',
  },
  'EMERGENCY_FEE': {
    code: 'EMERGENCY_FEE',
    name: 'Emergency Fee',
    name_cn: '紧急费用',
    category: 'INTERNATIONAL',
    description: '加急运输费用',
  },
  'CARGO_INSURANCE': {
    code: 'CARGO_INSURANCE',
    name: 'Cargo Insurance',
    name_cn: '货物保险',
    category: 'INSURANCE',
    description: '货物运输保险费用',
    serviceProviderType: 'insurance_companies',
  },
  'IMPORT_CUSTOMS': {
    code: 'IMPORT_CUSTOMS',
    name: 'Import Customs',
    name_cn: '进口清关',
    category: 'IMPORT',
    description: '目的国进口清关费用',
    serviceProviderType: 'customs_brokers',
  },
  'IMPORT_TAX': {
    code: 'IMPORT_TAX',
    name: 'Import Tax',
    name_cn: '进口关税',
    category: 'IMPORT',
    description: '目的国进口关税和增值税',
  },
  'DESTINATION_THC': {
    code: 'DESTINATION_THC',
    name: 'Destination THC',
    name_cn: '目的港码头费',
    category: 'IMPORT',
    description: '目的港码头操作费',
  },
  'DELIVERY_FEE': {
    code: 'DELIVERY_FEE',
    name: 'Delivery Fee',
    name_cn: '目的地配送',
    category: 'IMPORT',
    description: '港口到最终目的地的配送费用',
    serviceProviderType: 'logistics_providers',
  },
};

// 基础费用项定义（避免循环引用）
const EXW_ITEMS: CostItemCode[] = [
  'PRODUCT_COST',
  'QC_INSPECTION',
  'CERTIFICATION',
  'LABELING',
  'PACKAGING',
];

const FOB_ITEMS: CostItemCode[] = [
  // 生产备货
  'PRODUCT_COST',
  'QC_INSPECTION',
  'CERTIFICATION',
  'LABELING',
  'PACKAGING',
  
  // 国内物流
  'INLAND_FREIGHT',
  'WAREHOUSE_FEE',
  'LOADING_FEE',
  'PALLETIZING',
  
  // 出口清关
  'CUSTOMS_EXPORT',
  'COMMODITY_INSPECTION',
  'FUMIGATION',
  'CERTIFICATE_ORIGIN',
  
  // 港口费用
  'THC',
  'DOC_FEE',
  'VGM_FEE',
  'SEAL_FEE',
];

const INTERNATIONAL_TRANSPORT: CostItemCode[] = [
  'OCEAN_FREIGHT',
  'BUNKER_FEE',
  'PEAK_SEASON_SURCHARGE',
];

const INSURANCE_ITEMS: CostItemCode[] = [
  'CARGO_INSURANCE',
];

const IMPORT_ITEMS: CostItemCode[] = [
  'IMPORT_CUSTOMS',
  'IMPORT_TAX',
  'DESTINATION_THC',
  'DELIVERY_FEE',
];

/**
 * 贸易条款与费用项映射
 * 基于Incoterms 2020规则
 */
export const INCOTERM_COST_ITEMS: Record<string, CostItemCode[]> = {
  /**
   * EXW - Ex Works (工厂交货)
   * 卖方责任最小：仅在卖方所在地交货
   * 买方承担从卖方仓库提货后的所有费用和风险
   */
  'EXW': EXW_ITEMS,

  /**
   * FOB - Free On Board (船上交货)
   * 卖方责任：将货物装上船，承担出口清关
   * 买方责任：从船上提货后的所有费用
   */
  'FOB': FOB_ITEMS,

  /**
   * CFR - Cost and Freight (成本加运费)
   * 卖方责任：FOB + 支付到目的港的运费
   * 买方责任：货物风险在装船时转移，但运费由卖方承担
   */
  'CFR': [
    ...FOB_ITEMS,
    ...INTERNATIONAL_TRANSPORT,
  ],

  /**
   * CIF - Cost, Insurance and Freight (成本、保险费加运费)
   * 卖方责任：CFR + 货物保险
   * 买方责任：目的港提货后的所有费用
   */
  'CIF': [
    ...FOB_ITEMS,
    ...INTERNATIONAL_TRANSPORT,
    ...INSURANCE_ITEMS,
  ],

  /**
   * CPT - Carriage Paid To (运费付至)
   * 适用于任何运输方式
   * 卖方承担到指定目的地的运费
   */
  'CPT': [
    ...FOB_ITEMS,
    'OCEAN_FREIGHT',
    'AIR_FREIGHT',
    'BUNKER_FEE',
  ],

  /**
   * CIP - Carriage and Insurance Paid To (运费、保险费付至)
   * 适用于任何运输方式
   * 卖方承担运费和保险费
   */
  'CIP': [
    ...FOB_ITEMS,
    'OCEAN_FREIGHT',
    'AIR_FREIGHT',
    'BUNKER_FEE',
    ...INSURANCE_ITEMS,
  ],

  /**
   * DDP - Delivered Duty Paid (完税后交货)
   * 卖方责任最大：承担所有费用直到目的地交货
   */
  'DDP': [
    ...FOB_ITEMS,
    ...INTERNATIONAL_TRANSPORT,
    ...INSURANCE_ITEMS,
    ...IMPORT_ITEMS,
  ],

  /**
   * DAP - Delivered At Place (目的地交货)
   * 卖方承担到目的地的所有费用，但不包括进口清关和税费
   */
  'DAP': [
    ...FOB_ITEMS,
    ...INTERNATIONAL_TRANSPORT,
    ...INSURANCE_ITEMS,
    'DESTINATION_THC',
    'DELIVERY_FEE',
  ],
};

/**
 * 获取指定贸易条款的费用项列表
 */
export function getCostItemsByIncoterm(incoterm: string): CostItemCode[] {
  return INCOTERM_COST_ITEMS[incoterm.toUpperCase()] || INCOTERM_COST_ITEMS.FOB;
}

/**
 * 获取费用项详细信息
 */
export function getCostItemDefinition(code: CostItemCode): CostItemDefinition | undefined {
  return COST_ITEM_DEFINITIONS[code];
}

/**
 * 按分类分组费用项
 */
export function groupCostItemsByCategory(items: CostItemCode[]): Record<string, CostItemCode[]> {
  const grouped: Record<string, CostItemCode[]> = {};
  
  items.forEach(code => {
    const definition = getCostItemDefinition(code);
    if (definition) {
      const category = definition.category;
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(code);
    }
  });
  
  return grouped;
}

/**
 * 检查费用项是否适用于指定贸易条款
 */
export function isCostItemApplicable(incoterm: string, itemCode: CostItemCode): boolean {
  const applicableItems = getCostItemsByIncoterm(incoterm);
  return applicableItems.includes(itemCode);
}
