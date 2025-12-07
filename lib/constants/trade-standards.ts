/**
 * 国际贸易标准配置常量
 * 这些是国际标准化的配置，不需要查询数据库
 */

// ==================== Incoterms（贸易术语）====================
export const INCOTERMS = [
  { code: 'EXW', name: 'Ex Works', name_cn: '工厂交货', version: '2020', sort_order: 1 },
  { code: 'FCA', name: 'Free Carrier', name_cn: '货交承运人', version: '2020', sort_order: 2 },
  { code: 'CPT', name: 'Carriage Paid To', name_cn: '运费付至', version: '2020', sort_order: 3 },
  { code: 'CIP', name: 'Carriage and Insurance Paid to', name_cn: '运费保险费付至', version: '2020', sort_order: 4 },
  { code: 'DAT', name: 'Delivered At Terminal', name_cn: '终点站交货', version: '2020', sort_order: 5 },
  { code: 'DAP', name: 'Delivered At Place', name_cn: '目的地交货', version: '2020', sort_order: 6 },
  { code: 'DDP', name: 'Delivered Duty Paid', name_cn: '完税后交货', version: '2020', sort_order: 7 },
  { code: 'FAS', name: 'Free Alongside Ship', name_cn: '船边交货', version: '2020', sort_order: 8 },
  { code: 'FOB', name: 'Free On Board', name_cn: '船上交货', version: '2020', sort_order: 9 },
  { code: 'CFR', name: 'Cost and Freight', name_cn: '成本加运费', version: '2020', sort_order: 10 },
  { code: 'CIF', name: 'Cost, Insurance and Freight', name_cn: '成本保险费加运费', version: '2020', sort_order: 11 },
] as const

export type IncotermCode = typeof INCOTERMS[number]['code']

// ==================== Container Types（集装箱类型）====================
export const CONTAINER_TYPES = [
  { code: '20GP', name: '20ft General Purpose', name_cn: '20英尺普通柜', size: '20ft', capacity: '28 CBM', sort_order: 1 },
  { code: '40GP', name: '40ft General Purpose', name_cn: '40英尺普通柜', size: '40ft', capacity: '58 CBM', sort_order: 2 },
  { code: '40HQ', name: '40ft High Cube', name_cn: '40英尺高柜', size: '40ft', capacity: '68 CBM', sort_order: 3 },
  { code: '45HQ', name: '45ft High Cube', name_cn: '45英尺高柜', size: '45ft', capacity: '76 CBM', sort_order: 4 },
  { code: '20RF', name: '20ft Reefer', name_cn: '20英尺冷藏柜', size: '20ft', capacity: '26 CBM', sort_order: 5 },
  { code: '40RF', name: '40ft Reefer', name_cn: '40英尺冷藏柜', size: '40ft', capacity: '56 CBM', sort_order: 6 },
  { code: '20OT', name: '20ft Open Top', name_cn: '20英尺开顶柜', size: '20ft', capacity: '28 CBM', sort_order: 7 },
  { code: '40OT', name: '40ft Open Top', name_cn: '40英尺开顶柜', size: '40ft', capacity: '58 CBM', sort_order: 8 },
  { code: '20FR', name: '20ft Flat Rack', name_cn: '20英尺框架柜', size: '20ft', capacity: 'N/A', sort_order: 9 },
  { code: '40FR', name: '40ft Flat Rack', name_cn: '40英尺框架柜', size: '40ft', capacity: 'N/A', sort_order: 10 },
] as const

export type ContainerTypeCode = typeof CONTAINER_TYPES[number]['code']

