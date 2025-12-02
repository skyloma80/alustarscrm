# 文档层次化目录结构设计

## 🎯 目标结构

实现以下层次化的文档组织结构：

```
documents/
├── {客户名}/
│   └── {项目名}/
│       ├── products/
│       │   └── {产品名}/
│       │       ├── specifications.pdf
│       │       ├── drawings.dwg
│       │       └── photos/
│       ├── rfqs/
│       │   └── {询价编号}/
│       │       ├── rfq.pdf
│       │       ├── attachments/
│       │       └── quotations/
│       └── orders/
│           └── {订单编号}/
│               ├── PI/
│               │   └── proforma_invoice.pdf
│               ├── PO/
│               │   └── purchase_order.pdf
│               └── contracts/
```

---

## ✅ Supabase Storage 支持

### 1. 完全支持目录结构

Supabase Storage 使用 PostgreSQL + 对象存储，**完全支持**类似文件系统的路径：

```typescript
// ✅ 支持多层级路径
const path = "客户A/项目X/products/产品1/spec.pdf"
await supabase.storage.from('documents').upload(path, file)

// ✅ 支持中文路径（会自动 URL 编码）
const path = "华为/5G基站项目/询价/RFQ-2024-001/报价单.pdf"
```

### 2. 路径特性

- **分隔符**: 使用 `/` 作为目录分隔符
- **虚拟目录**: 不需要显式创建目录，上传文件时自动创建
- **中文支持**: 支持中文路径名（自动 URL 编码）
- **路径长度**: 最大 1024 字符
- **特殊字符**: 建议避免使用特殊字符，使用 `-_` 代替空格

---

## 🗂️ 数据库设计

### files 表字段映射

```sql
CREATE TABLE files (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,              -- 文件名: "spec.pdf"
  path TEXT NOT NULL,              -- 完整路径: "客户A/项目X/products/产品1/spec.pdf"
  size INTEGER NOT NULL,
  type TEXT NOT NULL,              -- MIME type
  scope TEXT NOT NULL,             -- 范围: customer, project, product, rfq, order
  ref_id TEXT,                     -- 关联ID: project_id, product_id 等
  document_type TEXT DEFAULT 'general', -- 文档类型: specification, quotation, pi, po
  uploaded_by UUID NOT NULL,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 路径生成规则

| Scope | 路径模板 | 示例 |
|-------|---------|------|
| **Product** | `{客户名}/{项目名}/products/{产品名}/` | `华为/5G项目/products/基站天线/spec.pdf` |
| **RFQ** | `{客户名}/{项目名}/rfqs/{询价编号}/` | `华为/5G项目/rfqs/RFQ-2024-001/报价.pdf` |
| **Order** | `{客户名}/{项目名}/orders/{订单号}/PI/` | `华为/5G项目/orders/PO-2024-001/PI/invoice.pdf` |

---

## 💻 实现代码

### 1. 路径生成工具函数

创建 `lib/utils/file-paths.ts`：

```typescript
import { createClient } from '@/lib/supabase/client'

/**
 * 文档路径生成器
 * 根据业务对象生成符合规范的存储路径
 */

export type FileScope = 'customer' | 'project' | 'product' | 'rfq' | 'order' | 'quotation'
export type DocumentCategory = 'specification' | 'quotation' | 'pi' | 'po' | 'contract' | 'drawing' | 'photo' | 'general'

interface PathConfig {
  customerName: string
  projectName: string
  scope: FileScope
  category?: DocumentCategory
  refName?: string  // 产品名、询价编号、订单编号等
  fileName: string
}

/**
 * 生成文件存储路径
 */
