/**
 * 动态 Supabase URL 配置
 * 根据访问方式自动选择最优 Supabase URL
 */

/**
 * 检测是否在局域网内访问
 */
export function isLocalNetworkAccess(): boolean {
  if (typeof window === 'undefined') {
    // 服务器端默认使用公网 URL
    return false
  }

  const hostname = window.location.hostname
  
  // 检测是否是局域网 IP
  const isLAN = 
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.startsWith('192.168.') ||
    hostname.startsWith('10.') ||
    hostname.startsWith('172.')
  
  return isLAN
}

/**
 * 获取 Supabase URL
 * 根据访问方式自动选择最优 URL
 */
export function getSupabaseUrl(): string {
  // 优先使用环境变量中的默认 URL（外网）
  const defaultUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  
  // 服务器端使用默认 URL
  if (typeof window === 'undefined') {
    return defaultUrl
  }
  
  const hostname = window.location.hostname
  
  // 1️⃣ localhost / 127.0.0.1 → 使用 localhost Supabase
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    const localhostUrl = process.env.NEXT_PUBLIC_SUPABASE_URL_LOCALHOST
    if (localhostUrl) {
      console.log('💻 检测到本机访问，使用 localhost Supabase:', localhostUrl)
      return localhostUrl
    }
  }
  
  // 2️⃣ 局域网 IP → 使用局域网 Supabase
  if (hostname.startsWith('192.168.') || hostname.startsWith('10.') || hostname.startsWith('172.')) {
    const lanUrl = process.env.NEXT_PUBLIC_SUPABASE_URL_LAN
    if (lanUrl) {
      console.log('🏠 检测到局域网访问，使用内网 Supabase:', lanUrl)
      return lanUrl
    }
  }
  
  // 3️⃣ 其他（外网）→ 使用 cloudflared 隧道
  console.log('🌐 使用公网 Supabase:', defaultUrl)
  return defaultUrl
}

/**
 * 获取 Supabase Anon Key
 */
export function getSupabaseAnonKey(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
}
