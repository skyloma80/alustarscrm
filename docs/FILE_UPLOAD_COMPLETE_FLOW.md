# 文件上传完整流程 - 从前端到Supabase

## 📋 流程总览

```
用户选择文件
    ↓
前端上传组件 (files-content-new.tsx)
    ↓
确定上传参数 (scope, refId, category)
    ↓
调用上传函数 (uploadFileWithHierarchy)
    ↓
清理文件名 (sanitizeFileName)
    ↓
生成存储路径 (generateFilePathFromDB)
    ↓
上传到 Supabase Storage
    ↓
保存记录到 files 表
    ↓
返回文件信息
    ↓
刷新文件列表
```

---

## 🎯 第1步：前端上传组件 - 确定上传参数

**文件**: `app/files/_components/files-content-new.tsx` (第400-540行)

### 1.1 用户选择文件

```typescript
// 拖拽或点击上传
const handleUploadFiles = async (filesToUpload: File[]) => {
  // 检查是否选择了位置
  if (!selectedNode) {
    toast({ title: '请选择上传位置' })
    return
  }
  
  setUploading(true)
  // ... 循环处理每个文件
}
```

### 1.2 根据节点类型确定上传参数

```typescript
// 根据选中的节点类型，确定 scope、refId、category
let scope: any = 'project'
let refId = selectedNode.projectId || selectedNode.customerId || ''
let category: any = 'general'

// 客户节点
if (selectedNode.type === 'customer') {
  scope = 'customer'
  refId = selectedNode.customerId || ''
  category = 'general'
  console.log(`📁 客户节点上传: scope=${scope}, refId=${refId}`)
}

// 项目节点
else if (selectedNode.type === 'project') {
  scope = 'project'
  refId = selectedNode.projectId || ''
  category = 'general'
  console.log(`📁 项目节点上传: scope=${scope}, refId=${refId}`)
}

// 文件夹节点（最复杂）
else if (selectedNode.type === 'folder') {
  const folderName = selectedNode.name.toLowerCase()
  const nodePath = selectedNode.path || ''
  
  // 检查是否是产品目录
  const productsMatch = nodePath.match(/\/products\/([^\/]+)/)
  
  if (productsMatch) {
    // 产品子目录
    scope = 'product'
    const productIdMatch = selectedNode.id.match(/product-(.+)/)
    refId = productIdMatch ? productIdMatch[1] : ''
    category = 'general'
  } else {
    // 其他文件夹（rfqs、orders等）
    refId = selectedNode.projectId || ''
    scope = 'project'
    
    // 从路径提取相对路径
    // 例如：EEG/Industrial Machinery/rfqs/RFQ-2025-00001
    // 提取：rfqs/RFQ-2025-00001
    const pathParts = nodePath.split('/')
    if (pathParts.length >= 3) {
      const relativeParts = pathParts.slice(2)
      category = relativeParts.join('/')
    }
  }
}
```

### 1.3 调用上传API

```typescript
console.log(`🚀 调用上传 API: scope=${scope}, refId=${refId}, category=${category}, fileName=${file.name}`)

const { data, error } = await uploadFileWithHierarchy({
  file,
  scope,
  refId,
  category,
})

if (error) throw error
```

---

## 🔧 第2步：上传函数 - 清理和路径生成

**文件**: `lib/supabase/storage.ts` (第290-453行)

### 2.1 清理文件名

```typescript
// 移除特殊字符、中文等，保留扩展名
const sanitizedFileName = sanitizeFileName(file.name)

// 例如：
// 输入: "供应商_2025-12-08_5.xlsx"
// 输出: "suppliers_2025-12-08_5.xlsx"
```

**sanitizeFileName 函数**:
```typescript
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
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
  
  const finalName = sanitized || `file_${Date.now()}`
  return finalName + ext
}
```

### 2.2 生成层次化存储路径

```typescript
const { path, error: pathError } = await generateFilePathFromDB({
  scope,
  refId,
  category,
  fileName: sanitizedFileName
})

// 例如生成的路径：
// EEG/Industrial_Machinery_Import_Deal/rfqs/RFQ-2025-00001/suppliers_2025-12-08_5.xlsx
```

**generateFilePathFromDB 函数** (`lib/utils/file-paths.ts`):

根据 scope 和 category 生成不同的路径格式：

```typescript
// RFQ 上传
scope: 'project'
category: 'rfqs/RFQ-2025-00001'
→ {customer}/{project}/rfqs/RFQ-2025-00001/{fileName}

// 订单 PI 上传
scope: 'project'
category: 'orders/ORD-2025-00001/pi'
→ {customer}/{project}/orders/ORD-2025-00001/pi/{fileName}

// 产品上传
scope: 'product'
refId: {productId}
→ {customer}/{project}/products/{productName}/{fileName}
```

---

## 📤 第3步：上传到Supabase Storage

**文件**: `lib/supabase/storage.ts` (第336-382行)

### 3.1 首次上传尝试

```typescript
const firstAttempt = await supabase.storage
  .from('documents')  // 存储桶名称
  .upload(path, file, {
    cacheControl: '3600',  // 缓存1小时
    upsert: false          // 不覆盖已存在的文件
  })

uploadData = firstAttempt.data
uploadError = firstAttempt.error
```

