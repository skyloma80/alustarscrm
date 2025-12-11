/**
 * 存储同步工具
 * 
 * 功能：
 * - 从网盘下载所有文件到本地
 * - 从本地上传所有文件到网盘
 * - 双向同步
 */

import { createClient } from '@/lib/supabase/client'
import { listDirectoryRecursive } from './storage-directories'

const STORAGE_BUCKET = 'documents'

/**
 * 解码 Base64 文件名
 */
function decodeFileName(encoded: string): string {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '==='.slice((base64.length + 3) % 4)
    return decodeURIComponent(escape(atob(padded)))
  } catch (e) {
    return encoded
  }
}

/**
 * 从存储文件名中提取原始文件名
 */
function extractOriginalName(storageName: string): string {
  const fileName = storageName.split('/').pop() || storageName
  const parts = fileName.split('_')
  
  if (parts.length >= 3) {
    const ext = fileName.split('.').pop()
    const encodedPart = parts.slice(2).join('_').replace(`.${ext}`, '')
    const decodedName = decodeFileName(encodedPart)
    return ext && ext !== encodedPart ? `${decodedName}.${ext}` : decodedName
  }
  
  return fileName
}

/**
 * 解码目录路径
 */
function decodeDirectoryPath(path: string): string {
  if (!path || !path.includes('/')) return path
  
  return path.split('/').map(part => {
    if (!part) return ''
    return decodeFileName(part)
  }).join('/')
}

/**
 * 将存储路径转换为可读路径
 */
function getReadablePath(storagePath: string): string {
  const parts = storagePath.split('/')
  const decodedParts = parts.map((part, index) => {
    // 最后一部分是文件名，需要特殊处理
    if (index === parts.length - 1) {
      return extractOriginalName(part)
    }
    // 目录名直接解码
    return decodeFileName(part)
  })
  return decodedParts.join('/')
}

/**
 * 从网盘下载单个文件
 */
async function downloadFile(filePath: string, localBasePath: string): Promise<{
  success: boolean
  localPath: string
  error?: any
}> {
  try {
    const supabase = createClient()
    
    // 从 Supabase Storage 下载文件
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(filePath)
    
    if (error) throw error
    
    // 构建本地路径
    const localPath = `${localBasePath}/${filePath}`
    
    // 创建本地目录结构（如果需要）
    const dirPath = localPath.substring(0, localPath.lastIndexOf('/'))
    
    // 注意：在浏览器环境中无法直接写入文件系统
    // 这里返回文件数据，由调用方处理存储
    return {
      success: true,
      localPath,
      error: undefined
    }
  } catch (error) {
    return {
      success: false,
      localPath: '',
      error
    }
  }
}

/**
 * 从网盘下载所有文件到本地（浏览器版本：打包下载）
 */
export async function syncFromCloud(
  remotePath: string = '',
  onProgress?: (current: number, total: number, fileName: string) => void
): Promise<{
  success: boolean
  downloadedCount: number
  error?: any
}> {
  try {
    // 1. 获取所有文件列表
    const { files, error: listError } = await listDirectoryRecursive(remotePath)
    
    if (listError) {
      return { success: false, downloadedCount: 0, error: listError }
    }
    
    if (files.length === 0) {
      console.log('📂 网盘中没有文件')
      return { success: true, downloadedCount: 0 }
    }
    
    console.log(`📥 开始从网盘下载 ${files.length} 个文件...`)
    
    const supabase = createClient()
    let downloadedCount = 0
    
    // 2. 逐个下载文件
    for (const file of files) {
      try {
        onProgress?.(downloadedCount + 1, files.length, file.name)
        
        const { data, error } = await supabase.storage
          .from(STORAGE_BUCKET)
          .download(file.path)
        
        if (error) throw error
        
        // 创建下载链接（浏览器环境）
        const url = URL.createObjectURL(data)
        const a = document.createElement('a')
        a.href = url
        a.download = file.name.split('/').pop() || 'file'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
        
        downloadedCount++
        console.log(`✅ 下载: ${file.name}`)
        
        // 避免浏览器阻止多个下载，添加延迟
        await new Promise(resolve => setTimeout(resolve, 500))
      } catch (error) {
        console.error(`❌ 下载失败: ${file.name}`, error)
      }
    }
    
    console.log(`📥 下载完成: ${downloadedCount}/${files.length}`)
    
    return {
      success: true,
      downloadedCount
    }
  } catch (error) {
    console.error('同步失败:', error)
    return {
      success: false,
      downloadedCount: 0,
      error
    }
  }
}

