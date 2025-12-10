# 文件上传流程 - 详细步骤图

## 🎯 整体流程

```
┌─────────────────────────────────────────────────────────────────┐
│                        用户上传文件                              │
│              (files-content-new.tsx)                            │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              确定上传参数 (scope, refId, category)               │
│  根据选中的节点类型（客户/项目/文件夹）确定参数                 │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│           调用 uploadFileWithHierarchy()                        │
│              (lib/supabase/storage.ts)                          │
└────────────────────────┬────────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
        ▼                ▼                ▼
    ┌────────┐    ┌──────────┐    ┌──────────────┐
    │清理文件│    │生成路径   │    │上传到Storage │
    │名称   │    │(DB查询)  │    │             │
    └────────┘    └──────────┘    └──────────────┘
        │                │                │
        └────────────────┼────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              保存记录到 files 表                                 │
│  (name, path, size, type, scope, ref_id, document_type)        │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              返回文件信息给前端                                  │
│  (id, name, path, size, type, url)                             │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│              刷新文件列表                                        │
│  从 files 表查询该路径下的所有文件                              │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📝 第1步：确定上传参数

```
选中的节点
    │
    ├─ 客户节点
    │   └─ scope: 'customer'
    │      refId: customer_id
    │      category: 'general'
    │
    ├─ 项目节点
    │   └─ scope: 'project'
    │      refId: project_id
    │      category: 'general'
    │
    └─ 文件夹节点
        │
        ├─ 产品目录 (/products/...)
        │   └─ scope: 'product'
        │      refId: product_id
        │      category: 'general'
        │
        └─ 其他文件夹 (rfqs/orders/quotations)
            └─ scope: 'project'
               refId: project_id
               category: 'rfqs/RFQ-2025-00001'  ← 相对路径
```

### 代码示例

```typescript
// 客户节点
if (selectedNode.type === 'customer') {
  scope = 'customer'
  refId = selectedNode.customerId
  category = 'general'
}

// 项目节点
else if (selectedNode.type === 'project') {
  scope = 'project'
  refId = selectedNode.projectId
  category = 'general'
}

// 文件夹节点
else if (selectedNode.type === 'folder') {
  const nodePath = selectedNode.path  // "EEG/Industrial Machinery/rfqs/RFQ-2025-00001"
  const pathParts = nodePath.split('/')
  
  // 提取相对路径（去掉客户和项目部分）
  const relativeParts = pathParts.slice(2)  // ["rfqs", "RFQ-2025-00001"]
  category = relativeParts.join('/')  // "rfqs/RFQ-2025-00001"
  
  scope = 'project'
  refId = selectedNode.projectId
}
```

---

## 🔧 第2步：清理文件名

```
原始文件名
    │
    ├─ 分离扩展名
    │   ├─ 文件名: "供应商_2025-12-08_5"
    │   └─ 扩展名: ".xlsx"
    │
    ├─ 规范化文件名
    │   ├─ 移除中文: "___2025-12-08_5"
    │   ├─ 替换特殊字符: "___2025-12-08_5"
    │   ├─ 合并下划线: "_2025-12-08_5"
    │   └─ 移除首尾下划线: "2025-12-08_5"
    │
    └─ 重新添加扩展名
        └─ 最终: "2025-12-08_5.xlsx"
```

### 代码实现

```typescript
export function sanitizeFileName(fileName: string): string {
  const lastDotIndex = fileName.lastIndexOf('.')
  const name = lastDotIndex !== -1 ? fileName.substring(0, lastDotIndex) : fileName
  const ext = lastDotIndex !== -1 ? fileName.substring(lastDotIndex) : ''
  
  const sanitized = name
    .normalize('NFD')                          // 分解组合字符
    .replace(/[\u0300-\u036f]/g, '')          // 移除音调符号
    .replace(/[^a-zA-Z0-9_-]/g, '_')          // 替换非法字符为下划线
    .replace(/_+/g, '_')                      // 合并多个下划线
    .replace(/^_+|_+$/g, '')                  // 移除首尾下划线
  
  const finalName = sanitized || `file_${Date.now()}`
  return finalName + ext
}
```

---

## 🗂️ 第3步：生成存储路径

```
generateFilePathFromDB({
  scope: 'project',
  refId: 'proj-123',
  category: 'rfqs/RFQ-2025-00001',
  fileName: 'suppliers_2025-12-08_5.xlsx'
})
    │
    ├─ 查询项目信息 (project_id)
    │   └─ 获取: project.name, customer.short_name
    │
    ├─ 清理路径组件
    │   ├─ 客户名: "EEG" → "EEG"
    │   ├─ 项目名: "Industrial Machinery Import Deal" → "Industrial_Machinery_Import_Deal"
    │   └─ 相对路径: "rfqs/RFQ-2025-00001" → "rfqs/RFQ-2025-00001"
    │
    └─ 组合路径
        └─ 最终: "EEG/Industrial_Machinery_Import_Deal/rfqs/RFQ-2025-00001/suppliers_2025-12-08_5.xlsx"