// ==================== Units of Measurement（计量单位）====================
export const UNITS_OF_MEASUREMENT = [
  // 数量单位
  { code: 'PCS', name: 'Pieces', name_cn: '件', type: 'quantity', sort_order: 1 },
  { code: 'SET', name: 'Sets', name_cn: '套', type: 'quantity', sort_order: 2 },
  { code: 'PAIR', name: 'Pairs', name_cn: '对', type: 'quantity', sort_order: 3 },
  { code: 'DOZ', name: 'Dozen', name_cn: '打', type: 'quantity', sort_order: 4 },
  { code: 'CTN', name: 'Cartons', name_cn: '箱', type: 'quantity', sort_order: 5 },
  { code: 'PKG', name: 'Packages', name_cn: '包', type: 'quantity', sort_order: 6 },
  
  // 重量单位
  { code: 'KG', name: 'Kilograms', name_cn: '千克', type: 'weight', sort_order: 11 },
  { code: 'G', name: 'Grams', name_cn: '克', type: 'weight', sort_order: 12 },
  { code: 'MT', name: 'Metric Tons', name_cn: '公吨', type: 'weight', sort_order: 13 },
  { code: 'LB', name: 'Pounds', name_cn: '磅', type: 'weight', sort_order: 14 },
  
  // 长度单位
  { code: 'M', name: 'Meters', name_cn: '米', type: 'length', sort_order: 21 },
  { code: 'CM', name: 'Centimeters', name_cn: '厘米', type: 'length', sort_order: 22 },
  { code: 'MM', name: 'Millimeters', name_cn: '毫米', type: 'length', sort_order: 23 },
  { code: 'FT', name: 'Feet', name_cn: '英尺', type: 'length', sort_order: 24 },
  { code: 'IN', name: 'Inches', name_cn: '英寸', type: 'length', sort_order: 25 },
  
  // 面积单位
  { code: 'SQM', name: 'Square Meters', name_cn: '平方米', type: 'area', sort_order: 31 },
  { code: 'SQFT', name: 'Square Feet', name_cn: '平方英尺', type: 'area', sort_order: 32 },
  
  // 体积单位
  { code: 'CBM', name: 'Cubic Meters', name_cn: '立方米', type: 'volume', sort_order: 41 },
  { code: 'L', name: 'Liters', name_cn: '升', type: 'volume', sort_order: 42 },
  { code: 'CUFT', name: 'Cubic Feet', name_cn: '立方英尺', type: 'volume', sort_order: 43 },
] as const

export type UnitCode = typeof UNITS_OF_MEASUREMENT[number]['code']
export type UnitType = 'quantity' | 'weight' | 'length' | 'area' | 'volume'

// ==================== Packing Types（包装类型）====================
export const PACKING_TYPES = [
  { code: 'CARTON', name: 'Carton Box', name_cn: '纸箱', sort_order: 1 },
  { code: 'PALLET', name: 'Wooden Pallet', name_cn: '木托盘', sort_order: 2 },
  { code: 'CASE', name: 'Wooden Case', name_cn: '木箱', sort_order: 3 },
  { code: 'CRATE', name: 'Wooden Crate', name_cn: '木条箱', sort_order: 4 },
  { code: 'BAG', name: 'Woven Bag', name_cn: '编织袋', sort_order: 5 },
  { code: 'DRUM', name: 'Steel Drum', name_cn: '铁桶', sort_order: 6 },
  { code: 'BARREL', name: 'Plastic Barrel', name_cn: '塑料桶', sort_order: 7 },
  { code: 'BUNDLE', name: 'Bundle', name_cn: '捆装', sort_order: 8 },
  { code: 'ROLL', name: 'Roll Packing', name_cn: '卷装', sort_order: 9 },
  { code: 'BULK', name: 'Bulk Cargo', name_cn: '散装', sort_order: 10 },
] as const

export type PackingTypeCode = typeof PACKING_TYPES[number]['code']

// ==================== Insurance Types（保险类型）====================
export const INSURANCE_TYPES = [
  // 基本险
  { code: 'FPA', name: 'Free from Particular Average', name_cn: '平安险', coverage: '基本险种，承保全损和共同海损', sort_order: 1 },
  { code: 'WPA', name: 'With Particular Average', name_cn: '水渍险', coverage: '承保单独海损、全损和共同海损', sort_order: 2 },
  { code: 'ALL_RISKS', name: 'All Risks', name_cn: '一切险', coverage: '最全面的保险，承保所有外来风险', sort_order: 3 },
  
  // 附加险
  { code: 'TPND', name: 'Theft, Pilferage and Non-delivery', name_cn: '盗窃提货不着险', coverage: '承保盗窃、偿失和交货不着风险', sort_order: 11 },
  { code: 'RAIN', name: 'Rain and Fresh Water Damage', name_cn: '淡水雨淋险', coverage: '承保淡水、雨水造成的损失', sort_order: 12 },
  { code: 'HOOK', name: 'Hook Damage', name_cn: '钩损险', coverage: '承保钩子、吸盘等装卸工具损坏', sort_order: 13 },
  { code: 'BREAKAGE', name: 'Breakage', name_cn: '破碎险', coverage: '承保易碎物品的破碎风险', sort_order: 14 },
  { code: 'CONTAMINATION', name: 'Contamination', name_cn: '污染险', coverage: '承保因污染造成的损失', sort_order: 15 },
  { code: 'LEAKAGE', name: 'Leakage', name_cn: '渗漏险', coverage: '承保液体类货物的渗漏风险', sort_order: 16 },
  
  // 特殊险种
  { code: 'STRIKE', name: 'Strike Risk', name_cn: '罢工险', coverage: '承保罢工、骚乱造成的损失', sort_order: 21 },
  { code: 'WAR', name: 'War Risk', name_cn: '战争险', coverage: '承保战争、类似战争行为造成的损失', sort_order: 22 },
  { code: 'MLWS', name: 'Malicious Damage & Shortage', name_cn: '恶意损害短量险', coverage: '承保恶意损害和短量风险', sort_order: 23 },
] as const

