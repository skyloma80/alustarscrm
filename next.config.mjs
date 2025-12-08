/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // 将 Supabase 代理到同一域名下（仅用于文件访问等特殊场景）
  // 注意：正常的 Supabase API 调用仍然使用 NEXT_PUBLIC_SUPABASE_URL
  async rewrites() {
    return [
      {
        source: '/supabase-storage/:path*',
        destination: 'http://localhost:54421/storage/v1/:path*',
      },
    ]
  },
  // 允许局域网设备访问开发服务器
  // 使用通配符允许所有局域网IP访问（开发环境）
  allowedDevOrigins: [
    // HTTP 支持
    'http://192.168.*.*',           // 家庭/办公室局域网
    'http://172.*.*.*',             // Docker/Hyper-V虚拟网络
    'http://10.*.*.*',              // 企业内网 ⭐
    'http://localhost',
    'http://127.0.0.1',
    // HTTPS 支持
    'https://192.168.*.*',
    'https://172.*.*.*',
    'https://10.*.*.*',
    'https://localhost',
    'https://127.0.0.1',
    // WebSocket 支持（HMR 热更新）
    'ws://192.168.*.*',
    'ws://172.*.*.*',
    'ws://10.*.*.*',                // 企业内网 WebSocket ⭐
    'ws://localhost',
    'ws://127.0.0.1',
    // WebSocket Secure 支持
    'wss://192.168.*.*',
    'wss://172.*.*.*',
    'wss://10.*.*.*',
    'wss://localhost',
    'wss://127.0.0.1',
  ],
  webpack: (config, { isServer }) => {
    // 确保 puppeteer 只在服务器端打包
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }
    return config;
  },
}

export default nextConfig
