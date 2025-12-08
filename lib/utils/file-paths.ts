import { createClient } from '@/lib/supabase/client'

/**
 * 文档路径生成器
 * 根据业务对象生成符合规范的层次化存储路径
 * 
 * 路径格式：
 * - 产品: {客户名}/{项目名}/products/{产品名}/
 * - RFQ: {客户名}/{项目名}/rfqs/{询价编号}/
 * - 订单: {客户名}/{项目名}/orders/{订单号}/PI/
 */

export type FileScope = 'customer' | 'project' | 'product' | 'rfq' | 'order' | 'quotation' | 'purchase_order' | 'general'
export type DocumentCategory = 
  | 'specification' 
  | 'quotation' 
  | 'pi' 
  | 'proforma_invoice'     // 形式发票（与pi相同，用于兼容）
  | 'po' 
  | 'contract' 
  | 'drawing' 
  | 'photo' 
  | 'payment_receipt' 
  | 'deposit_receipt'      // 定金收款凭证
  | 'progress_receipt'     // 进度款收款凭证
  | 'final_receipt'        // 尾款收款凭证
  | 'full_payment_receipt' // 全款收款凭证
  | 'po_payment_voucher'   // 采购订单付款凭证（通用）
  | 'po_deposit_voucher'   // 采购订单定金付款凭证
  | 'po_progress_voucher'  // 采购订单进度款付款凭证
  | 'po_final_voucher'     // 采购订单尾款付款凭证
  | 'po_full_payment_voucher' // 采购订单全款付款凭证
  | 'general'

interface PathConfig {
  customerName: string
  projectName: string
  scope: FileScope
  category?: DocumentCategory
  refName?: string  // 产品名、询价编号、订单编号等
  fileName: string
}

/**
 * 清理路径中的特殊字符
 * 移除中文和特殊字符，只保留字母、数字、下划线、连字符、点
 */
