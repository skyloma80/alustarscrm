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
  const lanUrl = process.env.NEXT_PUBLIC_SUPABASE_URL_LAN
  const externalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL_EXTERNAL
  
  // 是否启用调试日志（通过环境变量控制）
  const debugMode = process.env.NEXT_PUBLIC_SUPABASE_DEBUG === 'true'
  
  // 服务器端使用默认 URL
  if (typeof window === 'undefined') {
    return defaultUrl
  }
  
  const hostname = window.location.hostname
  
  // 只在调试模式下输出日志
  if (debugMode) {
    console.log('🔍 调试信息:', { hostname, defaultUrl, lanUrl, externalUrl })
  }
  
  // 1️⃣ 局域网 IP → 使用局域网 Supabase
  // ⚠️ 注意：局域网访问时，Supabase 必须也在同一局域网可访问
  if (hostname.startsWith('192.168.') || hostname.startsWith('10.') || hostname.startsWith('172.')) {
    if (lanUrl && lanUrl !== defaultUrl) {
      if (debugMode) {
        console.log('🏠 检测到局域网访问，使用内网 Supabase:', lanUrl)
      }
      return lanUrl
    }
    // 如果 LAN URL 未配置或与默认相同，使用默认 URL
    if (debugMode) {
      console.log('💻 局域网访问但未配置独立 LAN URL，使用默认:', defaultUrl)
    }
    return defaultUrl
  }
  
  // 2️⃣ localhost / 127.0.0.1 → 使用默认 URL
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    if (debugMode) {
      console.log('💻 检测到本机访问，使用默认 Supabase:', defaultUrl)
    }
    return defaultUrl
  }
  
  // 3️⃣ 外网访问 → 使用 cloudflared 隧道
  if (externalUrl) {
    if (debugMode) {
      console.log('🌐 检测到外网访问，使用隧道 Supabase:', externalUrl)
    }
    return externalUrl
  }
  
  // 4️⃣ 其他情况：使用默认 URL
  if (debugMode) {
    console.log('⚙️ 使用默认 Supabase:', defaultUrl)
  }
  return defaultUrl
}

/**
 * 获取 Supabase Anon Key
 */
export function getSupabaseAnonKey(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
}
