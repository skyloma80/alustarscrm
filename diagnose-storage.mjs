#!/usr/bin/env node

/**
 * Storage 诊断脚本
 * 运行: node diagnose-storage.mjs
 */

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// 加载环境变量
dotenv.config({ path: join(__dirname, '.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseServiceKey) {
  console.error('❌ 缺少 SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

console.log('🔍 开始诊断 Storage...\n')
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')

// 1. 检查 Storage Buckets
console.log('📦 Storage Buckets:')
const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets()
if (bucketsError) {
  console.error('❌ 获取 buckets 失败:', bucketsError)
} else {
  console.table(buckets)
}

// 2. 统计 files 表
console.log('\n📊 Files 表统计:')
const { count: filesCount, error: filesError } = await supabase
  .from('files')
  .select('*', { count: 'exact', head: true })
if (filesError) {
  console.error('❌ 查询失败:', filesError)
} else {
  console.log(`   总文件数: ${filesCount}`)
}

// 3. 查询所有文件
console.log('\n📄 所有文件列表:')
const { data: allFiles, error: allFilesError } = await supabase
  .from('files')
  .select('id, name, path, size, created_by, created_at')
  .order('created_at', { ascending: false })
  .limit(20)

if (allFilesError) {
  console.error('❌ 查询失败:', allFilesError)
} else {
  console.table(allFiles)
}

// 4. 列出 Storage 中的文件
console.log('\n💾 Storage 中的文件:')
const { data: storageFiles, error: storageError } = await supabase.storage
  .from('documents')
  .list('', { limit: 100 })

if (storageError) {
  console.error('❌ 列出文件失败:', storageError)
} else {
  console.log(`   Storage 文件数: ${storageFiles.length}`)
  if (storageFiles.length > 0) {
    console.table(storageFiles.slice(0, 20).map(f => ({
      名称: f.name,
      大小: `${(f.metadata?.size / 1024).toFixed(2)} KB`,
      创建时间: new Date(f.created_at).toLocaleString('zh-CN')
    })))
  }
}

// 5. 检查特定文件
console.log('\n🔍 检查问题文件:')
const problemFileIds = [
  '74f9d14f-6ce8-4885-b198-f2e8224e01a3',
  '2b2d65e5-284f-4009-adc4-5666d078ba2f'
]

for (const fileId of problemFileIds) {
  const { data: file, error: fileError } = await supabase
    .from('files')
    .select('*')
    .eq('id', fileId)
    .maybeSingle()
  
  if (fileError) {
    console.log(`   ❌ ${fileId}: 查询失败 -`, fileError.message)
  } else if (!file) {
    console.log(`   ⚠️  ${fileId}: 数据库中不存在`)
  } else {
    // 检查 Storage 中是否存在
    const { data: storageData, error: storageCheckError } = await supabase.storage
      .from('documents')
      .download(file.path)
    
    const storageStatus = storageCheckError ? '❌ Storage 缺失' : '✅ Storage 存在'
    
    console.log(`   📄 ${file.name}`)
    console.log(`      ID: ${file.id}`)
    console.log(`      路径: ${file.path}`)
    console.log(`      状态: ${storageStatus}`)
    if (storageCheckError) {
      console.log(`      错误: ${storageCheckError.message}`)
    }
  }
}

// 6. 检查 file_access_logs 表
console.log('\n📝 file_access_logs 表:')
const { data: logs, error: logsError } = await supabase
  .from('file_access_logs')
  .select('*')
  .limit(1)

if (logsError) {
  if (logsError.code === '42P01') {
    console.log('   ⚠️  表不存在，需要创建')
  } else {
    console.log('   ❌ 查询失败:', logsError.message)
  }
} else {
  console.log('   ✅ 表存在')
}

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
console.log('✅ 诊断完成\n')
