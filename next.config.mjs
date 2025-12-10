/** @type {import('next').NextConfig} */
const nextConfig = {
  // 🐳 Docker 部署支持（生产环境启用）
  // output: 'standalone',  // 注释掉,开发环境不需要
  
  // ⚡ 性能优化
  reactStrictMode: true, // 严格模式，帮助发现潜在问题
  swcMinify: true,       // 使用 SWC 压缩（比 Terser 快 7 倍）
  
  // 🎯 编译优化
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'],
    } : false,
  },
  
  // 📦 实验性功能
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'], // 按需导入
  },
  
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    // ✅ 启用图片优化（自动压缩、格式转换、响应式）
    unoptimized: false,
    formats: ['image/webp', 'image/avif'], // 现代格式优先
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    // Supabase Storage 图片域名（如果使用）
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },
  // 允许局域网设备访问开发服务器
  allowedDevOrigins: [
    // 具体 IP 地址（推荐方式）
    'http://192.168.1.13:3001',
    'http://192.168.1.13:3000',
    // 常用本地地址
    'http://localhost:3001',
    'http://localhost:3000',
    'http://127.0.0.1:3001',
    'http://127.0.0.1:3000',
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