/**
 * 从网盘批量下载为 ZIP 文件（推荐方式）
 */
export async function downloadAllAsZip(
  remotePath: string = '',
  zipFileName: string = 'documents.zip',
  onProgress?: (current: number, total: number, fileName: string) => void
): Promise<{
  success: boolean
  downloadedCount: number
  error?: any
}> {
  try {
    // 需要引入 JSZip 库
    // npm install jszip
    const JSZip = (await import('jszip')).default
    
    // 1. 获取所有文件列表
    const { files, error: listError } = await listDirectoryRecursive(remotePath)
    
    if (listError) {
      return { success: false, downloadedCount: 0, error: listError }
    }
    
    if (files.length === 0) {
      console.log('📂 网盘中没有文件')
      return { success: true, downloadedCount: 0 }
    }
    
    console.log(`📦 开始打包 ${files.length} 个文件...`)
    
    const zip = new JSZip()
    const supabase = createClient()
    let downloadedCount = 0
    
    // 2. 下载所有文件并添加到 ZIP
    for (const file of files) {
      try {
        onProgress?.(downloadedCount + 1, files.length, file.name)
        
        const { data, error } = await supabase.storage
          .from(STORAGE_BUCKET)
          .download(file.path)
        
        if (error) throw error
        
        // 将编码的存储路径转换为可读的中文路径
        const readablePath = getReadablePath(file.path)
        
        // 如果指定了 remotePath，则只保留相对于该路径的部分
        let zipPath = readablePath
        if (remotePath) {
          const remotePathDecoded = getReadablePath(remotePath)
          if (readablePath.startsWith(remotePathDecoded + '/')) {
            // 只保留相对路径部分
            zipPath = readablePath.substring(remotePathDecoded.length + 1)
          } else if (readablePath === remotePathDecoded) {
            // 如果是单个文件，只保留文件名
            zipPath = readablePath.split('/').pop() || readablePath
          }
        }
        
        // 添加到 ZIP（使用相对路径）
        zip.file(zipPath, data)
        
        downloadedCount++
        console.log(`✅ 已添加: ${zipPath}`)
      } catch (error) {
        console.error(`❌ 添加失败: ${file.name}`, error)
      }
    }
    
    // 3. 生成并下载 ZIP 文件
    console.log('🔄 正在生成 ZIP 文件...')
    const zipBlob = await zip.generateAsync({ type: 'blob' })
    
    const url = URL.createObjectURL(zipBlob)
    const a = document.createElement('a')
    a.href = url
    a.download = zipFileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    console.log(`📦 打包完成: ${downloadedCount}/${files.length}`)
    
    return {
      success: true,
      downloadedCount
    }
  } catch (error) {
    console.error('打包下载失败:', error)
    return {
      success: false,
      downloadedCount: 0,
      error
    }
  }
}

/**
 * 按客户分别打包下载（避免单个 ZIP 过大）
 * 根目录的每个子目录（客户目录）单独打包为一个 ZIP
 */