```

### 路径格式规则

```
┌─────────────────────────────────────────────────────────────┐
│                    路径格式规则                              │
├─────────────────────────────────────────────────────────────┤
│ Scope: customer                                             │
│ → {customer_name}/{fileName}                               │
│   例: EEG/company_info.pdf                                 │
│                                                             │
│ Scope: project                                             │
│ → {customer_name}/{project_name}/{category}/{fileName}    │
│   例: EEG/Industrial_Machinery/general/file.xlsx           │
│   例: EEG/Industrial_Machinery/rfqs/RFQ-2025-00001/file.xlsx
│                                                             │
│ Scope: product                                             │
│ → {customer_name}/{project_name}/products/{product_name}/{fileName}
│   例: EEG/Industrial_Machinery/products/PCB/spec.pdf       │
│                                                             │
│ Scope: rfq                                                 │
│ → {customer_name}/{project_name}/rfqs/{rfq_number}/{fileName}
│   例: EEG/Industrial_Machinery/rfqs/RFQ-2025-00001/file.xlsx
│                                                             │
│ Scope: order                                               │
│ → {customer_name}/{project_name}/orders/{order_number}/{category}/{fileName}
│   例: EEG/Industrial_Machinery/orders/ORD-2025-00001/pi/invoice.pdf
│                                                             │
│ Scope: quotation                                           │
│ → {customer_name}/{project_name}/quotations/{fileName}    │
│   例: EEG/Industrial_Machinery/quotations/quote.xlsx       │
└─────────────────────────────────────────────────────────────┘
```

---

## 📤 第4步：上传到Supabase Storage

```
supabase.storage
  .from('documents')
  .upload(path, file, options)
    │
    ├─ 首次上传
    │   │
    │   ├─ 成功 ✅
    │   │   └─ finalPath = path
    │   │
    │   └─ 失败 (文件已存在)
    │       │
    │       ├─ 添加时间戳
    │       │   └─ "file.xlsx" → "file-1733728800000.xlsx"
    │       │
    │       └─ 重试上传
    │           ├─ 成功 ✅
    │           │   └─ finalPath = path_with_timestamp
    │           │
    │           └─ 失败 ❌
    │               └─ 返回错误
    │
    └─ 获取公共URL
        └─ https://your-project.supabase.co/storage/v1/object/public/documents/{path}
```

### 代码实现

```typescript
// 首次上传
const firstAttempt = await supabase.storage
  .from('documents')
  .upload(path, file, {
    cacheControl: '3600',
    upsert: false
  })

// 如果文件已存在，添加时间戳重试
if (uploadError && uploadError.message?.includes('already exists')) {
  const timestamp = Date.now()
  const newFileName = `${baseName}-${timestamp}${extension}`
  finalPath = `${dirPath}/${newFileName}`
  
  const retryAttempt = await supabase.storage
    .from('documents')
    .upload(finalPath, file, { cacheControl: '3600', upsert: false })
}

// 获取公共URL
const { data: { publicUrl } } = supabase.storage
  .from('documents')
  .getPublicUrl(finalPath)
```

---

## 💾 第5步：保存到files表

```
INSERT INTO files (
  name,              ← 清理后的原始文件名
  path,              ← 完整的存储路径
  size,              ← 文件大小
  type,              ← MIME类型
  scope,             ← 'customer'|'project'|'product'|'rfq'|'order'|'quotation'
  ref_id,            ← 关联的业务对象ID
  document_type,     ← category或'general'
  uploaded_by        ← 上传用户ID
)
    │
    ├─ 验证用户已登录
    │
    ├─ 构建INSERT语句
    │   └─ name: "suppliers_2025-12-08_5.xlsx"  ✅ 不是UUID
    │      path: "EEG/Industrial_Machinery_Import_Deal/rfqs/RFQ-2025-00001/suppliers_2025-12-08_5.xlsx"
    │      scope: "project"
    │      ref_id: "proj-123"
    │      document_type: "rfqs/RFQ-2025-00001"
    │
    ├─ 执行INSERT
    │   │
    │   ├─ 成功 ✅
    │   │   └─ 返回fileRecord (包含ID)
    │   │
    │   └─ 失败 ❌
    │       └─ 清理已上传的Storage文件
    │          返回错误
    │
    └─ 返回文件信息
        └─ {
             id: "8c65eb7a-6025-4d43-8663-7c638fa2817",
             name: "suppliers_2025-12-08_5.xlsx",
             path: "EEG/Industrial_Machinery_Import_Deal/rfqs/RFQ-2025-00001/suppliers_2025-12-08_5.xlsx",
             size: 125000,
             type: "application/vnd.openxmlformats...",
             url: "https://..."
           }
