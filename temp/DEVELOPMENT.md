# 🛠️ 开发过程文档

本文档记录了项目开发过程中遇到的所有问题和解决方案，帮助理解系统的技术决策。

## 📋 目录

1. [中文文件名问题](#1-中文文件名问题)
2. [文件夹上传与目录结构](#2-文件夹上传与目录结构)
3. [拖拽功能实现](#3-拖拽功能实现)
4. [文件列表展示](#4-文件列表展示)
5. [文件图标系统](#5-文件图标系统)
6. [文件预览功能](#6-文件预览功能)

---

## 1. 中文文件名问题

### ❌ 问题描述

**现象**：
- 上传中文文件名（如 `测试文档.pdf`）后，下载时文件名变成乱码
- Supabase Storage 不支持直接使用中文作为文件路径

**影响范围**：
- 文件上传
- 文件下载
- 文件显示

### 🔍 根本原因

1. **Supabase Storage 限制**：
   - Storage 路径只支持 ASCII 字符
   - 中文字符会被 URL 编码，导致混乱

2. **浏览器下载机制**：
   - `Blob` 下载时需要指定正确的文件名
   - 如果文件名编码错误，浏览器会显示乱码

### ✅ 解决方案

#### 方案 1：Base64 编码（最终采用）

**优点**：
- 完全避免中文字符问题
- 可以存储任意 Unicode 字符
- 不依赖 metadata（更可靠）

**实现**：

```typescript
// 1. 上传时编码
const encodeFileName = (name: string): string => {
  try {
    // 转换为 Base64，并使用 URL-safe 格式
    const base64 = btoa(unescape(encodeURIComponent(name)))
      .replace(/\+/g, '-')    // + → -
      .replace(/\//g, '_')    // / → _
      .replace(/=/g, '')      // 移除填充符
    return base64
  } catch (e) {
    console.error('编码失败:', e)
    return 'file'
  }
}

// 2. 存储格式：timestamp_index_base64.ext
const generateStorageName = (originalName: string, index: number) => {
  const ext = originalName.split('.').pop() || ''
  const nameWithoutExt = originalName.substring(0, originalName.lastIndexOf('.'))
  const timestamp = Date.now()
  const encodedName = encodeFileName(nameWithoutExt)
  
  return ext ? `${timestamp}_${index}_${encodedName}.${ext}` : `${timestamp}_${index}_${encodedName}`
}

// 3. 下载时解码
const decodeFileName = (encoded: string): string => {
  try {
    const base64 = encoded
      .replace(/-/g, '+')
      .replace(/_/g, '/')
    // 补充填充符
    const padded = base64 + '==='.slice((base64.length + 3) % 4)
    return decodeURIComponent(escape(atob(padded)))
  } catch (e) {
    console.warn('解码失败:', e)
    return encoded
  }
}

// 4. 提取原始文件名
const extractOriginalName = (storageName: string): string => {
  const fileName = storageName.split('/').pop() || storageName
  const parts = fileName.split('_')
  
  if (parts.length >= 3) {
    const ext = fileName.split('.').pop()
    const encodedPart = parts.slice(2).join('_').replace(`.${ext}`, '')
    const decodedName = decodeFileName(encodedPart)
    return ext && ext !== encodedPart ? `${decodedName}.${ext}` : decodedName
  }
  
  return storageName
}
```

#### 方案 2：Metadata 存储（备选方案）

**优点**：
- 文件名保持简单
- metadata 可以存储更多信息

**缺点**：
- 需要额外的 API 调用
- 可能存在同步问题

**实现**：
```typescript
// 上传时保存 metadata
await supabase.storage
  .from(STORAGE_BUCKET)
  .upload(filePath, file, {
    upsert: allowOverwrite,
    contentType: file.type,
    cacheControl: '3600',
    metadata: {
      originalName: file.name,
      uploadedAt: new Date().toISOString()
    }
  })

// 下载时读取 metadata
const { data: fileData } = await supabase.storage
  .from(STORAGE_BUCKET)
  .list('', { limit: 1000 })

// 从 metadata 获取原始文件名
const originalName = fileData.metadata?.originalName || fileData.name
```

### 📊 对比与选择

| 方案 | 优点 | 缺点 | 采用 |
|------|------|------|------|
| Base64 编码 | 简单可靠，无需额外请求 | 文件名稍长 | ✅ |
| Metadata | 文件名简洁 | 需要额外请求，可能失败 | ❌ |

---

## 2. 文件夹上传与目录结构

### ❌ 问题描述

**现象**：
- 拖拽上传 `__pycache__` 文件夹
- 上传成功，但文件列表中看不到文件夹
- `.pyc` 文件直接显示在根目录，而不是在 `__pycache__/` 下

**影响范围**：
- 文件夹结构丢失
- 无法按目录浏览文件
- 用户体验差

### 🔍 根本原因

#### 原因 1：supabase.storage.list() 不递归

```typescript
// ❌ 错误做法：只列出当前目录
const { data } = await supabase.storage
  .from(STORAGE_BUCKET)
  .list('', { limit: 1000 })

// data 只包含：
// - 根目录的文件
// - 根目录的文件夹名（但不包含内部文件）
```

**问题**：
- 如果有 `__pycache__/file.pyc`，`list('')` 只返回 `__pycache__`（文件夹名）
- 不会返回 `__pycache__/file.pyc`（完整路径）

#### 原因 2：webkitRelativePath 未正确使用

```typescript
// ❌ 错误代码
if (file.webkitRelativePath) {
  const storageName = generateStorageName(file.name, i)
  filePath = storageName  // 只有文件名，丢失了文件夹路径！
}
```

**问题**：
- `file.webkitRelativePath` = `__pycache__/file.pyc`
- 但只使用了 `file.name` = `file.pyc`
- 文件夹信息被忽略

### ✅ 解决方案

#### 解决方案 1：递归加载所有文件

```typescript
const loadAllFiles = async (path = '', allFiles: any[] = []): Promise<any[]> => {
  // 列出当前路径的内容
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .list(path, {
      limit: 1000,
      sortBy: { column: 'created_at', order: 'desc' }
    })

  if (error) throw error
  if (!data) return allFiles

  for (const item of data) {
    const itemPath = path ? `${path}/${item.name}` : item.name
    
    // 关键：检查 id 是否为 null
    if (item.id === null) {
      // id 为 null = 文件夹，递归加载
      await loadAllFiles(itemPath, allFiles)
    } else {
      // id 存在 = 文件，添加到列表
      allFiles.push({
        ...item,
        name: itemPath  // 保存完整路径！
      })
    }
  }

  return allFiles
}
```

**关键点**：
1. **识别文件夹**：`item.id === null` 表示这是文件夹
2. **递归加载**：对文件夹调用 `loadAllFiles(itemPath, allFiles)`
3. **保存完整路径**：`name: itemPath` 确保文件路径包含所有父目录

#### 解决方案 2：正确处理 webkitRelativePath

```typescript
if (file.webkitRelativePath) {
  // 1. 标准化路径（统一斜杠）
  const normalizedRelativePath = normalizePath(file.webkitRelativePath)
  // 例如：__pycache__/file.pyc
  
  // 2. 提取目录路径（去掉文件名）
  const pathParts = normalizedRelativePath.split('/')
  const folderPath = pathParts.slice(0, -1).join('/')
  // 结果：__pycache__
  
  // 3. 编码目录路径
  const encodedFolderPath = folderPath ? encodeDirectoryPath(folderPath) : ''
  // 结果：X19weWNhY2hlX18（Base64）
  
  // 4. 构建完整上传路径
  const storageName = generateStorageName(file.name, i)
  filePath = encodedFolderPath ? `${encodedFolderPath}/${storageName}` : storageName
  // 结果：X19weWNhY2hlX18/1234567890_0_ZmlsZQ.pyc
}
```

**关键点**：
1. **提取目录路径**：`pathParts.slice(0, -1)` 去掉文件名，保留目录
2. **编码每个目录**：对路径的每个部分单独编码
3. **构建完整路径**：`{编码目录}/{编码文件名}`

#### 解决方案 3：正确显示文件夹

```typescript
const getCurrentDirectoryItems = () => {
  const items: { name: string; type: 'folder' | 'file'; file?: FileObject }[] = []
  const folders = new Set<string>()

  files.forEach(file => {
    // 解析文件路径
    const pathInfo = extractPathInfo(file.name)
    // pathInfo = { fileName: 'file.pyc', directory: '__pycache__', hasDirectory: true }
    
    if (!currentPath) {
      // 根目录
      if (pathInfo.hasDirectory) {
        // 提取顶级目录
        const firstDir = pathInfo.directory.split('/')[0]
        folders.add(firstDir)
      } else {
        // 根目录的文件
        items.push({ name: pathInfo.fileName, type: 'file', file })
      }
    } else {
      // 子目录中
      if (pathInfo.directory === currentPath) {
        // 当前目录的文件
        items.push({ name: pathInfo.fileName, type: 'file', file })
      } else if (pathInfo.directory.startsWith(currentPath + '/')) {
        // 子目录
        const relativePath = pathInfo.directory.substring(currentPath.length + 1)
        const nextDir = relativePath.split('/')[0]
        folders.add(nextDir)
      }
    }
  })

  // 解码并添加文件夹到列表前面
  folders.forEach(encodedFolderName => {
    const decodedName = decodeFileName(encodedFolderName)
    items.unshift({ 
      name: decodedName,
      type: 'folder',
      encodedName: encodedFolderName  // 保留编码名用于导航
    } as any)
  })

  return items
}
```

### 📊 测试场景

| 场景 | 输入 | 期望输出 | 结果 |
|------|------|----------|------|
| 单文件上传 | `test.pdf` | 根目录显示 `test.pdf` | ✅ |
| 文件夹上传 | `__pycache__/file.pyc` | 根目录显示 📁 `__pycache__` | ✅ |
| 嵌套文件夹 | `a/b/c/file.txt` | 根目录显示 📁 `a` | ✅ |
| 点击文件夹 | 点击 `__pycache__` | 显示内部文件 | ✅ |

---

## 3. 拖拽功能实现

### ❌ 问题描述

**现象**：
- 拖拽混合文件和文件夹时，只上传了文件
- 大文件夹（>100个文件）只上传部分文件

### 🔍 根本原因

#### 原因 1：DataTransfer API 的异步问题

```typescript
// ❌ 错误做法
for (let i = 0; i < items.length; i++) {
  const entry = items[i].webkitGetAsEntry()
  await traverseFileTree(entry, '', files)  // 但 for 循环不等待！
}
```

#### 原因 2：DirectoryReader 分批读取

```typescript
// DirectoryReader.readEntries() 一次最多返回100个条目
dirReader.readEntries((entries) => {
  // entries.length 可能是 100，但文件夹有 200 个文件
})
```

### ✅ 解决方案

#### 解决方案 1：正确处理异步

```typescript
const handleDrop = useCallback(async (e: React.DragEvent<HTMLDivElement>) => {
  e.preventDefault()
  e.stopPropagation()

  const items = e.dataTransfer.items
  const files: File[] = []
  const promises: Promise<void>[] = []
  
  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    if (item.kind === 'file') {
      const entry = item.webkitGetAsEntry?.()
      if (entry) {
        // 收集所有 Promise
        promises.push(traverseFileTree(entry, '', files))
      }
    }
  }
  
  // 等待所有 Promise 完成
  await Promise.all(promises)
  
  // 现在 files 数组已经包含所有文件
  setSelectedFiles(prev => [...prev, ...files])
}, [])
```

#### 解决方案 2：分批读取目录

```typescript
const traverseFileTree = async (item: any, path: string, files: File[]): Promise<void> => {
  if (item.isFile) {
    return new Promise<void>((resolve) => {
      item.file((file: File) => {
        // 添加相对路径
        Object.defineProperty(file, 'webkitRelativePath', {
          value: path + file.name,
          writable: false
        })
        files.push(file)
        resolve()
      })
    })
  } else if (item.isDirectory) {
    const dirReader = item.createReader()
    
    // 关键：循环读取直到没有更多条目
    const readAllEntries = async (): Promise<any[]> => {
      const allEntries: any[] = []
      
      const readBatch = (): Promise<any[]> => {
        return new Promise((resolve) => {
          dirReader.readEntries((entries: any[]) => {
            resolve(entries)
          })
        })
      }
      
      let entries = await readBatch()
      while (entries.length > 0) {
        allEntries.push(...entries)
        entries = await readBatch()  // 继续读取下一批
      }
      
      return allEntries
    }
    
    const entries = await readAllEntries()
    for (const entry of entries) {
      await traverseFileTree(entry, path + item.name + '/', files)
    }
  }
}
```

### 📊 测试结果

| 测试场景 | 文件数 | 结果 | 说明 |
|---------|--------|------|------|
| 小文件夹 | 10个文件 | ✅ 全部上传 | 一次读取完成 |
| 中等文件夹 | 50个文件 | ✅ 全部上传 | 一次读取完成 |
| 大文件夹 | 150个文件 | ✅ 全部上传 | 分2批读取 |
| 混合上传 | 5个文件 + 1个文件夹(30个文件) | ✅ 全部上传 | Promise.all等待 |

---

## 4. 文件列表展示

### ❌ 问题描述

**现象**：
- 文件列表只显示文件，不显示文件夹
- 面包屑导航显示编码后的名称

### ✅ 解决方案

#### 网格布局

```tsx
<div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
  {getCurrentDirectoryItems().map((item, index) => {
    if (item.type === 'folder') {
      return (
        <div onClick={() => enterFolder(item.encodedName)}>
          <Folder className="h-16 w-16 text-yellow-500" />
          <span>{item.name}</span>  {/* 解码后的名称 */}
        </div>
      )
    } else {
      const { Icon, color, bg } = getFileIcon(item.name)
      return (
        <div className={bg}>
          <Icon className={color} />
          <span>{item.name}</span>
        </div>
      )
    }
  })}
</div>
```

#### 面包屑导航

```tsx
<div className="flex items-center gap-1">
  <button onClick={goHome}>根目录</button>
  {currentPath && currentPath.split('/').map((part, index) => (
    <div key={index}>
      <ChevronRight />
      <button onClick={() => navigateToPath(index)}>
        {decodeFileName(part)}  {/* 解码显示 */}
      </button>
    </div>
  ))}
</div>
```

---

## 5. 文件图标系统

### 实现

```typescript
const getFileIcon = (fileName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  
  // 映射表
  const iconMap = {
    excel: { exts: ['xlsx', 'xls', 'xlsm', 'csv'], icon: FileSpreadsheet, color: 'text-green-600', bg: 'bg-green-50' },
    word: { exts: ['docx', 'doc', 'docm'], icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50' },
    pdf: { exts: ['pdf'], icon: FileText, color: 'text-red-600', bg: 'bg-red-50' },
    image: { exts: ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp', 'ico'], icon: FileImage, color: 'text-purple-600', bg: 'bg-purple-50' },
    // ... 更多类型
  }
  
  // 查找匹配的类型
  for (const [key, value] of Object.entries(iconMap)) {
    if (value.exts.includes(ext)) {
      return { Icon: value.icon, color: value.color, bg: value.bg }
    }
  }
  
  // 默认图标
  return { Icon: FileIcon, color: 'text-gray-400', bg: 'bg-gray-50' }
}
```

---

## 6. 文件预览功能

### 实现

```typescript
const previewFileHandler = async (fileName: string, displayName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg', 'webp', 'ico']
  
  if (!imageExts.includes(ext) && ext !== 'pdf') {
    // 不支持预览，直接下载
    downloadFile(fileName)
    return
  }
  
  // 获取公共URL
  const { data } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(fileName)
  
  if (data?.publicUrl) {
    setPreviewFile({
      url: data.publicUrl,
      name: displayName,
      type: imageExts.includes(ext) ? 'image' : 'pdf'
    })
  }
}
```

### 预览模态框

```tsx
{previewFile && (
  <div className="fixed inset-0 z-50 bg-black/80">
    <div className="max-w-7xl bg-white rounded-lg">
      <div className="flex justify-between px-4 py-3">
        <h3>{previewFile.name}</h3>
        <button onClick={() => setPreviewFile(null)}>关闭</button>
      </div>
      
      {previewFile.type === 'image' ? (
        <img src={previewFile.url} alt={previewFile.name} />
      ) : (
        <iframe src={previewFile.url} />
      )}
    </div>
  </div>
)}
```

---

## 📈 性能优化

1. **虚拟滚动**：如果文件超过1000个，考虑使用 react-window
2. **图片懒加载**：使用 Intersection Observer
3. **缓存**：缓存文件列表，减少 API 调用
4. **防抖**：搜索功能使用 debounce

## 🎯 未来改进

- [ ] 添加文件搜索
- [ ] 添加文件排序（按名称、大小、日期）
- [ ] 添加文件多选
- [ ] 添加拖拽移动文件
- [ ] 添加文件分享链接
- [ ] 添加文件权限控制
