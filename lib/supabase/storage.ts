import { createClient } from "@/lib/supabase/client"
import { generateFilePathFromDB, type FileScope, type DocumentCategory } from "@/lib/utils/file-paths"

/**
 * 清理文件名，确保只包含 URL 安全字符
 * - 移除或替换特殊字符、中文字符
 * - 保留文件扩展名
 * @param fileName 原始文件名
 * @returns 清理后的文件名
 */
export function sanitizeFileName(fileName: string): string {
  // 分离文件名和扩展名
  const lastDotIndex = fileName.lastIndexOf('.')
  const name = lastDotIndex !== -1 ? fileName.substring(0, lastDotIndex) : fileName
  const ext = lastDotIndex !== -1 ? fileName.substring(lastDotIndex) : ''
  
  // 清理文件名：
  // 1. 移除或替换非 ASCII 字符（包括中文）
  // 2. 只保留字母、数字、下划线、连字符
  // 3. 将空格替换为下划线
  const sanitized = name
    .normalize('NFD') // 分解组合字符
    .replace(/[\u0300-\u036f]/g, '') // 移除音调符号
    .replace(/[^a-zA-Z0-9_-]/g, '_') // 替换非法字符为下划线
    .replace(/_+/g, '_') // 合并多个下划线
    .replace(/^_+|_+$/g, '') // 移除首尾下划线
  
  // 如果清理后为空，使用时间戳
  const finalName = sanitized || `file_${Date.now()}`
  
  return finalName + ext
}

/**
 * 上传文件到 Supabase Storage
 * @param bucket 存储桶名称
 * @param path 文件路径（包含文件名）
 * @param file 文件对象
 * @returns 文件的公共 URL
 */
export async function uploadFile(
  bucket: string,
  path: string,
  file: File
): Promise<{ url: string | null; error: Error | null }> {
  const supabase = createClient()

  try {
    const { data, error } = await supabase.storage.from(bucket).upload(path, file, {
      cacheControl: "3600",
      upsert: false,
    })

    if (error) {
      return { url: null, error: error as Error }
    }

    // 获取公共 URL
    const {
      data: { publicUrl },
    } = supabase.storage.from(bucket).getPublicUrl(path)

    return { url: publicUrl, error: null }
  } catch (error) {
    return { url: null, error: error as Error }
  }
}

/**
 * 删除 Supabase Storage 中的文件
 * @param bucket 存储桶名称
 * @param paths 要删除的文件路径数组
 */
export async function deleteFiles(
  bucket: string,
  paths: string[]
): Promise<{ error: Error | null }> {
  const supabase = createClient()

  try {
    const { error } = await supabase.storage.from(bucket).remove(paths)

    if (error) {
      return { error: error as Error }
    }

    return { error: null }
  } catch (error) {
    return { error: error as Error }
  }
}

/**
 * 获取文件的公共 URL
 * @param bucket 存储桶名称
 * @param path 文件路径
 * @returns 文件的公共 URL
 */
export function getPublicUrl(bucket: string, path: string): string {
  const supabase = createClient()
  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(path)

  return publicUrl
}

/**
 * 上传用户头像
 * @param userId 用户 ID
 * @param file 头像文件
 * @returns 头像的公共 URL
 */
export async function uploadAvatar(
  userId: string,
  file: File
): Promise<{ url: string | null; error: Error | null }> {
  const sanitizedName = sanitizeFileName(file.name)
  const fileExt = sanitizedName.split(".").pop()
  const fileName = `${userId}-${Date.now()}.${fileExt}`
  const filePath = `avatars/${fileName}`

  return await uploadFile("avatars", filePath, file)
}

/**
 * 上传文档
 * @param clientId 客户 ID（可选，用于组织文档）
 * @param file 文档文件
 * @returns 文档的公共 URL
 */
export async function uploadDocument(
  clientId: string | null,
  file: File
): Promise<{ url: string | null; error: Error | null }> {
  const sanitizedName = sanitizeFileName(file.name)
  const fileName = `${Date.now()}-${sanitizedName}`
  const filePath = clientId ? `documents/${clientId}/${fileName}` : `documents/${fileName}`

  return await uploadFile("documents", filePath, file)
}

/**
 * 上传产品图片
 * @deprecated 请使用 uploadFileWithHierarchy() 函数，它会生成正确的层次路径
 * @param productId 产品 ID
 * @param file 图片文件
 * @returns 图片的公共 URL 和文件路径
 */
export async function uploadProductImage(
  productId: string,
  file: File
): Promise<{ url: string | null; path: string | null; error: Error | null }> {
  const supabase = createClient()
  const sanitizedName = sanitizeFileName(file.name)
  const fileExt = sanitizedName.split(".").pop()
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
  const filePath = `products/${productId}/${fileName}`

  try {
    const { data, error } = await supabase.storage.from("documents").upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    })

    if (error) {
      return { url: null, path: null, error: error as Error }
    }

    // 获取公共 URL
    const {
      data: { publicUrl },
    } = supabase.storage.from("documents").getPublicUrl(filePath)

    return { url: publicUrl, path: filePath, error: null }
  } catch (error) {
    return { url: null, path: null, error: error as Error }
  }
}

