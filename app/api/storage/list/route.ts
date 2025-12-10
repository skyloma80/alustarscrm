/**
 * 文件列表查询 API - 纯目录结构方案
 * 
 * 功能：
 * - 根据业务路径查询文件
 * - 不依赖 files 表
 * - 支持递归查询
 * - 自动解码中文文件名
 */

import { NextRequest, NextResponse } from 'next/server'
import {  listDirectory, listDirectoryRecursive } from '@/lib/supabase/storage-directories'
import { 
  getCustomerPath, 
  getProjectPath, 
  getEntityPath,
  getBusinessDirectoryPath,
  decodeStoragePath,
  type PathConfig 
} from '@/lib/utils/storage-paths'
import { extractOriginalName } from '@/lib/utils/chinese-filename'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    // 获取查询参数
    const customerName = searchParams.get('customerName')
    const projectName = searchParams.get('projectName')
    const directoryType = searchParams.get('directoryType') as any
    const entityName = searchParams.get('entityName')
    const recursive = searchParams.get('recursive') === 'true'
    
    // 构建查询路径
    let queryPath = ''
    
    if (customerName) {
      queryPath = getCustomerPath(customerName)
      
      if (projectName) {
        queryPath = getProjectPath(customerName, projectName)
        
        if (directoryType) {
          const pathConfig: PathConfig = {
            customerName,
            projectName,
            directoryType
          }
          
          queryPath = getBusinessDirectoryPath(pathConfig)
          
          if (entityName) {
            queryPath = getEntityPath({
              ...pathConfig,
              entityName
            })
          }
        }
      }
    }
    
    // 查询文件
    const result = recursive 
      ? await listDirectoryRecursive(queryPath)
      : await listDirectory(queryPath)
    
    if (result.error) {
      return NextResponse.json(
        { error: '查询文件失败', details: result.error },
        { status: 500 }
      )
    }
    
    // ✅ Base64 解码文件名并添加可读路径
    const filesWithInfo = result.files.map(file => {
      const pathInfo = file.path || file.name
      const fileName = pathInfo.split('/').pop() || pathInfo
      
      return {
        ...file,
        name: pathInfo,                              // 原始存储路径
        path: pathInfo,                              // 原始存储路径
        displayName: extractOriginalName(fileName),  // ✅ Base64解码后的文件名
        displayPath: decodeStoragePath(pathInfo),    // ✅ Base64解码后的完整路径
        size: file.metadata?.size || 0,
        mimeType: file.metadata?.mimetype || 'application/octet-stream',
        createdAt: file.created_at,
        updatedAt: file.updated_at
      }
    })
    
    return NextResponse.json({
      success: true,
      path: queryPath,
      displayPath: decodeStoragePath(queryPath),
      files: filesWithInfo,
      total: filesWithInfo.length
    })
  } catch (error) {
    console.error('查询文件列表失败:', error)
    return NextResponse.json(
      { error: '服务器错误', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}

/**
 * 快捷查询：通过业务类型和名称查询文件
 * 
 * 示例：
 * - GET /api/storage/list/quick?type=customer&name=阿里巴巴
 * - GET /api/storage/list/quick?type=order&customerName=阿里巴巴&projectName=2024项目&orderNumber=ORD-2024-00001
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, customerName, projectName, entityNumber, entityType } = body
    
    let queryPath = ''
    
    switch (type) {
      case 'customer':
        if (!customerName) {
          return NextResponse.json({ error: '缺少 customerName' }, { status: 400 })
        }
        queryPath = getCustomerPath(customerName)
        break
        
      case 'project':
        if (!customerName || !projectName) {
          return NextResponse.json({ error: '缺少必需参数' }, { status: 400 })
        }
        queryPath = getProjectPath(customerName, projectName)
        break
        
      case 'entity':
        if (!customerName || !projectName || !entityType || !entityNumber) {
          return NextResponse.json({ error: '缺少必需参数' }, { status: 400 })
        }
        queryPath = getEntityPath({
          customerName,
          projectName,
          directoryType: entityType,
          entityName: entityNumber
        })
        break
        
      default:
        return NextResponse.json({ error: '无效的 type 参数' }, { status: 400 })
    }
    
    // 递归查询该路径下的所有文件
    const { files, error } = await listDirectoryRecursive(queryPath)
    
    if (error) {
      return NextResponse.json(
        { error: '查询文件失败', details: error },
        { status: 500 }
      )
    }
    
    // ✅ Base64 解码文件名
    const filesWithInfo = files.map(file => {
      const pathInfo = file.path || file.name
      const fileName = pathInfo.split('/').pop() || pathInfo
      
      return {
        ...file,
        name: pathInfo,                              // 原始存储路径
        path: pathInfo,                              // 原始存储路径
        displayName: extractOriginalName(fileName),  // ✅ Base64解码后的文件名
        displayPath: decodeStoragePath(pathInfo),    // ✅ Base64解码后的完整路径
        size: file.metadata?.size || 0,
        mimeType: file.metadata?.mimetype || 'application/octet-stream'
      }
    })
    
    return NextResponse.json({
      success: true,
      type,
      queryPath,
      displayPath: decodeStoragePath(queryPath),
      files: filesWithInfo,
      total: filesWithInfo.length
    })
  } catch (error) {
    console.error('快捷查询失败:', error)
    return NextResponse.json(
      { error: '服务器错误', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}