export async function downloadByCustomer(
  onProgress?: (current: number, total: number, customerName: string) => void
): Promise<{
  success: boolean
  downloadedCount: number
  customerCount: number
  error?: any
}> {
  try {
    const JSZip = (await import('jszip')).default
    const supabase = createClient()
    
    // 1. 获取根目录下的所有文件夹（客户目录）
    const { data, error: listError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .list('', {
        limit: 1000,
        sortBy: { column: 'name', order: 'asc' }
      })
    
    if (listError) {
      return { success: false, downloadedCount: 0, customerCount: 0, error: listError }
    }
    
    // 过滤出文件夹（id 为 null）
    const customerFolders = (data || []).filter(item => item.id === null)
    
    if (customerFolders.length === 0) {
      console.log('📂 根目录下没有客户文件夹')
      return { success: true, downloadedCount: 0, customerCount: 0 }
    }
    
    console.log(`📦 发现 ${customerFolders.length} 个客户目录，开始分别打包...`)
    
    let totalDownloadedCount = 0
    let customerCount = 0
    
    // 2. 遍历每个客户文件夹
    for (let i = 0; i < customerFolders.length; i++) {
      const customerFolder = customerFolders[i]
      const customerName = customerFolder.name
      
      try {
        // 解码客户名（用于显示和文件名）
        const decodedCustomerName = decodeFileName(customerName)
        onProgress?.(i + 1, customerFolders.length, decodedCustomerName)
        
        // 获取该客户目录下的所有文件
        const { files, error } = await listDirectoryRecursive(customerName)
        
        if (error || !files || files.length === 0) {
          console.log(`⚠️ 跳过空目录: ${decodedCustomerName}`)
          continue
        }
        
        console.log(`📦 正在打包: ${decodedCustomerName} (${files.length} 个文件)`)
        
        // 创建 ZIP
        const zip = new JSZip()
        
        // 添加所有文件到 ZIP
        for (const file of files) {
          try {
            const { data: fileData, error: downloadError } = await supabase.storage
              .from(STORAGE_BUCKET)
              .download(file.path)
            
            if (downloadError) {
              console.error(`❌ 下载失败: ${file.path}`, downloadError)
              continue
            }
            
            // 将编码的存储路径转换为可读的中文路径
            const readablePath = getReadablePath(file.path)
            // 去掉客户名前缀（使用外层已解码的客户名）
            const relativePath = readablePath.replace(`${decodedCustomerName}/`, '')
            
            zip.file(relativePath, fileData)
            totalDownloadedCount++
          } catch (error) {
            console.error(`❌ 添加失败: ${file.name}`, error)
          }
        }
        
        // 生成并下载 ZIP 文件
        const zipBlob = await zip.generateAsync({ 
          type: 'blob',
          compression: 'DEFLATE',
          compressionOptions: { level: 6 }
        })
        
        const url = URL.createObjectURL(zipBlob)
        const a = document.createElement('a')
        a.href = url
        // 使用解码后的客户名作为ZIP文件名
        a.download = `${decodedCustomerName}-${new Date().toISOString().split('T')[0]}.zip`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
        
        customerCount++
        console.log(`✅ 完成打包: ${decodedCustomerName}`)
        
        // 避免浏览器阻止多个下载，添加延迟
        if (i < customerFolders.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000))
        }
      } catch (error) {
        console.error(`❌ 打包失败: ${customerName}`, error)
      }
    }
    
    console.log(`📦 全部完成: ${customerCount} 个客户，${totalDownloadedCount} 个文件`)
    
    return {
      success: true,
      downloadedCount: totalDownloadedCount,
      customerCount
    }
  } catch (error) {
    console.error('批量打包下载失败:', error)
    return {
      success: false,
      downloadedCount: 0,
      customerCount: 0,
      error
    }
  }
}

/**
 * 编码文件名（支持中文）
 */
