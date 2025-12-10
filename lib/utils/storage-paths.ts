/**
 * 存储路径工具 - 纯目录结构方案
 * 
 * 设计理念：
 * - 不使用 files 表，完全基于目录结构
 * - 业务实体名称即目录名称
 * - 通过名称查询文件，而非数据库 ID
 * 
 * 目录结构：
 * 客户名/项目名/[rfqs|pos|orders|quotations|products|general]/实体名/文件
 */

import { 
  encodeDirectoryPath, 
  decodeDirectoryPath, 
  normalizePath,
  generateStorageName 
} from './chinese-filename'

/**
 * 标准业务目录类型
 */
export type BusinessDirectoryType = 'rfqs' | 'pos' | 'orders' | 'quotations' | 'products' | 'general'

/**
 * 路径配置接口
 */
export interface PathConfig {
  customerName: string           // 客户名称（支持中文）
  projectName?: string           // 项目名称（支持中文）
  directoryType?: BusinessDirectoryType  // 业务目录类型
  entityName?: string            // 实体名称（如 RFQ-2024-00001、产品A）
}

/**
 * 生成客户根目录路径
 * @param customerName 客户名称
 * @returns 编码后的客户目录路径
 * 
 * 示例：
 * - 输入：'阿里巴巴'
 * - 输出：'5Y2_6YeM5be05be0'  (Base64 编码)
 */
export function getCustomerPath(customerName: string): string {
  const normalized = normalizePath(customerName.trim())
  return encodeDirectoryPath(normalized)
}

/**
 * 生成项目目录路径
 * @param customerName 客户名称
 * @param projectName 项目名称
 * @returns 编码后的项目路径
 * 
 * 示例：
 * - 输入：customerName='阿里巴巴', projectName='2024年度项目'
 * - 输出：'5Y2_6YeM5be35be0/MjAyNOW5tOW6puWNueebrg'
 */
export function getProjectPath(customerName: string, projectName: string): string {
  const customerPath = getCustomerPath(customerName)
  const encodedProject = encodeDirectoryPath(normalizePath(projectName.trim()))
  return `${customerPath}/${encodedProject}`
}

/**
 * 生成业务目录路径（rfqs、pos、orders 等）
 * @param config 路径配置
 * @returns 编码后的业务目录路径
 * 
 * 示例：
 * - 输入：{ customerName='阿里巴巴', projectName='2024项目', directoryType='rfqs' }
 * - 输出：'5Y2_6YeM5be35be0/MjAyNOmhueebrg/rfqs'
 */
export function getBusinessDirectoryPath(config: PathConfig): string {
  const { customerName, projectName, directoryType } = config
  
  if (!projectName || !directoryType) {
    throw new Error('项目名称和目录类型为必填项')
  }
  
  const projectPath = getProjectPath(customerName, projectName)
  return `${projectPath}/${directoryType}`
}

/**
 * 生成实体目录路径（具体的 RFQ、订单、产品等）
 * @param config 路径配置
 * @returns 编码后的完整实体路径
 * 
 * 示例：
 * - 输入：{ customerName='阿里巴巴', projectName='2024项目', directoryType='rfqs', entityName='RFQ-2024-00001' }
 * - 输出：'5Y2_6YeM5be35be0/MjAyNOmhueebrg/rfqs/UkZRLTIwMjQtMDAwMDE'
 */
export function getEntityPath(config: PathConfig): string {
  const { entityName } = config
  
  if (!entityName) {
    throw new Error('实体名称为必填项')
  }
  
  const businessPath = getBusinessDirectoryPath(config)
  const encodedEntity = encodeDirectoryPath(normalizePath(entityName.trim()))
  return `${businessPath}/${encodedEntity}`
}

/**
 * 生成完整的文件存储路径
 * @param config 路径配置
 * @param fileName 原始文件名（支持中文）
 * @param fileIndex 文件序号（用于批量上传）
 * @returns 完整的存储路径（已编码）
 * 
 * 示例：
 * - 输入：config + fileName='报价单.pdf', fileIndex=0
 * - 输出：'5Y2_6YeM5be35be0/MjAyNOmhueebrg/rfqs/UkZRLTIwMjQtMDAwMDE/1765290777123_0_5oql5Lu35Y2V.pdf'
 */
export function getFullFilePath(
  config: PathConfig,
  fileName: string,
  fileIndex: number = 0
): string {
  const entityPath = getEntityPath(config)
  const storageName = generateStorageName(fileName, fileIndex)
  return `${entityPath}/${storageName}`
}

/**
 * 解码存储路径为可读路径
 * @param encodedPath 编码的存储路径
 * @returns 解码后的可读路径
 * 
 * 示例：
 * - 输入：'5Y2_6YeM5be35be0/MjAyNOmhueebrg/rfqs'
 * - 输出：'阿里巴巴/2024项目/rfqs'
 */