function cleanPathComponent(str: string): string {
  if (!str) return 'unknown'
  
  // 1. 移除或替换特殊字符
  let cleaned = str
    .replace(/[/\\?*:|"<>]/g, '-')     // 替换文件系统不允许的字符
    .replace(/\s+/g, '_')               // 空格替换为下划线
    .replace(/[\u4e00-\u9fa5]/g, '')    // 移除中文字符
    .replace(/[^\w.-]/g, '_')           // 其他非字母数字的字符替换为下划线
    .replace(/_+/g, '_')                // 多个连续下划线合并为一个
    .replace(/^[._-]+|[._-]+$/g, '')    // 移除开头和结尾的特殊字符
    .trim()
  
  // 如果清理后为空，使用时间戳
  if (!cleaned) {
    cleaned = `file_${Date.now()}`
  }
  
  console.log(`🔧 cleanPathComponent: "${str}" → "${cleaned}"`)
  
  return cleaned
}

/**
 * 生成文件存储路径
 */
export function generateFilePath(config: PathConfig): string {
  const { customerName, projectName, scope, category, refName, fileName } = config
  
  console.log('🔧 generateFilePath 调用参数:', {
    customerName,
    projectName,
    scope,
    category,
    refName,
    fileName
  })
  
  // 客户级文件只有客户名，其他文件包含项目名
  const parts = scope === 'customer' 
    ? [cleanPathComponent(customerName)]
    : [cleanPathComponent(customerName), cleanPathComponent(projectName)]
  
  switch (scope) {
    case 'product':
      parts.push('products', cleanPathComponent(refName || 'unknown'))
      // 根据 category 添加子目录
      if (category === 'photo') parts.push('photo')
      else if (category === 'drawing') parts.push('drawing')
      else if (category === 'specification') parts.push('specification')
      else if (category && category !== 'general') parts.push(category)
      break
      
    case 'rfq':
      parts.push('rfqs', cleanPathComponent(refName || 'unknown'))
      if (category === 'quotation') parts.push('quotations')
      break
      
    case 'order':
      parts.push('orders', cleanPathComponent(refName || 'unknown'))
      if (category === 'pi' || category === 'proforma_invoice') parts.push('pi')
      else if (category === 'po') parts.push('po')
      else if (category === 'contract') parts.push('contracts')
      else if (category === 'payment_receipt') parts.push('payment_receipts')
      else if (category === 'deposit_receipt') parts.push('deposit_receipts')
      else if (category === 'progress_receipt') parts.push('progress_receipts')
      else if (category === 'final_receipt') parts.push('final_receipts')
      else if (category === 'full_payment_receipt') parts.push('full_payment_receipts')
      break
      
    case 'quotation':
      parts.push('quotations')
      // 报价单文件直接存储在quotations文件夹下，不需要报价单编号子目录
      break
      
    case 'project':
      // 项目级文件：根据 category 添加子目录（支持多级路径）
      console.log(`🔧 project scope 处理: category="${category}"`)
      if (category && category !== 'general') {
        // 处理多级 category（如 "rfqs/RFQ-2025-00001"）
        const categoryParts = category.split('/').filter(Boolean)
        categoryParts.forEach(part => {
          const cleanedPart = cleanPathComponent(part)
          console.log(`✅ 添加子目录: ${part} → ${cleanedPart}`)
          parts.push(cleanedPart)
        })
      } else {
        console.log(`⚠️ 不添加子目录 (category="${category}")`)
      }
      break
      
    case 'customer':
      // 客户级文件直接放在客户目录下
      // 不添加额外的子目录
      break
      
    default:
      parts.push('general')
  }
  
  parts.push(cleanPathComponent(fileName))
  
  const finalPath = parts.join('/')
  console.log(`🎯 最终生成的路径: ${finalPath}`)
  console.log(`📂 路径组成部分:`, parts)
  
  return finalPath
}

/**
 * 从数据库加载关联信息并生成路径
 */
export async function generateFilePathFromDB(params: {
  scope: FileScope
  refId: string
  category?: DocumentCategory
  fileName: string
  supabase?: any  // 可选的 supabase 客户端，用于服务器端调用
}): Promise<{ path: string; error: Error | null }> {
  const { scope, refId, category, fileName, supabase: supabaseClient } = params
  const supabase = supabaseClient || createClient()
  
  try {
    let customerName = 'Unknown-Customer'
    let projectName = 'Unknown-Project'
    let refName = 'Unknown'
    
    // 根据 scope 查询关联信息
    switch (scope) {
      case 'project': {
        const { data: project } = await supabase
          .from('projects')
          .select('name, customers(name, short_name)')
          .eq('id', refId)
          .single()
        
        if (project) {
          projectName = project.name
          const customer = (project as any).customers
          // 优先使用 short_name，如果没有则使用完整 name
          customerName = customer?.short_name || customer?.name || customerName
          refName = project.name
        }
        break
      }
      
      case 'product': {
        console.log(`🔍 查询产品信息: refId=${refId}`)
        
        // 查询产品基本信息
        const { data: product, error: productError } = await supabase
          .from('products')
          .select('name')
          .eq('id', refId)
          .single()
        
        if (productError) {
          console.error(`❌ 查询产品失败:`, productError)
        }
        
        if (product) {
          refName = product.name
          console.log(`✅ 产品名称: ${refName}`)
          
          // 通过 products_projects 关联表查询项目信息
          const { data: relation } = await supabase
            .from('products_projects')
            .select('projects(name, customer_id, customers(name, short_name))')
            .eq('product_id', refId)
            .limit(1)
            .single()
          
          console.log(`📋 产品-项目关联:`, relation)
          
          if (relation) {
            const project = (relation as any).projects
            if (project) {
              projectName = project.name
              const customer = project.customers
              console.log(`👤 客户数据:`, customer)
              
              // 优先使用 short_name，如果没有则使用完整 name
              customerName = customer?.short_name || customer?.name || customerName
              console.log(`✅ 最终客户名: ${customerName}, 项目名: ${projectName}`)
            }
          } else {
            console.warn(`⚠️ 产品没有关联项目信息`)
          }
        } else {
          console.warn(`⚠️ 未找到产品: ${refId}`)
        }
        break
      }
      
      case 'rfq': {
        const { data: rfq } = await supabase
          .from('rfqs')
          .select('rfq_number, project_id, projects(name, customers(name, short_name))')
          .eq('id', refId)
          .single()
        
        if (rfq) {
          refName = rfq.rfq_number
          const project = (rfq as any).projects
          if (project) {
            projectName = project.name
            const customer = project.customers
            // 优先使用 short_name，如果没有则使用完整 name
            customerName = customer?.short_name || customer?.name || customerName
          }
        }
        break
      }
      
      case 'order': {
        // 先尝试查询销售订单 (orders)
        const { data: salesOrder } = await supabase
          .from('orders')
          .select('order_number, project_id, projects(name, customers(name, short_name))')
          .eq('id', refId)
          .single()
        
        if (salesOrder) {
          refName = salesOrder.order_number
          const project = (salesOrder as any).projects
          if (project) {
            projectName = project.name
            const customer = project.customers
            // 优先使用 short_name，如果没有则使用完整 name
            customerName = customer?.short_name || customer?.name || customerName
          }
        } else {
          // 如果不是销售订单，尝试查询采购订单 (purchase_orders)
          const { data: purchaseOrder } = await supabase
            .from('purchase_orders')
            .select('po_number, project_id, projects(name, customers(name, short_name))')
            .eq('id', refId)
            .single()
          
          if (purchaseOrder) {
            refName = purchaseOrder.po_number
            const project = (purchaseOrder as any).projects
            if (project) {
              projectName = project.name
              const customer = project.customers
              customerName = customer?.short_name || customer?.name || customerName
            }
          }
        }
        break
      }
      
      case 'quotation': {
        const { data: quotation } = await supabase
          .from('quotations')
          .select('quotation_number, project_id, projects(name, customers(name, short_name))')
          .eq('id', refId)
          .single()
        
        if (quotation) {
          refName = quotation.quotation_number
          const project = (quotation as any).projects
          if (project) {
            projectName = project.name
            const customer = project.customers
            // 优先使用 short_name，如果没有则使用完整 name
            customerName = customer?.short_name || customer?.name || customerName
          }
        }
        break
      }
      
      case 'customer': {
        const { data: customer } = await supabase
          .from('customers')
          .select('name, short_name')
          .eq('id', refId)
          .single()
        
        if (customer) {
          // 优先使用 short_name，如果没有则使用完整 name
          customerName = customer.short_name || customer.name
          projectName = 'General'
          refName = customer.short_name || customer.name
        }
        break
      }
    }
    
    const path = generateFilePath({
      customerName,
      projectName,
      scope,
      category,
      refName,
      fileName
    })
    
    return { path, error: null }
  } catch (error) {
    console.error('Failed to generate file path:', error)
    return { 
      path: `fallback/${scope}/${refId}/${fileName}`,
      error: error as Error 
    }
  }
}

/**
 * 解析路径获取层次信息
 */
export function parseFilePath(path: string): {
  customerName?: string
  projectName?: string
  scope?: FileScope
  category?: DocumentCategory
  refName?: string
  fileName: string
} {
  const parts = path.split('/')
  const fileName = parts[parts.length - 1]
  
  if (parts.length < 2) {
    return { fileName }
  }
  
  const result: any = {
    customerName: parts[0],
    projectName: parts[1],
    fileName
  }
  
  // 识别 scope
  if (parts[2] === 'products') {
    result.scope = 'product'
    result.refName = parts[3]
  } else if (parts[2] === 'rfqs') {
    result.scope = 'rfq'
    result.refName = parts[3]
  } else if (parts[2] === 'orders') {
    result.scope = 'order'
    result.refName = parts[3]
  } else if (parts[2] === 'quotations') {
    result.scope = 'quotation'
    result.refName = parts[3]
  }
  
  // 识别 category
  if (path.includes('/PI/')) result.category = 'pi'
  else if (path.includes('/PO/')) result.category = 'po'
  else if (path.includes('/contracts/')) result.category = 'contract'
  else if (path.includes('/photos/')) result.category = 'photo'
  else if (path.includes('/drawings/')) result.category = 'drawing'
  else if (path.includes('/quotations/')) result.category = 'quotation'
  
  return result
}

/**
 * 获取目录路径（不包含文件名）
 */
export function getDirectoryPath(filePath: string): string {
  const parts = filePath.split('/')
  parts.pop() // 移除文件名
  return parts.join('/')
}

/**
 * 列出目录下的所有文件路径前缀
 */
export function getPathPrefixes(scope: FileScope, customerName: string, projectName: string, refName?: string): string[] {
  const prefixes: string[] = []
  const base = `${cleanPathComponent(customerName)}/${cleanPathComponent(projectName)}`
  
  switch (scope) {
    case 'product':
      if (refName) {
        prefixes.push(`${base}/products/${cleanPathComponent(refName)}/`)
      } else {
        prefixes.push(`${base}/products/`)
      }
      break
      
    case 'rfq':
      if (refName) {
        prefixes.push(`${base}/rfqs/${cleanPathComponent(refName)}/`)
      } else {
        prefixes.push(`${base}/rfqs/`)
      }
      break
      
    case 'order':
      if (refName) {
        prefixes.push(`${base}/orders/${cleanPathComponent(refName)}/`)
      } else {
        prefixes.push(`${base}/orders/`)
      }
      break
      
    case 'quotation':
      if (refName) {
        prefixes.push(`${base}/quotations/${cleanPathComponent(refName)}/`)
      } else {
        prefixes.push(`${base}/quotations/`)
      }
      break
      
    case 'project':
      prefixes.push(`${base}/`)
      break
      
    case 'customer':
      prefixes.push(`${cleanPathComponent(customerName)}/`)
      break
      
    default:
      prefixes.push(`${base}/general/`)
  }
  
  return prefixes
}