```

### files表结构

```
┌──────────────────────────────────────────────────────────────┐
│                      files 表                                │
├──────────────────────────────────────────────────────────────┤
│ id (UUID)              │ 文件唯一标识                        │
│ name (TEXT)            │ 原始清理后的文件名 ✅              │
│ path (TEXT)            │ 存储路径                           │
│ size (BIGINT)          │ 文件大小（字节）                   │
│ type (TEXT)            │ MIME类型                           │
│ scope (TEXT)           │ 作用域（customer/project/...）    │
│ ref_id (UUID)          │ 关联的业务对象ID                   │
│ document_type (TEXT)   │ 文档类型（category）              │
│ uploaded_by (UUID)     │ 上传用户ID                         │
│ created_at (TIMESTAMP) │ 创建时间                           │
│ updated_at (TIMESTAMP) │ 更新时间                           │
│ tags (TEXT[])          │ 标签数组                           │
└──────────────────────────────────────────────────────────────┘
```

---

## 🔄 第6步：刷新文件列表

```
loadFiles(selectedPath, nodeType)
    │
    ├─ 清理路径（空格→下划线）
    │   └─ "EEG/Industrial Machinery/rfqs/RFQ-2025-00001"
    │      → "EEG/Industrial_Machinery/rfqs/RFQ-2025-00001"
    │
    ├─ 查询files表
    │   └─ SELECT * FROM files
    │      WHERE path LIKE 'EEG/Industrial_Machinery/rfqs/RFQ-2025-00001%'
    │      ORDER BY created_at DESC
    │
    ├─ 过滤文件（根据节点类型）
    │   │
    │   ├─ 文件夹节点
    │   │   └─ 只显示直接子文件
    │   │      pathParts.length === prefixParts.length + 1
    │   │
    │   ├─ 项目节点
    │   │   └─ 只显示项目根目录文件
    │   │
    │   └─ 客户节点
    │       └─ 只显示客户根目录文件
    │
    └─ 显示文件列表
        └─ 使用 file.name 显示文件名 ✅