export function generateFilePath(config: PathConfig): string {
  const { customerName, projectName, scope, category, refName, fileName } = config
  
  // 清理路径中的特殊字符
  const clean = (str: string) => str.replace(/[/\\?%*:|"<>]/g, '-').trim()
  
  const parts = [
    clean(customerName),
    clean(projectName)
  ]
  
  switch (scope) {
    case 'product':
      parts.push('products', clean(refName || 'unknown'))
      if (category === 'photo') parts.push('photos')
      break
      
    case 'rfq':
      parts.push('rfqs', clean(refName || 'unknown'))
      if (category === 'quotation') parts.push('quotations')
      break
      
    case 'order':
      parts.push('orders', clean(refName || 'unknown'))
      if (category === 'pi') parts.push('PI')
      else if (category === 'po') parts.push('PO')
      else if (category === 'contract') parts.push('contracts')
      break
      
    case 'quotation':
      parts.push('quotations', clean(refName || 'unknown'))
      break
      
    default:
      parts.push('general')
  }
  
  parts.push(clean(fileName))
  
  return parts.join('/')
}

/**
 * 从数据库加载关联信息并生成路径
 */
export async function generateFilePathFromDB(params: {
  scope: FileScope
  refId: string
  category?: DocumentCategory
  fileName: string
}): Promise<{ path: string; error: Error | null }> {
  const { scope, refId, category, fileName } = params
  const supabase = createClient()
  
  try {
    let customerName = 'Unknown'
    let projectName = 'Unknown'
    let refName = 'Unknown'
    
    // 根据 scope 查询关联信息
    switch (scope) {
      case 'project': {
        const { data: project } = await supabase
          .from('projects')
          .select('name, customers(name)')
          .eq('id', refId)
          .single()
        
        if (project) {
          projectName = project.name
          customerName = (project as any).customers?.name || 'Unknown'
          refName = project.name
        }
        break
      }
      
      case 'product': {
        const { data: product } = await supabase
          .from('products')
          .select('name, projects(name, customers(name))')
          .eq('id', refId)
          .single()
        
        if (product) {
          refName = product.name
          const project = (product as any).projects
          if (project) {
            projectName = project.name
            customerName = project.customers?.name || 'Unknown'
          }
        }
        break
      }
      
      case 'rfq': {
        const { data: rfq } = await supabase
          .from('rfqs')
          .select('rfq_number, projects(name, customers(name))')
          .eq('id', refId)
          .single()
        
        if (rfq) {
          refName = rfq.rfq_number
          const project = (rfq as any).projects
          if (project) {
            projectName = project.name
            customerName = project.customers?.name || 'Unknown'
          }
        }
        break
      }
      
      case 'order': {
        const { data: order } = await supabase
          .from('purchase_orders')
          .select('po_number, projects(name, customers(name))')
          .eq('id', refId)
          .single()
        
        if (order) {
          refName = order.po_number
          const project = (order as any).projects
          if (project) {
            projectName = project.name
            customerName = project.customers?.name || 'Unknown'
          }
        }
        break
      }
      
      case 'quotation': {
        const { data: quotation } = await supabase
          .from('quotations')
          .select('quotation_number, projects(name, customers(name))')
          .eq('id', refId)
          .single()
        
        if (quotation) {
          refName = quotation.quotation_number
          const project = (quotation as any).projects
          if (project) {
            projectName = project.name
            customerName = project.customers?.name || 'Unknown'
          }
        }
        break
      }
    }
    
    const path = generateFilePath({
      customerName,
      projectName,
      scope,
      category,
      refName,
      fileName
    })
    
    return { path, error: null }
  } catch (error) {
    console.error('Failed to generate file path:', error)
    return { 
      path: `fallback/${scope}/${refId}/${fileName}`,
      error: error as Error 
    }
  }
}

/**
 * 解析路径获取层次信息
 */
export function parseFilePath(path: string): {
  customerName?: string
  projectName?: string
  scope?: FileScope
  category?: DocumentCategory
  fileName: string
} {
  const parts = path.split('/')
  const fileName = parts[parts.length - 1]
  
  if (parts.length < 2) {
    return { fileName }
  }
  
  const result: any = {
    customerName: parts[0],
    projectName: parts[1],
    fileName
  }
  
  // 识别 scope
  if (parts[2] === 'products') result.scope = 'product'
  else if (parts[2] === 'rfqs') result.scope = 'rfq'
  else if (parts[2] === 'orders') result.scope = 'order'
  else if (parts[2] === 'quotations') result.scope = 'quotation'
  
  // 识别 category
  if (path.includes('/PI/')) result.category = 'pi'
  else if (path.includes('/PO/')) result.category = 'po'
  else if (path.includes('/contracts/')) result.category = 'contract'
  else if (path.includes('/photos/')) result.category = 'photo'
  else if (path.includes('/quotations/')) result.category = 'quotation'
  
  return result
}
```

### 2. 文件上传服务

更新 `lib/supabase/storage.ts`：

```typescript
import { generateFilePathFromDB } from '@/lib/utils/file-paths'
import { createClient } from './client'

/**
 * 上传文件到层次化目录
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
}) {
  const supabase = createClient()
  
  // 生成符合规范的路径
  const { path, error: pathError } = await generateFilePathFromDB({
    scope,
    refId,
    category,
    fileName: file.name
  })
  
  if (pathError) {
    return { error: pathError, data: null }
  }
  
  // 上传文件
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false
    })
  
  if (error) {
    return { error, data: null }
  }
  
  // 获取公共 URL
  const { data: { publicUrl } } = supabase.storage
    .from(bucket)
    .getPublicUrl(path)
  
  // 保存到 files 表
  const { data: fileRecord, error: dbError } = await supabase
    .from('files')
    .insert({
      name: file.name,
      path: path,
      size: file.size,
      type: file.type,
      scope: scope,
      ref_id: refId,
      document_type: category || 'general'
    })
    .select()
    .single()
  
  if (dbError) {
    // 清理已上传的文件
    await supabase.storage.from(bucket).remove([path])
    return { error: dbError, data: null }
  }
  
  return {
    data: {
      ...fileRecord,
      url: publicUrl
    },
    error: null
  }
}
```

### 3. 使用示例

```typescript
// 上传产品规格书
await uploadFileWithHierarchy({
  file: specFile,
  scope: 'product',
  refId: productId,
  category: 'specification'
})
// 路径: "华为/5G项目/products/基站天线/spec.pdf"

// 上传 RFQ 附件
await uploadFileWithHierarchy({
  file: quotationFile,
  scope: 'rfq',
  refId: rfqId,
  category: 'quotation'
})
// 路径: "华为/5G项目/rfqs/RFQ-2024-001/quotations/quote.pdf"

// 上传 PI
await uploadFileWithHierarchy({
  file: piFile,
  scope: 'order',
  refId: orderId,
  category: 'pi'
})
// 路径: "华为/5G项目/orders/PO-2024-001/PI/invoice.pdf"
```

---

## 📋 查询功能

### 按路径前缀查询

```typescript
// 查询某个项目下的所有文件
const { data: files } = await supabase
  .from('files')
  .select('*')
  .like('path', '华为/5G项目/%')

// 查询某个项目的所有 RFQ 文件
const { data: rfqFiles } = await supabase
  .from('files')
  .select('*')
  .like('path', '华为/5G项目/rfqs/%')

// 查询某个订单的 PI 文件
const { data: piFiles } = await supabase
  .from('files')
  .select('*')
  .like('path', '华为/5G项目/orders/PO-2024-001/PI/%')
```

### 文件浏览器

```typescript
// 获取目录结构
async function getDirectoryStructure(pathPrefix: string) {
  const { data: files } = await supabase
    .from('files')
    .select('path, name, size, created_at')
    .like('path', `${pathPrefix}%`)
    .order('path')
  
  // 构建树形结构
  const tree = buildFileTree(files)
  return tree
}
```

---

## 🎨 UI 组件示例

### 面包屑导航

```tsx
function FileBreadcrumb({ path }: { path: string }) {
  const parts = path.split('/')
  
  return (
    <Breadcrumb>
      <BreadcrumbItem>Documents</BreadcrumbItem>
      {parts.map((part, index) => (
        <BreadcrumbItem key={index}>
          {part}
        </BreadcrumbItem>
      ))}
    </Breadcrumb>
  )
}
```

### 文件树

```tsx
function FileTree({ projectId }: { projectId: string }) {
  // 显示项目下的文件结构
  // - products/
  // - rfqs/
  // - orders/
}
```

---

## ✨ 优势

### 1. **清晰的组织结构**
- 按业务逻辑分层
- 一目了然的文件归属
- 易于查找和管理

### 2. **灵活的权限控制**
- 可以按路径前缀设置权限
- 客户只能访问自己的目录
- 项目成员共享项目文件

### 3. **高效的查询**
- 使用路径前缀快速过滤
- 支持模糊匹配
- 可以添加 GIN 索引优化

### 4. **良好的扩展性**
- 轻松添加新的文档类型
- 支持多层嵌套
- 路径可以包含元数据

---

## 🚀 迁移现有文件

```sql
-- 为现有文件生成层次化路径
UPDATE files f
SET path = (
  SELECT 
    COALESCE(c.name, 'Unknown') || '/' ||
    COALESCE(p.name, 'Unknown') || '/' ||
    CASE 
      WHEN f.scope = 'product' THEN 'products/' || COALESCE(prod.name, 'Unknown')
      WHEN f.scope = 'rfq' THEN 'rfqs/' || COALESCE(r.rfq_number, 'Unknown')
      WHEN f.scope = 'order' THEN 'orders/' || COALESCE(po.po_number, 'Unknown')
      ELSE 'general'
    END || '/' || f.name
  FROM projects p
  LEFT JOIN customers c ON p.customer_id = c.id
  LEFT JOIN products prod ON prod.id = f.ref_id AND f.scope = 'product'
  LEFT JOIN rfqs r ON r.id = f.ref_id AND f.scope = 'rfq'
  LEFT JOIN purchase_orders po ON po.id = f.ref_id AND f.scope = 'order'
  WHERE p.id = f.ref_id OR prod.project_id = p.id OR r.project_id = p.id OR po.project_id = p.id
  LIMIT 1
)
WHERE f.path NOT LIKE '%/%/%';  -- 只更新尚未迁移的文件
```

---

## 📊 性能优化

### 添加索引

```sql
-- 路径前缀查询索引
CREATE INDEX idx_files_path_prefix ON files USING gin (path gin_trgm_ops);

-- 或使用 B-tree 索引（更简单）
CREATE INDEX idx_files_path ON files (path);

-- 复合索引（常用查询）
CREATE INDEX idx_files_scope_ref_id ON files (scope, ref_id);
```

---

## 🔗 相关文档

- [FILE_STORAGE_GUIDE.md](./FILE_STORAGE_GUIDE.md) - 文件存储系统文档
- [Supabase Storage Documentation](https://supabase.com/docs/guides/storage)

---

**更新时间**: 2024-12-02  
**版本**: v1.0.0  
**状态**: ✅ 设计完成，待实现
