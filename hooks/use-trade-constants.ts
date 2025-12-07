/**
 * 贸易标准配置 Hooks
 * 直接返回常量，无需查询数据库，性能最优
 */

import {
  INCOTERMS,
  CONTAINER_TYPES,
  UNITS_OF_MEASUREMENT,
  PACKING_TYPES,
  INSURANCE_TYPES,
  SHIPPING_METHODS,
  TRADE_TYPES,
  findIncotermByCode,
  findContainerTypeByCode,
  findUnitByCode,
  getUnitsByType,
  findPackingTypeByCode,
  findInsuranceTypeByCode,
  findShippingMethodByCode,
  getShippingMethodsByType,
  findTradeTypeByCode,
  type UnitType,
  type ShippingMethodType,
} from '@/lib/constants/trade-standards'

/**
 * 获取贸易术语列表
 * @returns 贸易术语常量数组
 */
export function useIncoterms() {
  return {
    incoterms: INCOTERMS,
    findByCode: findIncotermByCode,
    loading: false,
  }
}

/**
 * 获取集装箱类型列表
 * @returns 集装箱类型常量数组
 */
export function useContainerTypes() {
  return {
    containerTypes: CONTAINER_TYPES,
    findByCode: findContainerTypeByCode,
    loading: false,
  }
}

/**
 * 获取计量单位列表
 * @param type - 可选，按类型筛选（quantity/weight/length/area/volume）
 * @returns 计量单位常量数组
 */
export function useUnits(type?: UnitType) {
  const units = type ? getUnitsByType(type) : UNITS_OF_MEASUREMENT
  
  return {
    units,
    allUnits: UNITS_OF_MEASUREMENT,
    findByCode: findUnitByCode,
    getByType: getUnitsByType,
    loading: false,
  }
}

/**
 * 获取包装类型列表
 * @returns 包装类型常量数组
 */
export function usePackingTypes() {
  return {
    packingTypes: PACKING_TYPES,
    findByCode: findPackingTypeByCode,
    loading: false,
  }
}

/**
 * 获取保险类型列表
 * @returns 保险类型常量数组
 */
export function useInsuranceTypes() {
  return {
    insuranceTypes: INSURANCE_TYPES,
    findByCode: findInsuranceTypeByCode,
    loading: false,
  }
}

/**
 * 获取运输方式列表
 * @param type - 可选，按类型筛选（sea/air/land/courier）
 * @returns 运输方式常量数组
 */
export function useShippingMethods(type?: ShippingMethodType) {
  const shippingMethods = type ? getShippingMethodsByType(type) : SHIPPING_METHODS
  
  return {
    shippingMethods,
    allMethods: SHIPPING_METHODS,
    findByCode: findShippingMethodByCode,
    getByType: getShippingMethodsByType,
    loading: false,
  }
}

/**
 * 获取贸易类型列表
 * @returns 贸易类型常量数组
 */
export function useTradeTypes() {
  return {
    tradeTypes: TRADE_TYPES,
    findByCode: findTradeTypeByCode,
    loading: false,
  }
}

/**
 * 获取所有贸易标准配置
 * @returns 所有配置常量
 */
export function useAllTradeStandards() {
  return {
    incoterms: INCOTERMS,
    containerTypes: CONTAINER_TYPES,
    units: UNITS_OF_MEASUREMENT,
    packingTypes: PACKING_TYPES,
    insuranceTypes: INSURANCE_TYPES,
    shippingMethods: SHIPPING_METHODS,
    tradeTypes: TRADE_TYPES,
    loading: false,
  }
}
