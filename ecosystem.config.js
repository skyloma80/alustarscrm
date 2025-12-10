// PM2 配置文件
module.exports = {
  apps: [{
    name: 'alustars-crm',
    script: 'node_modules/next/dist/bin/next',
    args: 'start',
    instances: 1,  // 单实例，可改为 'max' 使用所有 CPU 核心
    exec_mode: 'fork',  // Windows 上使用 fork 模式
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
}