export type InsuranceTypeCode = typeof INSURANCE_TYPES[number]['code']

// ==================== Shipping Methods（运输方式）====================
export const SHIPPING_METHODS = [
  // 海运
  { code: 'SEA_FCL', name: 'Sea Freight - FCL', name_cn: '海运整箱', type: 'sea', sort_order: 1 },
  { code: 'SEA_LCL', name: 'Sea Freight - LCL', name_cn: '海运拼箱', type: 'sea', sort_order: 2 },
  { code: 'SEA_BULK', name: 'Sea Freight - Bulk', name_cn: '海运散货', type: 'sea', sort_order: 3 },
  
  // 空运
  { code: 'AIR_EXPRESS', name: 'Air Express', name_cn: '航空快递', type: 'air', sort_order: 11 },
  { code: 'AIR_CARGO', name: 'Air Cargo', name_cn: '航空货运', type: 'air', sort_order: 12 },
  
  // 陆运
  { code: 'TRUCK', name: 'Truck Transport', name_cn: '卡车运输', type: 'land', sort_order: 21 },
  { code: 'RAIL', name: 'Railway Transport', name_cn: '铁路运输', type: 'land', sort_order: 22 },
  
  // 快递
  { code: 'DHL', name: 'DHL Express', name_cn: 'DHL快递', type: 'courier', sort_order: 31 },
  { code: 'FEDEX', name: 'FedEx Express', name_cn: 'FedEx快递', type: 'courier', sort_order: 32 },
  { code: 'UPS', name: 'UPS Express', name_cn: 'UPS快递', type: 'courier', sort_order: 33 },
  { code: 'TNT', name: 'TNT Express', name_cn: 'TNT快递', type: 'courier', sort_order: 34 },
] as const

export type ShippingMethodCode = typeof SHIPPING_METHODS[number]['code']
export type ShippingMethodType = 'sea' | 'air' | 'land' | 'courier'

// ==================== Trade Types（贸易类型）====================
export const TRADE_TYPES = [
  { code: 'EXPORT', name: 'Export Trade', name_cn: '出口贸易', sort_order: 1 },
  { code: 'IMPORT', name: 'Import Trade', name_cn: '进口贸易', sort_order: 2 },
  { code: 'TRANSIT', name: 'Transit Trade', name_cn: '转口贸易', sort_order: 3 },
  { code: 'RE_EXPORT', name: 'Re-export Trade', name_cn: '转口贸易', sort_order: 4 },
  { code: 'ENTREPOT', name: 'Entrepot Trade', name_cn: '中转贸易', sort_order: 5 },
  { code: 'PROCESSING', name: 'Processing Trade', name_cn: '加工贸易', sort_order: 6 },
  { code: 'COMPENSATION', name: 'Compensation Trade', name_cn: '补偿贸易', sort_order: 7 },
  { code: 'BARTER', name: 'Barter Trade', name_cn: '易货贸易', sort_order: 8 },
] as const

export type TradeTypeCode = typeof TRADE_TYPES[number]['code']

// ==================== Helper Functions ====================

/**
 * 根据代码查找贸易术语
 */
export function findIncotermByCode(code: string) {
  return INCOTERMS.find(item => item.code === code)
}

/**
 * 根据代码查找集装箱类型
 */
export function findContainerTypeByCode(code: string) {
  return CONTAINER_TYPES.find(item => item.code === code)
}

/**
 * 根据代码查找计量单位
 */
export function findUnitByCode(code: string) {
  return UNITS_OF_MEASUREMENT.find(item => item.code === code)
}

/**
 * 根据类型获取计量单位
 */
export function getUnitsByType(type: UnitType) {
  return UNITS_OF_MEASUREMENT.filter(item => item.type === type)
}

/**
 * 根据代码查找包装类型
 */
export function findPackingTypeByCode(code: string) {
  return PACKING_TYPES.find(item => item.code === code)
}

/**
 * 根据代码查找保险类型
 */
export function findInsuranceTypeByCode(code: string) {
  return INSURANCE_TYPES.find(item => item.code === code)
}

/**
 * 根据代码查找运输方式
 */
export function findShippingMethodByCode(code: string) {
  return SHIPPING_METHODS.find(item => item.code === code)
}

/**
 * 根据类型获取运输方式
 */
export function getShippingMethodsByType(type: ShippingMethodType) {
  return SHIPPING_METHODS.filter(item => item.type === type)
}

/**
 * 根据代码查找贸易类型
 */
export function findTradeTypeByCode(code: string) {
  return TRADE_TYPES.find(item => item.code === code)
}
