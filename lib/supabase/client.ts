"use client"

import { createBrowserClient } from '@supabase/ssr'
import { getSupabaseUrl, getSupabaseAnonKey } from './config'

/**
 * 创建 Supabase 浏览器客户端
 * 
 * 注意：createBrowserClient 内部已实现单例模式
 * 在浏览器环境下，默认会缓存并复用同一个实例
 */
export function createClient() {
  // createBrowserClient 内部会自动处理单例逻辑
  // 所以这里每次调用都是安全的，不会创建多个实例
  return createBrowserClient(
    getSupabaseUrl(),
    getSupabaseAnonKey()
  )
}

