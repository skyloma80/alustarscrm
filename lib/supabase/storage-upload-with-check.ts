import { createClient } from './client'

/**
 * 文件上传结果
 */
export interface UploadResult {
  success: boolean
  path?: string
  error?: string
  warning?: string
}

/**
 * 重名文件检查结果
 */
export interface FileConflictCheck {
  exists: boolean
  canOverwrite: boolean
  existingFile?: {
    name: string
    owner: string
    ownerName?: string
    createdAt: string
  }
  message: string
}

/**
 * 检查文件是否存在以及是否有权限覆盖
 */
export async function checkFileConflict(
  filePath: string
): Promise<FileConflictCheck> {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return {
        exists: false,
        canOverwrite: false,
        message: '请先登录'
      }
    }
    
    // 解析路径
    const pathParts = filePath.split('/')
    const fileName = pathParts.pop() || ''
    const directory = pathParts.join('/')
    
    // 查询文件是否存在
    const { data: files, error } = await supabase.storage
      .from('documents')
      .list(directory, {
        search: fileName
      })
    
    if (error) {
      console.error('检查文件冲突失败:', error)
      return {
        exists: false,
        canOverwrite: true,
        message: '无法检查文件，将尝试上传'
      }
    }
    
    // 文件不存在，可以上传
    if (!files || files.length === 0) {
      return {
        exists: false,
        canOverwrite: true,
        message: '文件不存在，可以上传'
      }
    }
    
    // 文件存在，检查所有者
    const existingFile = files[0]
    const isOwner = existingFile.owner === user.id
    
    if (isOwner) {
      return {
        exists: true,
        canOverwrite: true,
        existingFile: {
          name: existingFile.name,
          owner: existingFile.owner || '',
          createdAt: existingFile.created_at || ''
        },
        message: '文件已存在，你是创建者，可以覆盖'
      }
    } else {
      // 尝试获取所有者信息
      let ownerName = '未知用户'
      if (existingFile.owner) {
        const { data: ownerData } = await supabase
          .from('profiles')
          .select('full_name, email')
          .eq('id', existingFile.owner)
          .single()
        
        if (ownerData) {
          ownerName = ownerData.full_name || ownerData.email
        }
      }
      
      return {
        exists: true,
        canOverwrite: false,
        existingFile: {
          name: existingFile.name,
          owner: existingFile.owner || '',
          ownerName,
          createdAt: existingFile.created_at || ''
        },
        message: `文件已存在且由 ${ownerName} 创建，你无法覆盖。\n建议：\n1. 重命名文件\n2. 联系 ${ownerName} 删除旧文件`
      }
    }
  } catch (error) {
    console.error('检查文件冲突异常:', error)
    return {
      exists: false,
      canOverwrite: true,
      message: '检查失败，将尝试上传'
    }
  }
}

/**
 * 生成唯一文件名（添加时间戳和用户名）
 * 
 * @param originalName 原始文件名
 * @param userName 用户名（可选）
 * @returns 格式：filename_20251210_115300_username.ext
 */
export function generateUniqueFileName(
  originalName: string,
  userName?: string
): string {
  const timestamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .split('.')[0]
    .replace('T', '_')
  
  const lastDotIndex = originalName.lastIndexOf('.')
  
  // 处理用户名（移除特殊字符）
  const safeUserName = userName
    ? userName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_')
    : ''
  
  if (lastDotIndex === -1) {
    // 没有扩展名
    return safeUserName
      ? `${originalName}_${timestamp}_${safeUserName}`
      : `${originalName}_${timestamp}`
  }
  
  const name = originalName.substring(0, lastDotIndex)
  const ext = originalName.substring(lastDotIndex)
  
  return safeUserName
    ? `${name}_${timestamp}_${safeUserName}${ext}`
    : `${name}_${timestamp}${ext}`
}

/**
 * 上传文件（带重名检测和权限检查）
 * 
 * @param filePath 文件路径
 * @param file 文件对象
 * @param options 上传选项
 * @returns 上传结果
 */
export async function uploadFileWithCheck(
  filePath: string,
  file: File,
  options?: {
    upsert?: boolean        // 是否覆盖
    autoRename?: boolean    // 自动重命名（如果冲突）
    skipCheck?: boolean     // 跳过检查（强制上传）
  }
): Promise<UploadResult> {
  try {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      return {
        success: false,
        error: '请先登录'
      }
    }
    
    // 获取用户名（用于自动重命名）
    let userName = user.email?.split('@')[0] || 'user'
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .single()
      
      if (profile?.full_name) {
        userName = profile.full_name
      }
    } catch (error) {
      console.warn('获取用户名失败，使用默认值')
    }
    
    let finalPath = filePath
    
    // 检查文件冲突（除非跳过）
    if (!options?.skipCheck) {
      const conflict = await checkFileConflict(filePath)
      
      if (conflict.exists) {
        if (!conflict.canOverwrite) {
          // 无法覆盖
          if (options?.autoRename) {
            // 自动重命名（包含用户名）
            const pathParts = filePath.split('/')
            const originalFileName = pathParts.pop() || ''
            const directory = pathParts.join('/')
            const newFileName = generateUniqueFileName(originalFileName, userName)
            finalPath = directory ? `${directory}/${newFileName}` : newFileName
            
            console.log(`⚠️ 文件重名且无覆盖权限，自动重命名: ${originalFileName} → ${newFileName}`)
          } else {
            // 返回错误
            return {
              success: false,
              error: conflict.message
            }
          }
        } else if (options?.upsert) {
          // 可以覆盖且用户选择覆盖
          console.log('✅ 检测到重名文件，将覆盖:', filePath)
        } else {
          // 可以覆盖但用户未选择覆盖
          return {
            success: false,
            error: '文件已存在，如需覆盖请勾选"覆盖已有文件"选项'
          }
        }
      }
    }
    
    // 上传文件
    console.log('📤 开始上传文件:', finalPath)
    const { data, error } = await supabase.storage
      .from('documents')
      .upload(finalPath, file, {
        cacheControl: '3600',
        upsert: options?.upsert || false
      })
    
    if (error) {
      console.error('❌ 上传失败:', error)
      
      // 特殊错误处理
      if (error.message.includes('already exists')) {
        return {
          success: false,
          error: '文件已存在，如需覆盖请勾选"覆盖已有文件"选项'
        }
      }
      
      if (error.message.includes('permission')) {
        return {
          success: false,
          error: '没有权限覆盖此文件，该文件由其他用户创建'
        }
      }
      
      return {
        success: false,
        error: `上传失败: ${error.message}`
      }
    }
    
    console.log('✅ 上传成功:', finalPath)
    
    // 如果重命名了，给出提示
    const warning = finalPath !== filePath 
      ? `文件已重命名为: ${finalPath.split('/').pop()}`
      : undefined
    
    return {
      success: true,
      path: data.path,
      warning
    }
  } catch (error) {
    console.error('上传异常:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : '上传失败'
    }
  }
}

/**
 * 批量上传文件
 */
export async function uploadMultipleFiles(
  files: Array<{ path: string; file: File }>,
  options?: {
    upsert?: boolean
    autoRename?: boolean
    skipCheck?: boolean
  }
): Promise<{
  success: number
  failed: number
  results: Array<UploadResult>
}> {
  const results: Array<UploadResult> = []
  let success = 0
  let failed = 0
  
  for (const { path, file } of files) {
    const result = await uploadFileWithCheck(path, file, options)
    results.push(result)
    
    if (result.success) {
      success++
    } else {
      failed++
    }
  }
  
  return {
    success,
    failed,
    results
  }
}