/**
 * 上传产品附件
 * @deprecated 请使用 uploadFileWithHierarchy() 函数，它会生成正确的层次路径
 * @param productId 产品 ID
 * @param file 附件文件
 * @returns 附件的公共 URL 和文件路径
 */
export async function uploadProductAttachment(
  productId: string,
  file: File
): Promise<{ url: string | null; path: string | null; error: Error | null }> {
  const supabase = createClient()
  const sanitizedName = sanitizeFileName(file.name)
  const fileName = `${Date.now()}-${sanitizedName}`
  const filePath = `products/${productId}/attachments/${fileName}`

  try {
    const { data, error } = await supabase.storage.from("documents").upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    })

    if (error) {
      return { url: null, path: null, error: error as Error }
    }

    // 获取公共 URL
    const {
      data: { publicUrl },
    } = supabase.storage.from("documents").getPublicUrl(filePath)

    return { url: publicUrl, path: filePath, error: null }
  } catch (error) {
    return { url: null, path: null, error: error as Error }
  }
}

/**
 * 从文件路径删除产品文件
 * @param filePath 文件路径（可以是完整 URL 或相对路径）
 * @returns 删除结果
 */
export async function deleteProductFile(
  filePath: string
): Promise<{ error: Error | null }> {
  const supabase = createClient()

  try {
    let path: string

    // 如果是完整 URL，提取路径
    // 例如: https://xxx.supabase.co/storage/v1/object/public/documents/products/xxx/image.jpg
    if (filePath.startsWith("http")) {
      try {
        // 从 URL 中提取路径部分
        const url = new URL(filePath)
        // URL 路径格式: /storage/v1/object/public/documents/products/xxx/image.jpg
        const pathParts = url.pathname.split("/").filter((p) => p)
        // 找到 'products' 路径后的内容
        const productsIndex = pathParts.indexOf("products")
        if (productsIndex !== -1) {
          // 提取 products/xxx/image.jpg（包含 products）
          path = pathParts.slice(productsIndex).join("/")
        } else {
          // 尝试直接从路径中提取（可能在 public 之后）
          const publicIndex = pathParts.indexOf("public")
          if (publicIndex !== -1 && publicIndex < pathParts.length - 1) {
            path = pathParts.slice(publicIndex + 1).join("/")
          } else {
            return { error: new Error("Invalid file path: cannot extract path from URL") }
          }
        }
      } catch (urlError) {
        // 如果 URL 解析失败，尝试使用正则表达式提取
        const match = filePath.match(/\/products\/(.+)$/)
        if (match) {
          path = `products/${match[1]}`
        } else {
          return { error: new Error("Invalid file path: cannot parse URL") }
        }
      }
    } else {
      // 如果已经是相对路径，直接使用
      path = filePath.startsWith("products/") ? filePath : `products/${filePath}`
    }

    const { error } = await supabase.storage.from("documents").remove([path])
    if (error) {
      return { error: error as Error }
    }

    return { error: null }
  } catch (error) {
    return { error: error as Error }
  }
}

/**
 * 使用层次化路径上传文件
 * 路径格式：{客户名}/{项目名}/{scope}/{ref_name}/文件名
 * 
 * @param file 文件对象
 * @param scope 文件范围（product, rfq, order, quotation 等）
 * @param refId 关联对象的 ID
 * @param category 文档类别（specification, pi, po 等）
 * @param bucket 存储桶名称，默认 'documents'
 * @returns 文件记录信息，包含 URL 和路径
 */
