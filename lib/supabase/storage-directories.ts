/**
 * 存储目录管理工具
 * 
 * 功能：
 * - 自动创建业务实体目录
 * - 初始化标准项目目录结构
 * - 检查目录是否存在
 * 
 * 注意：Supabase Storage 的目录是虚拟的，通过文件路径隐式创建
 */

import { createClient } from '@/lib/supabase/client'
import { 
  getCustomerPath, 
  getProjectPath, 
  getStandardProjectDirectories,
  getEntityPath,
  type PathConfig,
  type BusinessDirectoryType 
} from '@/lib/utils/storage-paths'

const STORAGE_BUCKET = 'documents'

// 占位文件功能已移除
// Supabase Storage 中目录是虚拟的，会在上传实际文件时自动创建

/**
 * 创建客户目录
 * @param customerName 客户名称
 * @returns 操作结果
 */
export async function createCustomerDirectory(customerName: string): Promise<{
  success: boolean
  path: string
  error?: any
}> {
  try {
    const path = getCustomerPath(customerName)
    
    console.log(`📁 客户目录路径: ${customerName} -> ${path}`)
    console.log(`ℹ️  目录将在上传文件时自动创建`)
    
    return {
      success: true,
      path
    }
  } catch (error) {
    console.error('获取客户目录路径失败:', error)
    return {
      success: false,
      path: '',
      error
    }
  }
}

/**
 * 创建项目目录及标准子目录
 * @param customerName 客户名称
 * @param projectName 项目名称
 * @returns 操作结果
 */
export async function createProjectDirectory(
  customerName: string,
  projectName: string
): Promise<{
  success: boolean
  path: string
  subdirectories: string[]
  error?: any
}> {
  try {
    const projectPath = getProjectPath(customerName, projectName)
    const standardDirs = getStandardProjectDirectories(customerName, projectName)
    
    console.log(`📁 项目目录路径: ${customerName}/${projectName}`)
    console.log(`📁 标准子目录:`, standardDirs)
    console.log(`ℹ️  目录将在上传文件时自动创建`)
    
    return {
      success: true,
      path: projectPath,
      subdirectories: standardDirs
    }
  } catch (error) {
    console.error('获取项目目录路径失败:', error)
    return {
      success: false,
      path: '',
      subdirectories: [],
      error
    }
  }
}

/**
 * 创建实体目录（RFQ、订单、产品等）
 * @param config 路径配置
 * @returns 操作结果
 */
export async function createEntityDirectory(config: PathConfig): Promise<{
  success: boolean
  path: string
  error?: any
}> {
  try {
    const path = getEntityPath(config)
    
    console.log(`📁 ${config.directoryType}目录路径: ${config.entityName} -> ${path}`)
    console.log(`ℹ️  目录将在上传文件时自动创建`)
    
    return {
      success: true,
      path
    }
  } catch (error) {
    console.error('获取实体目录路径失败:', error)
    return {
      success: false,
      path: '',
      error
    }
  }
}

/**
 * 检查目录是否存在（通过列出文件）
 * @param path 目录路径
 * @returns 是否存在
 */
export async function directoryExists(path: string): Promise<boolean> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .list(path, {
        limit: 1
      })
    
    if (error) {
      console.error('检查目录失败:', error)
      return false
    }
    
    return data !== null
  } catch (error) {
    console.error('检查目录失败:', error)
    return false
  }
}

/**
 * 列出目录下的所有文件（不递归）
 * @param path 目录路径
 * @returns 文件列表
 */
export async function listDirectory(path: string): Promise<{
  files: Array<{
    name: string
    id: string
    metadata: any
  }>
  error?: any
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .list(path, {
        limit: 1000,
        sortBy: { column: 'created_at', order: 'desc' }
      })
    
    if (error) {
      return { files: [], error }
    }
    
    // 过滤掉文件夹（id 为 null 的项）
    const files = (data || []).filter(item => item.id !== null)
    
    return { files }
  } catch (error) {
    return { files: [], error }
  }
}

/**
 * 递归列出目录下所有文件
 * @param path 目录路径
 * @returns 所有文件列表
 */
export async function listDirectoryRecursive(
  path: string = '',
  allFiles: any[] = []
): Promise<{
  files: any[]
  error?: any
}> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .list(path, {
        limit: 1000,
        sortBy: { column: 'created_at', order: 'desc' }
      })
    
    if (error) {
      return { files: allFiles, error }
    }
    
    if (!data) {
      return { files: allFiles }
    }
    
    for (const item of data) {
      const itemPath = path ? `${path}/${item.name}` : item.name
      
      // 如果 id 为 null，说明是文件夹
      if (item.id === null) {
        // 递归加载文件夹内容
        await listDirectoryRecursive(itemPath, allFiles)
      } else {
        // 是文件，添加完整路径
        allFiles.push({
          ...item,
          name: itemPath,
          path: itemPath
        })
      }
    }
    
    return { files: allFiles }
  } catch (error) {
    return { files: allFiles, error }
  }
}

/**
 * 删除目录（递归删除所有文件）
 * @param path 目录路径
 * @returns 操作结果
 */
export async function deleteDirectory(path: string): Promise<{
  success: boolean
  deletedCount: number
  error?: any
}> {
  try {
    // 先列出所有文件
    const { files, error: listError } = await listDirectoryRecursive(path)
    
    if (listError) {
      return { success: false, deletedCount: 0, error: listError }
    }
    
    if (files.length === 0) {
      return { success: true, deletedCount: 0 }
    }
    
    // 删除所有文件
    const supabase = createClient()
    const filePaths = files.map(f => f.path)
    
    const { error: deleteError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove(filePaths)
    
    if (deleteError) {
      return { success: false, deletedCount: 0, error: deleteError }
    }
    
    console.log(`🗑️ 删除目录: ${path}, 删除文件数: ${files.length}`)
    
    return {
      success: true,
      deletedCount: files.length
    }
  } catch (error) {
    console.error('删除目录失败:', error)
    return {
      success: false,
      deletedCount: 0,
      error
    }
  }
}

/**
 * 获取目录统计信息
 * @param path 目录路径
 * @returns 统计信息
 */
export async function getDirectoryStats(path: string): Promise<{
  totalFiles: number
  totalSize: number
  fileTypes: Record<string, number>
  error?: any
}> {
  try {
    const { files, error } = await listDirectoryRecursive(path)
    
    if (error) {
      return {
        totalFiles: 0,
        totalSize: 0,
        fileTypes: {},
        error
      }
    }
    
    const totalFiles = files.length
    const totalSize = files.reduce((sum, file) => sum + (file.metadata?.size || 0), 0)
    
    // 统计文件类型
    const fileTypes: Record<string, number> = {}
    files.forEach(file => {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'unknown'
      fileTypes[ext] = (fileTypes[ext] || 0) + 1
    })
    
    return {
      totalFiles,
      totalSize,
      fileTypes
    }
  } catch (error) {
    return {
      totalFiles: 0,
      totalSize: 0,
      fileTypes: {},
      error
    }
  }
}
