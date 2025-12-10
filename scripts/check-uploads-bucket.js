/**
 * 检查 uploads bucket 状态
 * 运行: node scripts/check-uploads-bucket.js
 */

async function checkBucket() {
  try {
    console.log('🔍 检查 uploads bucket...\n')
    
    const response = await fetch('http://localhost:3000/api/storage/debug-uploads')
    const data = await response.json()
    
    console.log('📦 Buckets:', data.buckets)
    console.log('✅ uploads 存在:', data.uploads_exists)
    console.log('📁 uploads 文件数:', data.uploads_files.length)
    console.log('👥 客户数:', data.customers.length)
    
    if (data.uploads_exists) {
      console.log('\n✅ uploads bucket 已就绪！')
      console.log('\n下一步：访问 http://localhost:3000/setup-storage 完成初始化')
    } else {
      console.log('\n❌ uploads bucket 不存在')
      console.log('\n解决方案：')
      console.log('1. 访问 http://localhost:3000/setup-storage')
      console.log('2. 或手动在 Supabase Studio 创建 (http://localhost:54323)')
    }
    
  } catch (error) {
    console.error('❌ 检查失败:', error.message)
    console.log('\n请确保：')
    console.log('1. Supabase 已启动 (supabase start)')
    console.log('2. Next.js 已启动 (npm run dev)')
  }
}

checkBucket()
