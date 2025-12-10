# 文件名编解码系统

## 📋 概述

所有文件和文件夹名称都使用 **Base64 编码**存储在 Supabase Storage 中，以支持中文和特殊字符。

## 🔐 编码规则

### 文件名格式
```
存储格式: timestamp_index_base64编码.扩展名
示例: 1733818000000_0_5Lit5paH.txt

原始文件名: 中文.txt
编码后: 1733818000000_0_5Lit5paH.txt
```

### 目录路径格式
```
存储格式: base64编码1/base64编码2/文件名
示例: 5paH5qGjL+aKpeWRiw==/5a6a5oi3L===/1733818000000_0_5Lit5paH.txt

原始路径: 文档/报告/中文.txt
编码后: 5paH5qGjL+aKpeWRiw==/5a6a5oi3L===/1733818000000_0_5Lit5paH.txt
```

## 💻 编码函数

### Base64 编码（URL-safe）
```typescript
function encodeFileName(name: string): string {
  try {
    const base64 = btoa(unescape(encodeURIComponent(name)))
      .replace(/\+/g, '-')  // + → -
      .replace(/\//g, '_')  // / → _
      .replace(/=/g, '')    // 移除填充符
    return base64
  } catch (e) {
    console.error('编码文件名失败:', e)
    return 'file'
  }
}
```

### Base64 解码
```typescript
function decodeFileName(encoded: string): string {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '==='.slice((base64.length + 3) % 4)
    return decodeURIComponent(escape(atob(padded)))
  } catch (e) {
    return encoded  // 解码失败返回原值
  }
}
```

### 目录路径编码
```typescript
function encodeDirectoryPath(path: string): string {
  if (!path) return ''
  return path.split('/').map(part => {
    if (!part) return ''
    return encodeFileName(part)
  }).join('/')
}
```

### 目录路径解码
```typescript
function decodeDirectoryPath(path: string): string {
  if (!path || !path.includes('/')) return path
  return path.split('/').map(part => {
    if (!part) return ''
    return decodeFileName(part)
  }).join('/')
}
```

## 📤 上传流程

### 1. 单文件上传 (file-upload.tsx)
```typescript
// 原始文件名: Excel工具使用指南.md
const timestamp = Date.now()
const ext = 'md'
const nameWithoutExt = 'Excel工具使用指南'
const encodedName = encodeFileName(nameWithoutExt)
const storageName = `${timestamp}_0_${encodedName}.${ext}`

// 结果: 1733818000000_0_RXhjZWzlt6Xlhbfkvb_nlKjmjIfljZc=.md
```

### 2. 文件夹上传 (file-upload.tsx)
```typescript
// 原始路径: wd_pi/Excel工具使用指南.md
const dirPath = 'wd_pi'
const encodedDirPath = encodeDirectoryPath(dirPath)
const filePath = `${encodedDirPath}/${storageName}`

// 结果: d2RfcGk=/1733818000000_0_RXhjZWzlt6Xlhbfkvb_nlKjmjIfljZc=.md
```

### 3. 批量上传 (storage-sync.ts)
```typescript
export async function syncToCloud(files: FileList | File[], ...) {
  for (let i = 0; i < fileArray.length; i++) {
    const file = fileArray[i]
    const safeFileName = generateSafeFileName(file.name, timestamp + i)
    
    // 编码路径
    const encodedPath = relativePath.includes('/')
      ? `${encodeDirectoryPath(dirPath)}/${safeFileName}`
      : safeFileName
    
    // 上传
    await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(encodedPath, file, ...)
  }
}
```

## 📥 下载流程

### 1. 单文件下载 (file-list.tsx)
```typescript
const downloadFile = async (fileName: string) => {
  // fileName: 存储的编码名称
  const { data: fileData } = await supabase.storage
    .from(STORAGE_BUCKET)
    .download(fileName)
  
  // 解码文件名用于下载
  const pathInfo = extractPathInfo(fileName)
  const originalName = pathInfo.fileName  // 已解码
  
  const a = document.createElement('a')
  a.download = originalName  // 使用解码后的名称
  a.click()
}
```

