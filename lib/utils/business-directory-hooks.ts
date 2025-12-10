/**
 * 业务实体目录创建钩子
 * 
 * 用法：在创建业务实体（客户、项目、订单等）后调用对应函数
 * 
 * 示例：
 * ```typescript
 * // 创建客户后
 * await initializeCustomerDirectory('阿里巴巴')
 * 
 * // 创建项目后
 * await initializeProjectDirectory('阿里巴巴', '2024年度项目')
 * 
 * // 创建订单后
 * await initializeOrderDirectory('阿里巴巴', '2024年度项目', 'ORD-2024-00001')
 * ```
 */

/**
 * 初始化客户目录
 * @param customerName 客户名称
 */
export async function initializeCustomerDirectory(customerName: string): Promise<boolean> {
  try {
    // 直接调用函数，不通过 HTTP API
    const { createCustomerDirectory } = await import('@/lib/supabase/storage-directories')
    const result = await createCustomerDirectory(customerName)
    
    if (!result.success) {
      console.error('创建客户目录失败:', result.error)
      return false
    }
    
    console.log(`✅ 客户目录已创建: ${customerName}`)
    return true
  } catch (error) {
    console.error('初始化客户目录失败:', error)
    return false
  }
}

/**
 * 初始化项目目录（包含标准子目录）
 * @param customerName 客户名称
 * @param projectName 项目名称
 */
export async function initializeProjectDirectory(
  customerName: string,
  projectName: string
): Promise<boolean> {
  try {
    // 直接调用函数，不通过 HTTP API
    const { createProjectDirectory } = await import('@/lib/supabase/storage-directories')
    const result = await createProjectDirectory(customerName, projectName)
    
    if (!result.success) {
      console.error('创建项目目录失败:', result.error)
      return false
    }
    
    console.log(`✅ 项目目录已创建: ${customerName}/${projectName}`)
    console.log(`📁 子目录:`, result.subdirectories)
    return true
  } catch (error) {
    console.error('初始化项目目录失败:', error)
    return false
  }
}

/**
 * 初始化RFQ目录
 */
export async function initializeRFQDirectory(
  customerName: string,
  projectName: string,
  rfqNumber: string
): Promise<boolean> {
  return initializeEntityDirectory(customerName, projectName, 'rfqs', rfqNumber)
}

/**
 * 初始化采购订单目录
 */
export async function initializePODirectory(
  customerName: string,
  projectName: string,
  poNumber: string
): Promise<boolean> {
  return initializeEntityDirectory(customerName, projectName, 'pos', poNumber)
}

/**
 * 初始化销售订单目录
 */
export async function initializeOrderDirectory(
  customerName: string,
  projectName: string,
  orderNumber: string
): Promise<boolean> {
  return initializeEntityDirectory(customerName, projectName, 'orders', orderNumber)
}

/**
 * 初始化报价单目录
 */
export async function initializeQuotationDirectory(
  customerName: string,
  projectName: string,
  quotationNumber: string
): Promise<boolean> {
  return initializeEntityDirectory(customerName, projectName, 'quotations', quotationNumber)
}

/**
 * 初始化产品目录
 */
export async function initializeProductDirectory(
  customerName: string,
  projectName: string,
  productName: string
): Promise<boolean> {
  return initializeEntityDirectory(customerName, projectName, 'products', productName)
}

/**
 * 通用实体目录初始化
 */
async function initializeEntityDirectory(
  customerName: string,
  projectName: string,
  directoryType: string,
  entityName: string
): Promise<boolean> {
  try {
    const response = await fetch('/api/storage/init-directory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'entity',
        customerName,
        projectName,
        directoryType,
        entityName
      })
    })
    
    const result = await response.json()
    
    if (!response.ok) {
      console.error(`创建${directoryType}目录失败:`, result)
      return false
    }
    
    console.log(`✅ ${directoryType}目录已创建: ${entityName}`)
    return true
  } catch (error) {
    console.error(`初始化${directoryType}目录失败:`, error)
    return false
  }
}