```

### 代码实现

```typescript
const loadFiles = useCallback(async (pathPrefix?: string, nodeType?: string) => {
  // 1. 清理路径
  const cleanedPathPrefix = pathPrefix
    ? pathPrefix.split('/').map(part => {
        return part.replace(/\s+/g, '_').replace(/[/\\?*:|"<>]/g, '-')
      }).join('/')
    : ''
  
  // 2. 查询数据库
  const { data, error } = await supabase
    .from('files')
    .select('*')
    .like('path', `${cleanedPathPrefix}%`)
    .order('created_at', { ascending: false })
  
  // 3. 过滤文件
  let filteredData = data || []
  
  if (nodeType === 'folder') {
    filteredData = (data || []).filter(file => {
      const pathParts = file.path.split('/')
      const prefixParts = cleanedPathPrefix.split('/')
      return pathParts.length === prefixParts.length + 1
    })
  }
  
  // 4. 更新状态
  setFiles(filteredData)
  setFilteredFiles(filteredData)
}, [])
```

---

## 🎬 完整示例：上传RFQ附件

### 场景
用户在网盘中选择 "EEG > Industrial Machinery > rfqs > RFQ-2025-00001"，上传文件 "供应商_2025-12-08_5.xlsx"

### 执行流程

```
Step 1: 确定参数
┌─────────────────────────────────────┐
│ selectedNode = {                    │
│   type: "folder",                   │
│   name: "RFQ-2025-00001",          │
│   path: "EEG/Industrial Machinery/rfqs/RFQ-2025-00001",
│   projectId: "proj-123"             │
│ }                                   │
│                                     │
│ scope = "project"                   │
│ refId = "proj-123"                  │
│ category = "rfqs/RFQ-2025-00001"   │
└─────────────────────────────────────┘
         ↓
Step 2: 清理文件名
┌─────────────────────────────────────┐
│ 输入: "供应商_2025-12-08_5.xlsx"    │
│ 输出: "suppliers_2025-12-08_5.xlsx" │
└─────────────────────────────────────┘
         ↓
Step 3: 生成路径
┌─────────────────────────────────────┐
│ generateFilePathFromDB({            │
│   scope: "project",                 │
│   refId: "proj-123",                │
│   category: "rfqs/RFQ-2025-00001",  │
│   fileName: "suppliers_2025-12-08_5.xlsx"
│ })                                  │
│                                     │
│ 返回: "EEG/Industrial_Machinery_Import_Deal/rfqs/RFQ-2025-00001/suppliers_2025-12-08_5.xlsx"
└─────────────────────────────────────┘
         ↓
Step 4: 上传到Storage
┌─────────────────────────────────────┐
│ supabase.storage                    │
│   .from('documents')                │
│   .upload(path, file)               │
│                                     │
│ 返回: publicUrl                     │
└─────────────────────────────────────┘
         ↓
Step 5: 保存到files表
┌─────────────────────────────────────┐
│ INSERT INTO files (                 │
│   name: "suppliers_2025-12-08_5.xlsx",
│   path: "EEG/Industrial_Machinery_Import_Deal/rfqs/RFQ-2025-00001/suppliers_2025-12-08_5.xlsx",
│   size: 125000,                     │
│   type: "application/vnd.openxmlformats...",
│   scope: "project",                 │
│   ref_id: "proj-123",               │
│   document_type: "rfqs/RFQ-2025-00001",
│   uploaded_by: "user-uuid"          │
│ )                                   │
│                                     │
│ 返回: fileRecord (包含ID)           │
└─────────────────────────────────────┘
         ↓
Step 6: 刷新列表
┌─────────────────────────────────────┐
│ SELECT * FROM files                 │
│ WHERE path LIKE 'EEG/Industrial_Machinery_Import_Deal/rfqs/RFQ-2025-00001%'
│ ORDER BY created_at DESC            │
│                                     │
│ 显示: [suppliers_2025-12-08_5.xlsx] │
└─────────────────────────────────────┘
```

---

## 🔍 关键数据映射

```
┌─────────────────────────────────────────────────────────────┐
│                    数据流向图                                │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  前端                    后端                  数据库       │
│  ────                    ────                  ────        │
│                                                             │
│  File                                                      │
│  (用户选择)                                                 │
│    │                                                       │
│    ├─ name: "供应商_2025-12-08_5.xlsx"                    │
│    ├─ size: 125000                                        │
│    └─ type: "application/vnd.openxmlformats..."           │
│         │                                                  │
│         ▼                                                  │
│    uploadFileWithHierarchy()                              │
│         │                                                  │
│         ├─ sanitizeFileName()                             │
│         │   └─ "suppliers_2025-12-08_5.xlsx"              │
│         │        │                                         │
│         │        ▼                                         │
│         ├─ generateFilePathFromDB()                       │
│         │   └─ "EEG/Industrial_Machinery_Import_Deal/..."  │
│         │        │                                         │
│         │        ▼                                         │
│         ├─ supabase.storage.upload()                      │
│         │   └─ Storage: 文件二进制数据                     │
│         │        │                                         │
│         │        ▼                                         │
│         └─ supabase.from('files').insert()               │
│             │                                              │
│             ▼                                              │
│         files 表:                                          │
│         ├─ id: "8c65eb7a-..."                             │
│         ├─ name: "suppliers_2025-12-08_5.xlsx" ✅         │
│         ├─ path: "EEG/Industrial_Machinery_Import_Deal/..." │
│         ├─ scope: "project"                               │
│         ├─ ref_id: "proj-123"                             │
│         └─ ...                                             │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 📊 性能考虑

```
上传流程耗时分析
├─ 清理文件名: ~1ms
├─ 生成路径 (DB查询): ~50-100ms
├─ 上传到Storage: ~500-2000ms (取决于文件大小)
├─ 保存到files表: ~50-100ms
└─ 刷新列表 (DB查询): ~50-100ms
  ────────────────────────
  总计: ~650-2300ms
```

### 优化建议
- ✅ 使用 `setTimeout` 延迟刷新列表，避免竞态条件
- ✅ 显示上传进度条，改善用户体验
- ✅ 批量上传时使用并发控制，避免过载

