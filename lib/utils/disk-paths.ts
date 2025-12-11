/**
 * Disk 文件路径工具函数
 * 用于生成 Supabase Storage 的文件路径
 * 使用 Base64 编码支持中文
 */

import { createClient } from "@/lib/supabase/server"

// Base64 编码文件名
const encodeFileName = (name: string): string => {
  try {
    const base64 = btoa(unescape(encodeURIComponent(name)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')
    return base64
  } catch (e) {
    return name
  }
}

// 编码目录路径
const encodeDirectoryPath = (path: string): string => {
  if (!path) return ''
  return path.split('/').map(part => {
    if (!part) return ''
    return encodeFileName(part)
  }).join('/')
}

interface GenerateDiskPathOptions {
  customerName?: string
  projectName?: string
  businessType: 'Quotations' | 'PI' | 'PO' | 'CI' | 'Orders' | 'Contracts' | 'Shipping' | 'Technical'
  fileName: string
  orderNumber?: string  // 用于订单子目录
}

/**
 * 生成 Disk 文件路径
 * 
 * 路径结构：
 * - 报价单：客户简称/项目名/Quotations/QTN-000001/Quotation-QTN-000001_时间戳.pdf
 * - PI：客户简称/项目名/PI/PI-2024-001.pdf
 * - PO：客户简称/项目名/PO/PO-2024-001.pdf
 * - CI：客户简称/项目名/CI/CI-2024-001.pdf
 * - 订单：客户简称/项目名/Orders/SO-2024-001/document.pdf
 * 
 * 注意：客户名统一使用 customers.short_name，避免重复目录
 */
export function generateDiskPath(options: GenerateDiskPathOptions): string {
  const { customerName, projectName, businessType, fileName, orderNumber } = options
  
  // 构建路径数组
  const pathParts: string[] = []
  
  // 添加客户名（如果有）
  if (customerName) {
    pathParts.push(customerName)
  }
  
  // 添加项目名（如果有）
  if (projectName) {
    pathParts.push(projectName)
  }
  
  // 添加业务类型文件夹
  pathParts.push(businessType)
  
  // 如果有子文件夹名称（订单号、报价单号等），添加子文件夹
  if (orderNumber) {
    console.log('📁 添加子文件夹:', orderNumber)
    pathParts.push(orderNumber)
  }
  
  console.log('📁 路径部分:', pathParts)
  
  // 编码路径（只编码目录，不编码文件名）
  const encodedPath = encodeDirectoryPath(pathParts.join('/'))
  
  // 如果没有文件名，只返回目录路径
  if (!fileName) {
    return encodedPath
  }
  
  // 对文件名进行 base64 编码，避免中文等特殊字符导致的问题
  const encodedFileName = encodeFileName(fileName)
  
  console.log('📝 文件名编码:', { 原始: fileName, 编码后: encodedFileName })
  
  // 返回完整路径
  return encodedPath ? `${encodedPath}/${encodedFileName}` : encodedFileName
}

interface GetCustomerProjectInfoOptions {
  quotationId?: string
  orderId?: string
  invoiceId?: string
  purchaseOrderId?: string
}

/**
 * 从数据库获取客户和项目信息
 * 
 * 重要：统一使用 customers.short_name 作为客户名，确保目录名称一致性
 * 降级策略：short_name -> name
 */
export async function getCustomerProjectInfo(
  options: GetCustomerProjectInfoOptions
): Promise<{ customerName: string; projectName: string } | null> {
  const supabase = await createClient()
  
  try {
    if (options.quotationId) {
      // 从报价单获取，关联 customers 表获取 short_name
      const { data: quotation } = await supabase
        .from('quotations')
        .select(`
          project_id,
          customer_id,
          projects!inner(
            name,
            customer_id,
            customers!inner(
              short_name,
              name
            )
          )
        `)
        .eq('id', options.quotationId)
        .single()
      
      if (quotation && quotation.projects) {
        const project = quotation.projects as any
        const customer = project.customers
        if (!customer?.short_name && !customer?.name) {
          throw new Error('报价单关联的客户信息缺失，无法生成文件路径')
        }
        return {
          customerName: customer.short_name || customer.name,
          projectName: project.name
        }
      }
      throw new Error('报价单信息不完整，无法生成文件路径')
    }
    
    if (options.orderId) {
      // 从订单获取，关联 customers 表获取 short_name
      const { data: order } = await supabase
        .from('orders')
        .select(`
          project_id,
          customer_id,
          projects!inner(
            name,
            customer_id,
            customers!inner(
              short_name,
              name
            )
          )
        `)
        .eq('id', options.orderId)
        .single()
      
      if (order && order.projects) {
        const project = order.projects as any
        const customer = project.customers
        if (!customer?.short_name && !customer?.name) {
          throw new Error('订单关联的客户信息缺失，无法生成文件路径')
        }
        return {
          customerName: customer.short_name || customer.name,
          projectName: project.name
        }
      }
      throw new Error('订单信息不完整，无法生成文件路径')
    }
    
    if (options.purchaseOrderId) {
      // 从采购订单获取（通过 RFQ），关联 customers 表获取 short_name
      const { data: po } = await supabase
        .from('purchase_orders')
        .select(`
          rfq_id,
          rfqs!inner(
            project_id,
            projects!inner(
              name,
              customer_id,
              customers!inner(
                short_name,
                name
              )
            )
          )
        `)
        .eq('id', options.purchaseOrderId)
        .single()
      
      if (po && po.rfqs) {
        const rfq = po.rfqs as any
        if (rfq.projects) {
          const project = rfq.projects
          const customer = project.customers
          if (!customer?.short_name && !customer?.name) {
            throw new Error('询价单关联的客户信息缺失，无法生成文件路径')
          }
          return {
            customerName: customer.short_name || customer.name,
            projectName: project.name
          }
        }
        throw new Error('询价单信息不完整，无法生成文件路径')
      }
    }
    
    if (options.invoiceId) {
      // 从发票获取，关联 customers 表获取 short_name
      const { data: invoice } = await supabase
        .from('invoices')
        .select(`
          order_id,
          orders!inner(
            project_id,
            projects!inner(
              name,
              customer_id,
              customers!inner(
                short_name,
                name
              )
            )
          )
        `)
        .eq('id', options.invoiceId)
        .single()
      
      if (invoice && invoice.orders) {
        const order = invoice.orders as any
        if (order.projects) {
          const project = order.projects
          const customer = project.customers
          if (!customer?.short_name && !customer?.name) {
            throw new Error('发票关联的客户信息缺失，无法生成文件路径')
          }
          return {
            customerName: customer.short_name || customer.name,
            projectName: project.name
          }
        }
        throw new Error('发票关联的订单信息不完整，无法生成文件路径')
      }
    }
  } catch (error) {
    console.error('获取客户项目信息失败:', error)
  }
  
  return null
}

/**
 * 简化的路径生成（自动查询客户项目信息）
 */
export async function generateBusinessDocumentPath(
  businessType: GenerateDiskPathOptions['businessType'],
  fileName: string,
  documentId: string,
  documentType: 'quotation' | 'order' | 'invoice' | 'purchase_order',
  subFolderName?: string  // 可选的子文件夹名称（如：QTN-000001, SO-2024-001）
): Promise<string> {
  // 获取客户和项目信息
  const queryOptions: GetCustomerProjectInfoOptions = {}
  
  if (documentType === 'quotation') {
    queryOptions.quotationId = documentId
  } else if (documentType === 'order') {
    queryOptions.orderId = documentId
  } else if (documentType === 'invoice') {
    queryOptions.invoiceId = documentId
  } else if (documentType === 'purchase_order') {
    queryOptions.purchaseOrderId = documentId
  }
  
  const info = await getCustomerProjectInfo(queryOptions)
  
  // 生成路径
  return generateDiskPath({
    customerName: info?.customerName,
    projectName: info?.projectName,
    businessType,
    fileName,
    orderNumber: subFolderName  // 使用 subFolderName 作为子目录
  })
}
