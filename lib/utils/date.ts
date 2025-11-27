/**
 * 日期格式化工具函数
 * 统一使用 yyyy/MM/dd 格式
 */

import { format as dateFnsFormat } from 'date-fns'

/**
 * 格式化日期为 yyyy/MM/dd 格式
 * @param date - 日期字符串、Date对象或null/undefined
 * @param fallback - 当日期无效时返回的默认值，默认为 '-'
 * @returns 格式化后的日期字符串，如 "2025/11/27"
 */
export function formatDate(date: string | Date | null | undefined, fallback: string = '-'): string {
  if (!date) return fallback
  
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date
    if (isNaN(dateObj.getTime())) return fallback
    return dateFnsFormat(dateObj, 'yyyy/MM/dd')
  } catch {
    return fallback
  }
}

/**
 * 格式化日期时间为 yyyy/MM/dd HH:mm 格式
 * @param date - 日期字符串、Date对象或null/undefined
 * @param fallback - 当日期无效时返回的默认值，默认为 '-'
 * @returns 格式化后的日期时间字符串，如 "2025/11/27 14:30"
 */
export function formatDateTime(date: string | Date | null | undefined, fallback: string = '-'): string {
  if (!date) return fallback
  
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date
    if (isNaN(dateObj.getTime())) return fallback
    return dateFnsFormat(dateObj, 'yyyy/MM/dd HH:mm')
  } catch {
    return fallback
  }
}
