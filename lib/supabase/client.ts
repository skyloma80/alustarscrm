"use client"

import { createBrowserClient } from '@supabase/ssr'
import { getSupabaseUrl, getSupabaseAnonKey } from './config'

/**
 * 创建 Supabase 浏览器客户端
 * 
 * 重要说明：
 * - createBrowserClient 内部使用单例模式，会缓存实例
 * - 这意味着第一次创建时的 URL 会被永久使用，即使环境变量改变
 * - 如果需要切换 Supabase URL，必须刷新整个页面（硬刷新：Ctrl+Shift+R）
 * 
 * 为什么会被缓存：
 * 1. @supabase/ssr 内部的单例缓存（性能优化）
 * 2. Next.js 的模块缓存
 * 3. 浏览器的 JavaScript 模块缓存
 * 
 * 解决方案：
 * - 修改 .env.local 后，重启开发服务器
 * - 在浏览器中硬刷新（Ctrl+Shift+R）清除所有缓存
 */
export function createClient() {
  // 每次都获取最新的 URL 和 Key
  // 虽然 createBrowserClient 会缓存实例，但至少确保使用最新的配置
  const url = getSupabaseUrl()
  const key = getSupabaseAnonKey()
  
  // 调试模式下输出当前使用的 URL
  if (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_SUPABASE_DEBUG === 'true') {
    console.log('🔌 创建 Supabase 客户端，URL:', url)
  }
  
  return createBrowserClient(url, key)
}

