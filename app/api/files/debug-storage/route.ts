import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

/**
 * 调试 Storage 下载问题
 * 测试路径：/api/files/debug-storage?fileId=xxx
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const fileId = searchParams.get('fileId')
    
    if (!fileId) {
      return NextResponse.json({ error: '缺少 fileId 参数' }, { status: 400 })
    }
    
    const supabase = await createClient()
    
    // 1. 查询文件信息
    const { data: file, error: fileError } = await supabase
      .from('files')
      .select('*')
      .eq('id', fileId)
      .single()
    
    if (fileError || !file) {
      return NextResponse.json({ 
        error: '文件不存在',
        fileError 
      }, { status: 404 })
    }
    
    console.log('🔍 调试文件:', {
      fileId: file.id,
      fileName: file.name,
      filePath: file.path,
      fileSize: file.size,
      fileType: file.type,
      createdAt: file.created_at
    })
    
    // 2. 使用普通客户端下载（带 RLS）
    console.log('📥 测试 1: 普通客户端下载（带 RLS）')
    const { data: normalData, error: normalError } = await supabase.storage
      .from('documents')
      .download(file.path)
    
    const normalResult = {
      success: !normalError,
      error: normalError ? {
        message: normalError.message,
        details: JSON.stringify(normalError)
      } : null,
      blobSize: normalData ? (normalData as Blob).size : 0
    }
    console.log('✅ 普通客户端结果:', normalResult)
    
    // 3. 使用服务角色客户端下载（绕过 RLS）
    console.log('📥 测试 2: 服务角色客户端下载（绕过 RLS）')
    const serviceClient = createServiceClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )
    
    const { data: serviceData, error: serviceError } = await serviceClient.storage
      .from('documents')
      .download(file.path)
    
    const serviceResult = {
      success: !serviceError,
      error: serviceError ? {
        message: serviceError.message,
        details: JSON.stringify(serviceError)
      } : null,
      blobSize: serviceData ? (serviceData as Blob).size : 0
    }
    console.log('✅ 服务角色客户端结果:', serviceResult)
    
    // 4. 检查文件是否真实存在
    console.log('📥 测试 3: 检查文件列表')
    const { data: listData, error: listError } = await serviceClient.storage
      .from('documents')
      .list(file.path.substring(0, file.path.lastIndexOf('/')), {
        search: file.name
      })
    
    const listResult = {
      success: !listError,
      error: listError,
      found: listData && listData.length > 0,
      fileInfo: listData && listData.length > 0 ? listData[0] : null
    }
    console.log('✅ 文件列表结果:', listResult)
    
    // 5. 尝试获取公开 URL
    console.log('📥 测试 4: 获取公开 URL')
    const { data: urlData } = serviceClient.storage
      .from('documents')
      .getPublicUrl(file.path)
    
    console.log('✅ 公开 URL:', urlData.publicUrl)
    
    // 返回诊断结果
    return NextResponse.json({
      file: {
        id: file.id,
        name: file.name,
        path: file.path,
        size: file.size,
        type: file.type,
        createdAt: file.created_at
      },
      tests: {
        normalClient: normalResult,
        serviceRoleClient: serviceResult,
        fileList: listResult,
        publicUrl: urlData.publicUrl
      },
      diagnosis: {
        fileExistsInDB: true,
        fileExistsInStorage: listResult.found,
        normalClientCanDownload: normalResult.success,
        serviceRoleCanDownload: serviceResult.success,
        possibleIssues: [
          !listResult.found && '❌ 文件在 Storage 中不存在',
          !normalResult.success && normalResult.success === serviceResult.success && '❌ Storage 内部错误（与权限无关）',
          !normalResult.success && serviceResult.success && '❌ RLS 权限问题',
          normalResult.success && '✅ 没有问题，下载成功'
        ].filter(Boolean)
      }
    })
  } catch (error) {
    console.error('❌ 调试过程出错:', error)
    return NextResponse.json({ 
      error: '调试失败',
      message: error instanceof Error ? error.message : String(error)
    }, { status: 500 })
  }
}
