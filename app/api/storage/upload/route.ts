/**
 * 文件上传 API - 纯目录结构方案
 * 
 * 特点：
 * - 不使用 files 表
 * - 完全基于目录路径
 * - 支持中文文件名
 * - 支持批量上传
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getFullFilePath, type PathConfig } from '@/lib/utils/storage-paths'

const STORAGE_BUCKET = 'documents'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    
    // 获取路径配置
    const customerName = formData.get('customerName') as string
    const projectName = formData.get('projectName') as string | undefined
    const directoryType = formData.get('directoryType') as any
    const entityName = formData.get('entityName') as string | undefined
    const allowOverwrite = formData.get('allowOverwrite') === 'true'
    
    // 验证必需参数
    if (!customerName) {
      return NextResponse.json(
        { error: '缺少 customerName 参数' },
        { status: 400 }
      )
    }
    
    // 获取文件
    const files: File[] = []
    for (const [key, value] of formData.entries()) {
      if (key.startsWith('file') && value instanceof File) {
        files.push(value)
      }
    }
    
    if (files.length === 0) {
      return NextResponse.json(
        { error: '没有文件上传' },
        { status: 400 }
      )
    }
    
    // 构建路径配置
    const pathConfig: PathConfig = {
      customerName,
      ...(projectName && { projectName }),
      ...(directoryType && { directoryType }),
      ...(entityName && { entityName })
    }
    
    // 上传所有文件
    const supabase = await createClient()
    const uploadResults = []
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      
      try {
        // 生成存储路径
        const storagePath = getFullFilePath(pathConfig, file.name, i)
        
        // 读取文件内容
        const buffer = await file.arrayBuffer()
        
        // 上传到 Supabase Storage
        const { data, error } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(storagePath, buffer, {
            upsert: allowOverwrite,
            contentType: file.type || 'application/octet-stream',
            cacheControl: '3600'
          })
        
        if (error) {
          // 文件已存在
          if (error.message?.includes('already exists')) {
            uploadResults.push({
              fileName: file.name,
              success: false,
              error: '文件已存在',
              skipped: true
            })
            continue
          }
          
          throw error
        }
        
        uploadResults.push({
          fileName: file.name,
          success: true,
          path: data.path,
          size: file.size
        })
      } catch (error) {
        console.error(`上传文件失败: ${file.name}`, error)
        uploadResults.push({
          fileName: file.name,
          success: false,
          error: error instanceof Error ? error.message : String(error)
        })
      }
    }
    
    // 统计结果
    const successCount = uploadResults.filter(r => r.success).length
    const failedCount = uploadResults.filter(r => !r.success && !r.skipped).length
    const skippedCount = uploadResults.filter(r => r.skipped).length
    
    return NextResponse.json({
      success: failedCount === 0,
      message: `成功上传 ${successCount} 个文件${skippedCount > 0 ? `，跳过 ${skippedCount} 个已存在文件` : ''}${failedCount > 0 ? `，失败 ${failedCount} 个` : ''}`,
      results: uploadResults,
      stats: {
        total: files.length,
        success: successCount,
        failed: failedCount,
        skipped: skippedCount
      }
    })
  } catch (error) {
    console.error('文件上传失败:', error)
    return NextResponse.json(
      { error: '服务器错误', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}
