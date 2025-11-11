/**
 * 重复检查工具
 * 用于检查客户、供应商等实体是否重复
 */

import { createClient } from "@/lib/supabase/client"

export interface DuplicateCheckResult {
  isDuplicate: boolean
  field: string
  existingId?: string
  existingName?: string
}

/**
 * 检查客户是否重复
 */
export async function checkCustomerDuplicate(
  name: string,
  email?: string,
  excludeId?: string
): Promise<DuplicateCheckResult[]> {
  const supabase = createClient()
  const duplicates: DuplicateCheckResult[] = []

  // 检查公司名称
  if (name) {
    const query = supabase
      .from('customers')
      .select('id, name')
      .ilike('name', name)

    if (excludeId) {
      query.neq('id', excludeId)
    }

    const { data, error } = await query.limit(1).single()

    if (!error && data) {
      duplicates.push({
        isDuplicate: true,
        field: 'name',
        existingId: data.id,
        existingName: data.name,
      })
    }
  }

  // 检查邮箱
  if (email) {
    const query = supabase
      .from('customers')
      .select('id, name, email')
      .ilike('email', email)

    if (excludeId) {
      query.neq('id', excludeId)
    }

    const { data, error } = await query.limit(1).single()

    if (!error && data) {
      duplicates.push({
        isDuplicate: true,
        field: 'email',
        existingId: data.id,
        existingName: data.name,
      })
    }
  }

  return duplicates
}

/**
 * 检查供应商是否重复
 */
export async function checkSupplierDuplicate(
  name: string,
  email?: string,
  excludeId?: string
): Promise<DuplicateCheckResult[]> {
  const supabase = createClient()
  const duplicates: DuplicateCheckResult[] = []

  // 检查公司名称
  if (name) {
    const query = supabase
      .from('suppliers')
      .select('id, name')
      .ilike('name', name)

    if (excludeId) {
      query.neq('id', excludeId)
    }

    const { data, error } = await query.limit(1).single()

    if (!error && data) {
      duplicates.push({
        isDuplicate: true,
        field: 'name',
        existingId: data.id,
        existingName: data.name,
      })
    }
  }

  // 检查邮箱
  if (email) {
    const query = supabase
      .from('suppliers')
      .select('id, name, email')
      .ilike('email', email)

    if (excludeId) {
      query.neq('id', excludeId)
    }

    const { data, error } = await query.limit(1).single()

    if (!error && data) {
      duplicates.push({
        isDuplicate: true,
        field: 'email',
        existingId: data.id,
        existingName: data.name,
      })
    }
  }

  return duplicates
}

/**
 * 通用重复检查
 */
export async function checkDuplicate(
  tableName: string,
  field: string,
  value: string,
  excludeId?: string
): Promise<boolean> {
  const supabase = createClient()

  const query = supabase
    .from(tableName)
    .select('id')
    .ilike(field, value)

  if (excludeId) {
    query.neq('id', excludeId)
  }

  const { data, error } = await query.limit(1).single()

  return !error && data !== null
}