export function decodeStoragePath(encodedPath: string): string {
  const parts = encodedPath.split('/')
  
  // 业务目录类型不需要解码
  const businessTypes: string[] = ['rfqs', 'pos', 'orders', 'quotations', 'products', 'general']
  
  return parts.map(part => {
    if (businessTypes.includes(part)) {
      return part  // 保持业务目录类型不变
    }
    return decodeDirectoryPath(part)
  }).join('/')
}

/**
 * 从路径中提取业务信息
 * @param storagePath 存储路径
 * @returns 业务信息对象
 */
export interface ParsedPathInfo {
  customerName?: string
  projectName?: string
  directoryType?: BusinessDirectoryType
  entityName?: string
  fileName?: string
  isValid: boolean
}

export function parseStoragePath(storagePath: string): ParsedPathInfo {
  const parts = storagePath.split('/')
  const businessTypes: BusinessDirectoryType[] = ['rfqs', 'pos', 'orders', 'quotations', 'products', 'general']
  
  const result: ParsedPathInfo = { isValid: false }
  
  if (parts.length < 1) return result
  
  // 第一层：客户名
  result.customerName = decodeDirectoryPath(parts[0])
  
  if (parts.length < 2) return { ...result, isValid: true }
  
  // 第二层：项目名
  result.projectName = decodeDirectoryPath(parts[1])
  
  if (parts.length < 3) return { ...result, isValid: true }
  
  // 第三层：业务目录类型
  if (businessTypes.includes(parts[2] as BusinessDirectoryType)) {
    result.directoryType = parts[2] as BusinessDirectoryType
  }
  
  if (parts.length < 4) return { ...result, isValid: true }
  
  // 第四层：实体名称
  result.entityName = decodeDirectoryPath(parts[3])
  
  if (parts.length >= 5) {
    // 第五层：文件名（已在 chinese-filename.ts 中处理）
    result.fileName = parts[parts.length - 1]
  }
  
  return { ...result, isValid: true }
}

/**
 * 创建标准的项目目录结构（初始化时调用）
 * @param customerName 客户名称
 * @param projectName 项目名称
 * @returns 需要创建的所有目录路径
 */
export function getStandardProjectDirectories(
  customerName: string,
  projectName: string
): string[] {
  const projectPath = getProjectPath(customerName, projectName)
  const businessTypes: BusinessDirectoryType[] = ['rfqs', 'pos', 'orders', 'quotations', 'products', 'general']
  
  return businessTypes.map(type => `${projectPath}/${type}`)
}

/**
 * 验证路径是否符合规范
 * @param path 待验证的路径
 * @returns 是否有效
 */
export function isValidStoragePath(path: string): boolean {
  const parsed = parseStoragePath(path)
  return parsed.isValid && !!parsed.customerName
}

/**
 * 获取面包屑导航路径
 * @param storagePath 存储路径
 * @returns 面包屑数组
 */
export interface Breadcrumb {
  label: string
  path: string
  type: 'customer' | 'project' | 'directory' | 'entity' | 'file'
}

export function getBreadcrumbs(storagePath: string): Breadcrumb[] {
  const parsed = parseStoragePath(storagePath)
  const breadcrumbs: Breadcrumb[] = []
  
  if (!parsed.isValid) return breadcrumbs
  
  // 客户层级
  if (parsed.customerName) {
    breadcrumbs.push({
      label: parsed.customerName,
      path: getCustomerPath(parsed.customerName),
      type: 'customer'
    })
  }
  
  // 项目层级
  if (parsed.projectName && parsed.customerName) {
    breadcrumbs.push({
      label: parsed.projectName,
      path: getProjectPath(parsed.customerName, parsed.projectName),
      type: 'project'
    })
  }
  
  // 业务目录层级
  if (parsed.directoryType) {
    breadcrumbs.push({
      label: parsed.directoryType,
      path: getBusinessDirectoryPath({
        customerName: parsed.customerName!,
        projectName: parsed.projectName!,
        directoryType: parsed.directoryType
      }),
      type: 'directory'
    })
  }
  
  // 实体层级
  if (parsed.entityName) {
    breadcrumbs.push({
      label: parsed.entityName,
      path: getEntityPath({
        customerName: parsed.customerName!,
        projectName: parsed.projectName!,
        directoryType: parsed.directoryType!,
        entityName: parsed.entityName
      }),
      type: 'entity'
    })
  }
  
  // 文件层级
  if (parsed.fileName) {
    breadcrumbs.push({
      label: parsed.fileName,
      path: storagePath,
      type: 'file'
    })
  }
  
  return breadcrumbs
}