### 2. 批量下载为 ZIP (storage-sync.ts)
```typescript
export async function downloadAllAsZip(...) {
  for (const file of files) {
    const { data } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(file.path)  // 编码的路径
    
    // 解码为可读路径
    const readablePath = getReadablePath(file.path)
    
    // 添加到 ZIP（使用解码后的路径）
    zip.file(readablePath, data)
  }
}
```

## 🎨 显示流程

### 1. 文件列表显示 (file-list.tsx)
```typescript
files.forEach(file => {
  const pathInfo = extractPathInfo(file.name)
  
  // pathInfo.fileName: 解码后的文件名
  // pathInfo.directory: 解码后的目录路径
  // pathInfo.fullPath: 完整的可读路径
})
```

### 2. 面包屑导航 (file-list.tsx)
```typescript
const pathParts = currentPath.split('/').filter(Boolean)

pathParts.map((part, index) => (
  <button onClick={() => navigateToPath(index)}>
    {decodeFileName(part)}  {/* 解码显示 */}
  </button>
))
```

### 3. 文件夹显示 (file-list.tsx)
```typescript
folders.forEach(encodedFolderName => {
  const decodedName = decodeFileName(encodedFolderName)
  items.unshift({ 
    name: decodedName,  // 显示解码后的名称
    type: 'folder',
    encodedName: encodedFolderName  // 保存编码名称用于导航
  })
})
```

## 📁 文件位置

### 编码函数
- `components/disk/file-upload.tsx` - 上传时编码
- `lib/supabase/storage-sync.ts` - 批量上传时编码

### 解码函数
- `components/disk/file-list.tsx` - 显示和下载时解码
- `lib/supabase/storage-sync.ts` - 批量下载时解码

## ✅ 完整流程示例

### 上传中文文件夹
```
原始结构:
  文档/
    报告/
      2024年度总结.docx

编码后存储:
  d2bciZo=/
    54Gu5ZGa=/
      1733818000000_0_MjAyNOW5tOW6puaAu+e7kw==.docx

下载后恢复:
  文档/
    报告/
      2024年度总结.docx
```

## 🔍 调试技巧

### 查看编码后的文件名
```typescript
console.log('编码前:', '中文.txt')
console.log('编码后:', encodeFileName('中文'))
// 输出: 5Lit5paH
```

### 查看解码后的文件名
```typescript
console.log('编码:', '5Lit5paH')
console.log('解码:', decodeFileName('5Lit5paH'))
// 输出: 中文
```

### 在 Supabase Storage 中查看
- 实际存储的文件名是编码后的
- 文件路径也是编码的
- 只有在前端显示时才会解码

## ⚠️ 注意事项

1. **一致性**：所有上传和下载都必须使用相同的编解码函数
2. **URL-safe**：使用 URL-safe 的 Base64（替换 +、/、=）
3. **错误处理**：编解码失败时返回原值，不抛出异常
4. **扩展名**：扩展名不编码，保持可读性
5. **时间戳**：文件名包含时间戳，避免重复

## 🎯 优势

- ✅ **支持中文**：完美支持中文和特殊字符
- ✅ **无歧义**：不会因为特殊字符导致路径错误
- ✅ **URL 兼容**：符合 URL 规范
- ✅ **可追溯**：保留时间戳和原始信息
- ✅ **用户友好**：前端显示解码后的名称

## 🔗 相关文件

- `components/disk/file-list.tsx` - 主要显示和下载逻辑
- `components/disk/file-upload.tsx` - 上传逻辑
- `lib/supabase/storage-sync.ts` - 批量同步逻辑
- `lib/supabase/storage-directories.ts` - 目录操作
