/**
 * filetest 项目的文件名解码函数
 * 来源: D:\filetest\components\file-list.tsx
 */

// 解码 Base64 文件名
export const decodeFileName = (encoded: string): string => {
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
    console.warn('解码文件名失败:', e)
    return encoded  // 解码失败返回原始值
  }
}

// 从存储文件名中提取原始文件名
export const extractOriginalName = (storageName: string): string => {
  // 格式: timestamp_序号_base64编码.扩展名
  // 或者: 目录/timestamp_序号_base64编码.扩展名
  const fileName = storageName.split('/').pop() || storageName
  const parts = fileName.split('_')
  
  if (parts.length >= 3) {
    // 有编码的文件名
    const ext = fileName.split('.').pop()
    const encodedPart = parts.slice(2).join('_').replace(`.${ext}`, '')
    const decodedName = decodeFileName(encodedPart)
    return ext && ext !== encodedPart ? `${decodedName}.${ext}` : decodedName
  }
  
  // 如果格式不匹配，返回原始文件名
  return fileName
}

// 解码目录路径（支持中文目录）
export const decodeDirectoryPath = (path: string): string => {
  if (!path || !path.includes('/')) return path
  
  // 对路径的每个部分进行解码
  return path.split('/').map(part => {
    if (!part) return ''
    // 尝试解码，如果失败则返回原值
    return decodeFileName(part)
  }).join('/')
}

// 从完整存储路径中提取信息
export const extractPathInfo = (storagePath: string) => {
  const parts = storagePath.split('/')
  
  if (parts.length === 1) {
    // 根目录文件
    return {
      fileName: extractOriginalName(storagePath),
      directory: '',
      hasDirectory: false,
      fullPath: extractOriginalName(storagePath)
    }
  }
  
  // 有目录的文件
  const fileName = parts.pop() || ''
  const encodedDir = parts.join('/')
  const decodedDir = decodeDirectoryPath(encodedDir)
  
  return {
    fileName: extractOriginalName(fileName),
    directory: decodedDir,
    hasDirectory: true,
    fullPath: `${decodedDir}/${extractOriginalName(fileName)}`
  }
}
