/**
 * 编号生成工具
 * 用于生成客户、供应商等业务实体的序列号
 */

import { createClient } from "@/lib/supabase/client"

/**
 * 生成客户编号
 * 格式: CUS-YYYYMMDD-0001
 */
export async function generateCustomerNumber(): Promise<string> {
  const supabase = createClient()
  const today = new Date().toISOString().split('T')[0].replace(/-/g, '') // YYYYMMDD
  const prefix = `CUS-${today}-`

  // 查询今天最后一个编号
  const { data, error } = await supabase
    .from('customers')
    .select('customer_number')
    .like('customer_number', `${prefix}%`)
    .order('customer_number', { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== 'PGRST116') { // PGRST116 = no rows
    console.error('Error fetching last customer number:', error)
  }

  let sequence = 1
  if (data?.customer_number) {
    // 提取序列号
    const lastSequence = parseInt(data.customer_number.split('-')[2] || '0')
    sequence = lastSequence + 1
  }

  // 格式化为 4 位数字
  const sequenceStr = sequence.toString().padStart(4, '0')
  return `${prefix}${sequenceStr}`
}

/**
 * 生成供应商编号
 * 格式: SUP-YYYYMMDD-0001
 */
export async function generateSupplierNumber(): Promise<string> {
  const supabase = createClient()
  const today = new Date().toISOString().split('T')[0].replace(/-/g, '') // YYYYMMDD
  const prefix = `SUP-${today}-`

  // 查询今天最后一个编号
  const { data, error } = await supabase
    .from('suppliers')
    .select('supplier_number')
    .like('supplier_number', `${prefix}%`)
    .order('supplier_number', { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching last supplier number:', error)
  }

  let sequence = 1
  if (data?.supplier_number) {
    const lastSequence = parseInt(data.supplier_number.split('-')[2] || '0')
    sequence = lastSequence + 1
  }

  const sequenceStr = sequence.toString().padStart(4, '0')
  return `${prefix}${sequenceStr}`
}

/**
 * 通用编号生成器
 * @param prefix 前缀 (如 'CUS', 'SUP', 'PRO')
 * @param tableName 表名
 * @param fieldName 字段名
 */
export async function generateNumber(
  prefix: string,
  tableName: string,
  fieldName: string
): Promise<string> {
  const supabase = createClient()
  const today = new Date().toISOString().split('T')[0].replace(/-/g, '')
  const fullPrefix = `${prefix}-${today}-`

  const { data, error } = await supabase
    .from(tableName)
    .select(fieldName)
    .like(fieldName, `${fullPrefix}%`)
    .order(fieldName, { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== 'PGRST116') {
    console.error(`Error fetching last ${prefix} number:`, error)
  }

  let sequence = 1
  if (data && typeof data === 'object') {
    const lastNumber = (data as Record<string, any>)[fieldName] as string
    const lastSequence = parseInt(lastNumber?.split('-')[2] || '0')
    sequence = lastSequence + 1
  }

  const sequenceStr = sequence.toString().padStart(4, '0')
  return `${fullPrefix}${sequenceStr}`
}

/**
 * 生成报价单号
 * 格式: QTN-000001
 */
export async function generateQuotationNumber(): Promise<string> {
  const supabase = createClient()
  
  // 查询最后一个报价单号
  const { data, error } = await supabase
    .from('quotations')
    .select('quotation_number')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching last quotation number:', error)
  }

  let nextNum = 1
  if (data?.quotation_number) {
    const match = data.quotation_number.match(/QTN-(\d+)/)
    if (match) {
      nextNum = parseInt(match[1]) + 1
    }
  }

  return `QTN-${String(nextNum).padStart(6, '0')}`
}

/**
 * 生成销售订单号
 * 格式: ORD-YYYY-XXXXX (年份-5位序号)
 * @param supabaseClient Supabase 客户端实例（服务器端或客户端）
 */
export async function generateOrderNumber(supabaseClient: any): Promise<string> {
  const currentYear = new Date().getFullYear()
  const prefix = `ORD-${currentYear}-`

  // 查询当前年份最后一个订单号
  const { data, error } = await supabaseClient
    .from('orders')
    .select('order_number')
    .like('order_number', `${prefix}%`)
    .order('order_number', { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching last order number:', error)
  }

  let sequence = 1
  if (data?.order_number) {
    // 提取序列号 (ORD-2025-00001 -> 00001)
    const match = data.order_number.match(/ORD-\d{4}-(\d+)/)
    if (match) {
      sequence = parseInt(match[1]) + 1
    }
  }

  // 格式化为 5 位数字
  const sequenceStr = sequence.toString().padStart(5, '0')
  return `${prefix}${sequenceStr}`
}

/**
 * 生成形式发票号
 * 格式: PI-YYYY-XXXXX (年份-5位序号)
 * @param supabaseClient Supabase 客户端实例（服务器端或客户端）
 */
export async function generateProformaInvoiceNumber(supabaseClient: any): Promise<string> {
  const currentYear = new Date().getFullYear()
  const prefix = `PI-${currentYear}-`

  // 查询当前年份最后一个 PI 号
  const { data, error } = await supabaseClient
    .from('invoices')
    .select('invoice_number')
    .eq('invoice_type', 'proforma')
    .like('invoice_number', `${prefix}%`)
    .order('invoice_number', { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching last PI number:', error)
  }

  let sequence = 1
  if (data?.invoice_number) {
    // 提取序列号 (PI-2025-00001 -> 00001)
    const match = data.invoice_number.match(/PI-\d{4}-(\d+)/)
    if (match) {
      sequence = parseInt(match[1]) + 1
    }
  }

  // 格式化为 5 位数字
  const sequenceStr = sequence.toString().padStart(5, '0')
  return `${prefix}${sequenceStr}`
}
