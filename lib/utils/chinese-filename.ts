/**
 * 中文文件名编码/解码工具库
 * 
 * 功能：
 * - 将中文文件名编码为 Base64（URL-safe）以兼容 Supabase Storage
 * - 从存储路径中解码恢复原始中文文件名
 * - 支持目录路径的编码/解码
 * 
 * 编码格式：timestamp_序号_base64编码.扩展名
 * 示例：1765290777123_0_MTcw56a75bav5Lit5b-D6J6A5qGA.png -> 170_拉盘中心螺栓.png
 */

/**
 * 将字符串编码为 URL-safe Base64
 */
export function encodeFileName(str: string): string {
  try {
    const base64 = btoa(unescape(encodeURIComponent(str)))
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
 * 将 URL-safe Base64 解码为原始字符串
 * 来自 filetest 项目 (D:\filetest\components\file-list.tsx)
 */
export function decodeFileName(encoded: string): string {
  try {
    // 将 URL-safe Base64 转回标准 Base64
    const base64 = encoded
      .replace(/-/g, '+')
      .replace(/_/g, '/')
    // 补充填充符
    const padded = base64 + '==='.slice((base64.length + 3) % 4)
    // 解码
    return decodeURIComponent(escape(atob(padded)))
  } catch (e) {
    // 解码失败返回原始值
    return encoded
  }
}

/**
 * 生成带编码的存储文件名
 */
export function generateStorageName(originalName: string, index: number = 0): string {
  const ext = originalName.split('.').pop() || ''
  const nameWithoutExt = originalName.substring(0, originalName.lastIndexOf('.')) || originalName
  const timestamp = Date.now()
  const encodedName = encodeFileName(nameWithoutExt)
  
  return ext ? `${timestamp}_${index}_${encodedName}.${ext}` : `${timestamp}_${index}_${encodedName}`
}

/**
 * 从存储文件名中提取原始文件名
 */
export function extractOriginalName(storageName: string): string {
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
 * 编码目录路径（支持中文目录）
 */
export function encodeDirectoryPath(path: string): string {
  if (!path) return ''
  return path.split('/').map(part => {
    if (!part) return ''
    return encodeFileName(part)
  }).join('/')
}

/**
 * 解码目录路径（支持中文目录）
 */
export function decodeDirectoryPath(path: string): string {
  if (!path || !path.includes('/')) return path
  
  return path.split('/').map(part => {
    if (!part) return ''
    return decodeFileName(part)
  }).join('/')
}

/**
 * 统一路径分隔符为正斜杠
 */
export function normalizePath(path: string): string {
  return path.replace(/\\/g, '/')
}

/**
 * 从完整存储路径中提取信息
 */
export function extractPathInfo(storagePath: string) {
  const parts = storagePath.split('/')
  
  if (parts.length === 1) {
    return {
      fileName: extractOriginalName(storagePath),
      directory: '',
      hasDirectory: false,
      fullPath: extractOriginalName(storagePath)
    }
  }
  
  const fileName = parts.pop() || ''
  const encodedDir = parts.join('/')
  const decodedDir = decodeDirectoryPath(encodedDir)
  
  return {
    fileName: extractOriginalName(fileName),
    directory: decodedDir,
    encodedDirectory: encodedDir,
    hasDirectory: true,
    fullPath: `${decodedDir}/${extractOriginalName(fileName)}`
  }
}

/**
 * 检查文件名是否包含中文字符
 */
export function hasChineseCharacters(str: string): boolean {
  return /[\u4e00-\u9fa5]/.test(str)
}

/**
 * 清理和验证文件名（移除非法字符）
 */
export function sanitizeFileName(fileName: string): string {
  return fileName.replace(/[/\\?*:|"<>]/g, '-').trim()
}

/**
 * 生成带中文支持的完整文件路径
 */
export function generateFullPath(
  directory: string,
  fileName: string,
  index: number = 0
): string {
  const storageName = generateStorageName(fileName, index)
  
  if (!directory || directory.trim() === '') {
    return storageName
  }
  
  const normalizedDir = normalizePath(directory.trim()).replace(/\/+$/g, '')
  const encodedDir = encodeDirectoryPath(normalizedDir)
  
  return `${encodedDir}/${storageName}`
}
