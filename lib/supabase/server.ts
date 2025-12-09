import { createServerClient } from "@supabase/ssr"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"
import { cookies, headers } from "next/headers"
import type { Database } from "@/lib/supabase/types"

/**
 * 获取服务器端应使用的 Supabase URL
 * 根据请求来源动态选择
 */
async function getServerSupabaseUrl(): Promise<string> {
  try {
    const headersList = await headers()
    const host = headersList.get('host') || ''
    
    // 检测是否从局域网 IP 访问
    if (host.startsWith('192.168.') || host.startsWith('10.') || host.startsWith('172.')) {
      const lanUrl = process.env.NEXT_PUBLIC_SUPABASE_URL_LAN
      if (lanUrl) {
        console.log('🏠 服务器端检测到局域网请求，使用 LAN Supabase:', lanUrl)
        return lanUrl
      }
    }
    
    // 检测是否从外网域名访问
    const externalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL_EXTERNAL
    if (externalUrl) {
      // 如果 host 不是 localhost 也不是局域网 IP，认为是外网访问
      if (!host.includes('localhost') && 
          !host.includes('127.0.0.1') && 
          !host.startsWith('192.168.') && 
          !host.startsWith('10.') && 
          !host.startsWith('172.')) {
        console.log('🌐 服务器端检测到外网请求，使用隧道 Supabase:', externalUrl)
        return externalUrl
      }
    }
  } catch (error) {
    console.log('⚠️ 无法读取 headers，使用默认 Supabase URL')
  }
  
  // 默认使用环境变量配置的 URL
  return process.env.NEXT_PUBLIC_SUPABASE_URL!
}

export async function createClient() {
  const cookieStore = await cookies()
  const supabaseUrl = await getServerSupabaseUrl()

  return createServerClient<Database>(
    supabaseUrl,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  )
}

// 创建管理客户端（使用 service role key，拥有完全权限）
export function createAdminClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  )
}