function encodeFileName(name: string): string {
  try {
    const base64 = btoa(unescape(encodeURIComponent(name)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '')
    return base64
  } catch (e) {
    console.error('编码文件名失败:', e)
    return 'file'
  }
}

/**
 * 编码目录路径（每个部分单独编码）
 */
function encodeDirectoryPath(path: string): string {
  if (!path) return ''
  return path.split('/').map(part => {
    if (!part) return ''
    return encodeFileName(part)
  }).join('/')
}

/**
 * 生成安全的存储文件名
 */
function generateSafeFileName(originalName: string, timestamp: number): string {
  const ext = originalName.split('.').pop() || ''
  const nameWithoutExt = originalName.substring(0, originalName.lastIndexOf('.')) || originalName
  const encodedName = encodeFileName(nameWithoutExt)
  return ext ? `${timestamp}_${encodedName}.${ext}` : `${timestamp}_${encodedName}`
}

/**
 * 从本地上传文件到网盘
 */
export async function syncToCloud(
  files: FileList | File[],
  remotePath: string = '',
  onProgress?: (current: number, total: number, fileName: string) => void
): Promise<{
  success: boolean
  uploadedCount: number
  error?: any
}> {
  try {
    const fileArray = Array.from(files)
    
    if (fileArray.length === 0) {
      console.log('📂 没有选择文件')
      return { success: true, uploadedCount: 0 }
    }
    
    console.log(`📤 开始上传 ${fileArray.length} 个文件到网盘...`)
    
    const supabase = createClient()
    let uploadedCount = 0
    const timestamp = Date.now()
    
    for (let i = 0; i < fileArray.length; i++) {
      const file = fileArray[i]
      try {
        onProgress?.(uploadedCount + 1, fileArray.length, file.name)
        
        // 获取文件的相对路径（如果支持）
        const relativePath = (file as any).webkitRelativePath || file.name
        const safeFileName = generateSafeFileName(file.name, timestamp + i)
        
        // 编码路径
        let encodedPath = ''
        if (relativePath.includes('/')) {
          // 文件夹上传：保留目录结构
          const parts = relativePath.split('/')
          const dirPath = parts.slice(0, -1).join('/')
          const encodedDirPath = encodeDirectoryPath(dirPath)
          encodedPath = encodedDirPath ? `${encodedDirPath}/${safeFileName}` : safeFileName
        } else {
          // 单文件上传
          encodedPath = safeFileName
        }
        
        // 如果指定了远程路径，添加前缀
        const finalPath = remotePath 
          ? `${encodeDirectoryPath(remotePath)}/${encodedPath}`
          : encodedPath
        
        // 上传文件
        const { error } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(finalPath, file, {
            upsert: true,
            contentType: file.type
          })
        
        if (error) throw error
        
        uploadedCount++
        console.log(`✅ 上传: ${file.name} → ${finalPath}`)
      } catch (error) {
        console.error(`❌ 上传失败: ${file.name}`, error)
        // 继续上传其他文件
      }
    }
    
    console.log(`📤 上传完成: ${uploadedCount}/${fileArray.length}`)
    
    return {
      success: true,
      uploadedCount
    }
  } catch (error) {
    console.error('上传失败:', error)
    return {
      success: false,
      uploadedCount: 0,
      error
    }
  }
}

/**
 * 双向同步：对比本地和网盘文件
 * 注意：浏览器环境受限，此功能主要用于服务端
 */
export async function bidirectionalSync(
  localFiles: File[],
  remotePath: string = ''
): Promise<{
  toUpload: string[]
  toDownload: string[]
  conflicts: string[]
}> {
  try {
    // 获取网盘文件列表
    const { files: remoteFiles } = await listDirectoryRecursive(remotePath)
    
    const localFileMap = new Map(localFiles.map(f => [f.name, f]))
    const remoteFileMap = new Map(remoteFiles.map(f => [f.name, f]))
    
    const toUpload: string[] = []
    const toDownload: string[] = []
    const conflicts: string[] = []
    
    // 检查需要上传的文件（本地有，网盘没有）
    localFiles.forEach(file => {
      if (!remoteFileMap.has(file.name)) {
        toUpload.push(file.name)
      } else {
        // 如果两边都有，标记为冲突
        conflicts.push(file.name)
      }
    })
    
    // 检查需要下载的文件（网盘有，本地没有）
    remoteFiles.forEach(file => {
      if (!localFileMap.has(file.name)) {
        toDownload.push(file.name)
      }
    })
    
    return {
      toUpload,
      toDownload,
      conflicts
    }
  } catch (error) {
    console.error('同步分析失败:', error)
    return {
      toUpload: [],
      toDownload: [],
      conflicts: []
    }
  }
}