### 3.2 处理文件已存在的情况

```typescript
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
  
  // 重试上传
  const retryAttempt = await supabase.storage
    .from('documents')
    .upload(finalPath, file, {
      cacheControl: '3600',
      upsert: false
    })
  
  uploadData = retryAttempt.data
  uploadError = retryAttempt.error
}
```

**例子**：
```
原路径: EEG/Industrial_Machinery/rfqs/RFQ-2025-00001/suppliers_2025-12-08_5.xlsx
文件已存在 ↓
新路径: EEG/Industrial_Machinery/rfqs/RFQ-2025-00001/suppliers_2025-12-08_5-1733728800000.xlsx
```

---

## 💾 第4步：保存记录到 files 表

**文件**: `lib/supabase/storage.ts` (第389-431行)

### 4.1 获取公共URL

```typescript
const { data: { publicUrl } } = supabase.storage
  .from('documents')
  .getPublicUrl(finalPath)

// 例如：
// https://your-project.supabase.co/storage/v1/object/public/documents/EEG/Industrial_Machinery/rfqs/RFQ-2025-00001/suppliers_2025-12-08_5.xlsx
```

### 4.2 获取当前用户

```typescript
const { data: { user } } = await supabase.auth.getUser()

if (!user) {
  // 清理已上传的文件
  await supabase.storage.from('documents').remove([finalPath])
  return { data: null, error: new Error('User not authenticated') }
}
```

### 4.3 保存文件记录

```typescript
// ⚠️ 关键：使用清理后的原始文件名，不是UUID
const finalFileName = sanitizedFileName

const { data: fileRecord, error: dbError } = await supabase
  .from('files')
  .insert({
    name: finalFileName,           // ✅ 原始文件名（不是UUID）
    path: finalPath,               // 存储路径
    size: file.size,               // 文件大小
    type: file.type,               // MIME类型
    scope: scope,                  // 'customer'|'project'|'product'|'rfq'|'order'|'quotation'
    ref_id: refId,                 // 关联的ID
    document_type: category || 'general',  // 文档类型
    uploaded_by: user.id           // 上传用户ID
  })
  .select()
  .single()

if (dbError) {
  // 清理已上传的文件
  await supabase.storage.from('documents').remove([finalPath])
  return { data: null, error: dbError as Error }
}
```

**files 表的数据示例**：
```
id                                   | name                        | path                                                              | scope   | ref_id                               | document_type | size    | type
8c65eb7a-6025-4d43-8663-7c638fa2817 | suppliers_2025-12-08_5.xlsx | EEG/Industrial_Machinery/rfqs/RFQ-2025-00001/suppliers_2025-12... | project | 550e8400-e29b-41d4-a716-446655440000 | rfqs/RFQ-2... | 125000  | application/vnd.openxmlformats...
```

---

## 🔄 第5步：返回文件信息

```typescript
return {
  data: {
    id: fileRecord.id,              // UUID（用于下载、删除等操作）
    name: fileRecord.name,          // 原始文件名
    path: fileRecord.path,          // 存储路径
    size: fileRecord.size,          // 文件大小
    type: fileRecord.type,          // MIME类型
    url: publicUrl                  // 公共URL
  },
  error: null
}
```

---

## 🔍 第6步：刷新文件列表

**文件**: `app/files/_components/files-content-new.tsx` (第527-540行)

```typescript
// 等待数据库操作完成后刷新
setTimeout(async () => {
  // 重新加载文件列表，传入节点类型
  if (selectedPath && selectedNode) {
    await loadFiles(selectedPath, selectedNode.type)
  } else {
    await loadFiles()
  }
  
  // 清理状态
  setUploading(false)
  setUploadProgress({})
}, 500)
```

### 6.1 loadFiles 函数

```typescript
const loadFiles = useCallback(async (
  pathPrefix?: string,
  nodeType?: string
) => {
  try {
    setLoading(true)
    
    // 清理路径（将空格转换为下划线）
    const cleanedPathPrefix = pathPrefix
      ? pathPrefix.split('/').map(part => {
          return part.replace(/\s+/g, '_').replace(/[/\\?*:|"<>]/g, '-')
        }).join('/')
      : ''
    
    // 从 files 表查询文件
    const { data, error } = await supabase
      .from('files')
      .select('*')
      .like('path', `${cleanedPathPrefix}%`)
      .order('created_at', { ascending: false })
    
    if (error) throw error
    
    // 根据节点类型过滤文件（只显示直接子文件）
    let filteredData = data || []
    
    if (cleanedPathPrefix) {
      if (nodeType === 'folder') {
        // 文件夹节点：只显示该文件夹下的直接文件
        filteredData = (data || []).filter(file => {
          const pathParts = file.path.split('/')
          const prefixParts = cleanedPathPrefix.split('/')
          // 文件应该正好在文件夹下一层
          return pathParts.length === prefixParts.length + 1
        })
      }
    }
    
    setFiles(filteredData)
    setFilteredFiles(filteredData)
  } catch (error) {
    console.error('Failed to load files:', error)
  } finally {
    setLoading(false)
  }
}, [])
```

