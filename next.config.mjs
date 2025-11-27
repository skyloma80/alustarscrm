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
  // 允许局域网设备访问开发服务器
  // 使用通配符允许所有局域网IP访问（开发环境）
  allowedDevOrigins: [
    'http://192.168.*.*:3000',      // 家庭/办公室局域网（主要使用）
    'http://172.*.*.*:3000',        // Docker/Hyper-V虚拟网络（本机内部）
    'http://10.*.*.*:3000',         // 企业内网
    'http://localhost:3000',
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