export async function uploadFileWithHierarchy({
  file,
  scope,
  refId,
  category,
  bucket = 'documents'
}: {
  file: File
  scope: FileScope
  refId: string
  category?: DocumentCategory
  bucket?: string
}): Promise<{
  data: {
    id: string
    name: string
    path: string
    size: number
    type: string
    url: string
  } | null
  error: Error | null
}> {
  const supabase = createClient()
  
  try {
    // 先清理文件名
    const sanitizedFileName = sanitizeFileName(file.name)
    
    // 生成符合规范的层次化路径
    const { path, error: pathError } = await generateFilePathFromDB({
      scope,
      refId,
      category,
      fileName: sanitizedFileName
    })
    
    if (pathError) {
      console.error('Failed to generate file path:', pathError)
      return { data: null, error: pathError }
    }
    
    console.log(`📁 Generated hierarchical path: ${path}`)
    
    // 尝试上传文件到 Supabase Storage
    let finalPath = path
    let uploadData = null
    let uploadError = null
    
    // 首次尝试上传
    const firstAttempt = await supabase.storage
      .from(bucket)
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false
      })
    
    uploadData = firstAttempt.data
    uploadError = firstAttempt.error
    
    // 如果文件已存在，添加时间戳重试
    if (uploadError && uploadError.message?.includes('already exists')) {
      console.log('⚠️ 文件已存在，添加时间戳重试...')
      
      // 分离文件名和扩展名
      const lastSlashIndex = path.lastIndexOf('/')
      const dirPath = path.substring(0, lastSlashIndex)
      const fileName = path.substring(lastSlashIndex + 1)
      const lastDotIndex = fileName.lastIndexOf('.')
      
      let baseName = fileName
      let extension = ''
      
      if (lastDotIndex > 0) {
        baseName = fileName.substring(0, lastDotIndex)
        extension = fileName.substring(lastDotIndex)
      }
      
      // 添加时间戳
      const timestamp = Date.now()
      const newFileName = `${baseName}-${timestamp}${extension}`
      finalPath = `${dirPath}/${newFileName}`
      
      console.log(`📁 新路径: ${finalPath}`)
      
      // 重试上传
      const retryAttempt = await supabase.storage
        .from(bucket)
        .upload(finalPath, file, {
          cacheControl: '3600',
          upsert: false
        })
      
      uploadData = retryAttempt.data
      uploadError = retryAttempt.error
    }
    
    if (uploadError) {
      console.error('Failed to upload file:', uploadError)
      return { data: null, error: uploadError as Error }
    }
    
    // 获取公共 URL（使用最终路径）
    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(finalPath)
    
    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser()
    
    if (!user) {
      // 如果无法获取用户，清理已上传的文件
      await supabase.storage.from(bucket).remove([finalPath])
      return { 
        data: null, 
        error: new Error('User not authenticated') 
      }
    }
    
    // 提取最终文件名（用于显示）
    // 优先使用原始清理后的文件名，而不是从路径提取（避免显示UUID）
    const finalFileName = sanitizedFileName
    
    // 保存文件记录到 files 表
    const { data: fileRecord, error: dbError } = await supabase
      .from('files')
      .insert({
        name: finalFileName,  // ✅ 保留原始文件名
        path: finalPath,
        size: file.size,
        type: file.type,
        scope: scope,
        ref_id: refId,
        document_type: category || 'general',
        uploaded_by: user.id
      })
      .select()
      .single()
    
    if (dbError) {
      console.error('Failed to save file record:', dbError)
      // 清理已上传的文件
      await supabase.storage.from(bucket).remove([finalPath])
      return { data: null, error: dbError as Error }
    }
    
    console.log(`✅ File uploaded successfully: ${finalPath}`)
    
    return {
      data: {
        id: fileRecord.id,
        name: fileRecord.name,
        path: fileRecord.path,
        size: fileRecord.size,
        type: fileRecord.type,
        url: publicUrl
      },
      error: null
    }
  } catch (error) {
    console.error('Unexpected error during file upload:', error)
    return { 
      data: null, 
      error: error as Error 
    }
  }
}

/**
 * 删除层次化存储的文件
 * 同时删除 Storage 中的文件和 files 表中的记录
 * 
 * @param fileId files 表中的文件 ID
 * @param bucket 存储桶名称，默认 'documents'
 */
export async function deleteFileWithHierarchy(
  fileId: string,
  bucket = 'documents'
): Promise<{ error: Error | null }> {
  const supabase = createClient()
  
  try {
    // 获取文件记录
    const { data: fileRecord, error: fetchError } = await supabase
      .from('files')
      .select('path')
      .eq('id', fileId)
      .single()
    
    if (fetchError || !fileRecord) {
      return { error: fetchError as Error || new Error('File record not found') }
    }
    
    // 从 Storage 删除文件
    const { error: storageError } = await supabase.storage
      .from(bucket)
      .remove([fileRecord.path])
    
    if (storageError) {
      console.error('Failed to delete file from storage:', storageError)
      // 继续删除数据库记录，即使 Storage 删除失败
    }
    
    // 从 files 表删除记录
    const { error: dbError } = await supabase
      .from('files')
      .delete()
      .eq('id', fileId)
    
    if (dbError) {
      return { error: dbError as Error }
    }
    
    console.log(`✅ File deleted successfully: ${fileRecord.path}`)
    return { error: null }
  } catch (error) {
    console.error('Unexpected error during file deletion:', error)
    return { error: error as Error }
  }
}

/**
 * 获取指定路径前缀下的所有文件
 * 
 * @param pathPrefix 路径前缀，如 "客户A/项目X/products/"
 * @param bucket 存储桶名称，默认 'documents'
 */
export async function listFilesByPathPrefix(
  pathPrefix: string,
  bucket = 'documents'
): Promise<{
  data: Array<{
    id: string
    name: string
    path: string
    size: number
    type: string
    created_at: string
    url: string
  }> | null
  error: Error | null
}> {
  const supabase = createClient()
  
  try {
    // 从 files 表查询匹配的文件
    const { data: files, error } = await supabase
      .from('files')
      .select('*')
      .like('path', `${pathPrefix}%`)
      .order('created_at', { ascending: false })
    
    if (error) {
      return { data: null, error: error as Error }
    }
    
    // 为每个文件生成公共 URL
    const filesWithUrls = files.map(file => ({
      ...file,
      url: supabase.storage.from(bucket).getPublicUrl(file.path).data.publicUrl
    }))
    
    return { data: filesWithUrls, error: null }
  } catch (error) {
    return { data: null, error: error as Error }
  }
}