---

## 📊 完整数据流示例

### 场景：上传RFQ附件

**用户操作**：
1. 在网盘页面选择 "EEG > Industrial Machinery Import Deal > rfqs > RFQ-2025-00001"
2. 拖拽文件 "供应商_2025-12-08_5.xlsx" 上传

**前端处理**：
```
selectedNode = {
  id: "rfq-550e8400-e29b-41d4-a716-446655440000",
  name: "RFQ-2025-00001",
  type: "folder",
  path: "EEG/Industrial Machinery Import Deal/rfqs/RFQ-2025-00001",
  projectId: "proj-123"
}

↓

scope = "project"
refId = "proj-123"
category = "rfqs/RFQ-2025-00001"
```

**清理文件名**：
```
输入: "供应商_2025-12-08_5.xlsx"
↓
输出: "suppliers_2025-12-08_5.xlsx"
```

**生成存储路径**：
```
generateFilePathFromDB({
  scope: "project",
  refId: "proj-123",
  category: "rfqs/RFQ-2025-00001",
  fileName: "suppliers_2025-12-08_5.xlsx"
})

↓

路径: "EEG/Industrial_Machinery_Import_Deal/rfqs/RFQ-2025-00001/suppliers_2025-12-08_5.xlsx"
```

**上传到Storage**：
```
supabase.storage
  .from('documents')
  .upload(
    "EEG/Industrial_Machinery_Import_Deal/rfqs/RFQ-2025-00001/suppliers_2025-12-08_5.xlsx",
    file,
    { cacheControl: '3600', upsert: false }
  )
```

**保存到files表**：
```sql
INSERT INTO files (
  name,                                    -- "suppliers_2025-12-08_5.xlsx"
  path,                                    -- "EEG/Industrial_Machinery_Import_Deal/rfqs/RFQ-2025-00001/suppliers_2025-12-08_5.xlsx"
  size,                                    -- 125000
  type,                                    -- "application/vnd.openxmlformats..."
  scope,                                   -- "project"
  ref_id,                                  -- "proj-123"
  document_type,                           -- "rfqs/RFQ-2025-00001"
  uploaded_by                              -- "user-uuid"
)
```

**返回给前端**：
```json
{
  "id": "8c65eb7a-6025-4d43-8663-7c638fa2817",
  "name": "suppliers_2025-12-08_5.xlsx",
  "path": "EEG/Industrial_Machinery_Import_Deal/rfqs/RFQ-2025-00001/suppliers_2025-12-08_5.xlsx",
  "size": 125000,
  "type": "application/vnd.openxmlformats...",
  "url": "https://your-project.supabase.co/storage/v1/object/public/documents/EEG/Industrial_Machinery_Import_Deal/rfqs/RFQ-2025-00001/suppliers_2025-12-08_5.xlsx"
}
```

**刷新文件列表**：
```
SELECT * FROM files
WHERE path LIKE 'EEG/Industrial_Machinery_Import_Deal/rfqs/RFQ-2025-00001%'
ORDER BY created_at DESC

↓

显示: [suppliers_2025-12-08_5.xlsx]
```

---

## 🔑 关键点总结

### ✅ 文件名处理
- **输入**: 用户上传的原始文件名（可能包含中文、特殊字符）
- **清理**: 移除特殊字符、中文，保留扩展名
- **存储**: 清理后的文件名保存到 `files.name` 字段
- **显示**: 从 `files.name` 读取显示，不是UUID

### ✅ 路径生成
- **层次化**: 按 scope 和 category 生成规范的目录结构
- **标准化**: 空格转下划线，中文移除
- **冲突处理**: 文件已存在时添加时间戳重试

### ✅ 数据库记录
- **files 表**: 保存文件元数据
- **name 字段**: 原始清理后的文件名（关键！）
- **path 字段**: 完整的存储路径
- **scope/ref_id**: 用于关联业务对象

### ✅ 下载时
- 从 `files.name` 读取文件名
- 使用 `Content-Disposition` 返回给浏览器
- 用户下载的文件名是原始的清理后文件名，不是UUID

---

## 🐛 常见问题

### Q: 为什么下载的文件名是UUID？
**A**: 检查下载API是否使用了 `file.id` 而不是 `file.name`。应该使用：
```typescript
'Content-Disposition': `attachment; filename="${encodeURIComponent(file.name)}"`
```

### Q: 为什么Supabase UI中显示UUID？
**A**: Supabase Storage UI显示的是文件ID，不是文件名。这是正常的。实际文件名保存在 `files.name` 字段中。

### Q: 如何查询某个RFQ的所有文件？
**A**: 
```sql
SELECT * FROM files
WHERE scope = 'project'
  AND document_type LIKE 'rfqs/RFQ-2025-00001%'
ORDER BY created_at DESC
```

### Q: 文件路径中的空格和下划线如何处理？
**A**: 
- **上传时**: 空格转下划线（`Industrial Machinery` → `Industrial_Machinery`）
- **查询时**: 需要清理路径后再查询
- **显示时**: 从 `files.name` 读取原始文件名

