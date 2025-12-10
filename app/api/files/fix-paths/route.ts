import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

/**
 * 修复文件路径错误
 * 扫描所有文件，检测路径是否正确，并提供修复选项
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const autoFix = searchParams.get('autoFix') === 'true'
    const limit = parseInt(searchParams.get('limit') || '100')
    
    const supabase = await createClient()
    const serviceClient = createServiceClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )
    
    // 1. 获取所有文件记录
    const { data: files, error: filesError } = await supabase
      .from('files')
      .select('*')
      .limit(limit)
    
    if (filesError || !files) {
      return NextResponse.json({ 
        error: '查询文件失败',
        filesError 
      }, { status: 500 })
    }
    
    // console.log(`🔍 开始扫描 ${files.length} 个文件...`)
    
    const results = []
    let checkedCount = 0
    let errorCount = 0
    let fixedCount = 0
    
    for (const file of files) {
      checkedCount++
      
      // 2. 检查文件是否存在于记录的路径
      const { data: directDownload, error: directError } = await serviceClient.storage
        .from('documents')
        .download(file.path)
      
      if (!directError && directDownload) {
        // 路径正确，文件可以直接下载
        // console.log(`✅ [${checkedCount}/${files.length}] ${file.name} - 路径正确`)
        continue
      }
      
      // 3. 路径错误，尝试在子文件夹中查找
      // console.log(`❌ [${checkedCount}/${files.length}] ${file.name} - 路径错误，开始搜索...`)
      errorCount++
      
      const folderPath = file.path.substring(0, file.path.lastIndexOf('/'))
      const { data: listData } = await serviceClient.storage
        .from('documents')
        .list(folderPath, {
          limit: 100,
          search: ''
        })
      
      let actualPath = null
      
      // 递归搜索
      if (listData) {
        for (const item of listData) {
          if (item.name === file.name) {
            // 找到同名文件夹，查看其中是否有文件
            const subPath = `${folderPath}/${item.name}`
            const { data: subListData } = await serviceClient.storage
              .from('documents')
              .list(subPath, {
                limit: 10
              })
            
            if (subListData && subListData.length > 0) {
              // 找到文件（通常是第一个）
              actualPath = `${subPath}/${subListData[0].name}`
              // console.log(`🔍 找到实际路径: ${actualPath}`)
              
              // 测试是否可以下载
              const { data: testDownload } = await serviceClient.storage
                .from('documents')
                .download(actualPath)
              
              if (testDownload) {
                // console.log(`✅ 确认文件可下载`)
                break
              }
            }
          }
        }
      }
      
      if (actualPath) {
        const result: any = {
          fileId: file.id,
          fileName: file.name,
          oldPath: file.path,
          newPath: actualPath,
          status: 'found',
          fixed: false
        }
        
        // 4. 自动修复
        if (autoFix) {
          const { error: updateError } = await supabase
            .from('files')
            .update({ path: actualPath })
            .eq('id', file.id)
          
          if (!updateError) {
            result.fixed = true
            fixedCount++
            // console.log(`✅ 已修复: ${file.name}`)
          } else {
            result.status = 'fix_failed'
            result.error = updateError.message
            // console.error(`❌ 修复失败: ${file.name}`, updateError)
          }
        }
        
        results.push(result)
      } else {
        results.push({
          fileId: file.id,
          fileName: file.name,
          oldPath: file.path,
          status: 'not_found',
          message: '无法在 Storage 中找到文件'
        })
        // console.log(`❌ 未找到: ${file.name}`)
      }
    }
    
    const summary = {
      total: files.length,
      checked: checkedCount,
      correct: checkedCount - errorCount,
      errors: errorCount,
      fixed: fixedCount,
      autoFix: autoFix
    }
    
    // console.log('📊 扫描完成:', summary)
    
    return NextResponse.json({
      summary,
      issues: results,
      message: autoFix 
        ? `已修复 ${fixedCount} 个文件路径` 
        : `发现 ${results.length} 个文件路径错误，添加 ?autoFix=true 参数自动修复`
    })
  } catch (error) {
    console.error('❌ 修复过程出错:', error)
    return NextResponse.json({
      error: '修复失败',
      message: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
}
