# 层次化文件存储 - 使用指南

## ✅ Supabase Storage 完全支持层次化目录

**答案是：YES！** Supabase Storage 完全支持您需要的目录结构：
- ✅ `客户名/项目名/产品名/`
- ✅ `客户名/项目名/询价名/`
- ✅ `客户名/项目名/订单编号/PI/`

---

## 🎯 实际路径示例

### 1. 产品文档
```
华为/5G基站项目/products/基站天线/
├── specification.pdf          (规格书)
├── drawings/
│   ├── technical_drawing.dwg
│   └── assembly_drawing.pdf
└── photos/
    ├── product_photo1.jpg
    └── product_photo2.jpg
```

### 2. RFQ 文档
```
华为/5G基站项目/rfqs/RFQ-2024-001/
├── rfq_document.pdf
├── attachments/
│   └── technical_specs.pdf
└── quotations/
    ├── supplier_A_quote.pdf
    └── supplier_B_quote.pdf
```

### 3. 订单文档
```
华为/5G基站项目/orders/PO-2024-001/
├── PI/
│   └── proforma_invoice.pdf
├── PO/
│   └── purchase_order.pdf
└── contracts/
    └── supply_contract.pdf
```

---

## 💻 代码使用方法

### 快速开始

```typescript
import { uploadFileWithHierarchy } from '@/lib/supabase/storage'

// 上传产品规格书
const result = await uploadFileWithHierarchy({
  file: specFile,
  scope: 'product',
  refId: productId,  // 产品 ID
  category: 'specification'
})

if (result.error) {
  console.error('上传失败:', result.error)
} else {
  console.log('上传成功!', result.data)
  // result.data.path: "华为/5G基站项目/products/基站天线/spec.pdf"
  // result.data.url: "https://xxx.supabase.co/storage/v1/..."
}
```

### 完整示例

#### 1. 上传产品图片

```typescript
import { uploadFileWithHierarchy } from '@/lib/supabase/storage'

async function uploadProductPhoto(productId: string, file: File) {
  const { data, error } = await uploadFileWithHierarchy({
    file: file,
    scope: 'product',
    refId: productId,
    category: 'photo',
    bucket: 'documents'  // 可选，默认 'documents'
  })
  
  if (error) {
    alert('上传失败: ' + error.message)
    return null
  }
  
  console.log('✅ 文件已保存到:', data.path)
  // 路径: "客户A/项目X/products/产品1/photos/photo.jpg"
  
  return data
}
```

#### 2. 上传 RFQ 附件

```typescript
async function uploadRFQAttachment(rfqId: string, file: File) {
  const { data, error } = await uploadFileWithHierarchy({
    file: file,
    scope: 'rfq',
    refId: rfqId,
    category: 'general'  // 或 'quotation' 用于报价文件
  })
  
  if (error) {
    console.error('上传失败:', error)
    return null
  }
  
  // 路径: "客户A/项目X/rfqs/RFQ-2024-001/attachment.pdf"
  return data
}
```

#### 3. 上传 PI (形式发票)

```typescript
async function uploadPI(orderId: string, file: File) {
  const { data, error } = await uploadFileWithHierarchy({
    file: file,
    scope: 'order',
    refId: orderId,
    category: 'pi'  // 自动放到 PI 子目录
  })
  
  if (error) {
    console.error('上传失败:', error)
    return null
  }
  
  // 路径: "客户A/项目X/orders/PO-2024-001/PI/invoice.pdf"
  return data
}
```

#### 4. 上传采购订单

```typescript
async function uploadPO(orderId: string, file: File) {
  const { data, error } = await uploadFileWithHierarchy({
    file: file,
    scope: 'order',
    refId: orderId,
    category: 'po'  // 自动放到 PO 子目录
  })
  
  // 路径: "客户A/项目X/orders/PO-2024-001/PO/purchase_order.pdf"
  return data
}
```

---

## 🗑️ 删除文件

```typescript
import { deleteFileWithHierarchy } from '@/lib/supabase/storage'

async function deleteFile(fileId: string) {
  const { error } = await deleteFileWithHierarchy(fileId)
  
  if (error) {
    console.error('删除失败:', error)
    return false
  }
  
  console.log('✅ 文件已删除')
  return true
}
```

---

## 📂 查询文件

### 查询项目下的所有文件

```typescript
import { listFilesByPathPrefix } from '@/lib/supabase/storage'

async function getProjectFiles(customerName: string, projectName: string) {
  const pathPrefix = `${customerName}/${projectName}/`
  
  const { data, error } = await listFilesByPathPrefix(pathPrefix)
  
  if (error) {
    console.error('查询失败:', error)
    return []
  }
  
  return data  // 返回该项目下的所有文件
}
```

### 查询特定类型的文件

```typescript
import { createClient } from '@/lib/supabase/client'

async function getRFQFiles(rfqId: string) {
  const supabase = createClient()
  
  const { data, error } = await supabase
    .from('files')
    .select('*')
    .eq('scope', 'rfq')
    .eq('ref_id', rfqId)
    .order('created_at', { ascending: false })
  
  if (error) {
    console.error('查询失败:', error)
    return []
  }
  
  return data
}
```

### 按路径模式查询

```typescript
async function getProductPhotos(customerName: string, projectName: string) {
  const supabase = createClient()
  
  const pathPattern = `${customerName}/${projectName}/products/%/photos/%`
  
  const { data, error } = await supabase
    .from('files')
    .select('*')
    .like('path', pathPattern)
  
  return data
}
```

---

## 🎨 UI 组件示例

### 文件上传组件

```tsx
'use client'

import { useState } from 'react'
import { uploadFileWithHierarchy } from '@/lib/supabase/storage'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function FileUploader({ 
  scope, 
  refId, 
  category 
}: { 
  scope: string
  refId: string
  category?: string 
}) {
  const [uploading, setUploading] = useState(false)
  
  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    
    setUploading(true)
    
    const { data, error } = await uploadFileWithHierarchy({
      file,
      scope: scope as any,
      refId,
      category: category as any
    })
    
    setUploading(false)
    
    if (error) {
      alert('上传失败: ' + error.message)
    } else {
      alert('上传成功!')
      console.log('文件路径:', data.path)
    }
  }
  
  return (
    <div>
      <Input 
        type="file" 
        onChange={handleUpload}
        disabled={uploading}
      />
      {uploading && <p>上传中...</p>}
    </div>
  )
}
```

### 使用示例

```tsx
// 在产品页面
<FileUploader 
  scope="product" 
  refId={productId} 
  category="photo" 
/>

// 在 RFQ 页面
<FileUploader 
  scope="rfq" 
  refId={rfqId} 
  category="quotation" 
/>

// 在订单页面
<FileUploader 
  scope="order" 
  refId={orderId} 
  category="pi" 
/>
```

---

## 📊 数据库查询优化

### 添加索引

```sql
-- 为路径添加索引（用于前缀查询）
CREATE INDEX idx_files_path ON files (path);

-- 或使用 GIN 索引（更适合模糊查询）
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX idx_files_path_trgm ON files USING gin (path gin_trgm_ops);

-- scope + ref_id 复合索引
CREATE INDEX idx_files_scope_ref ON files (scope, ref_id);
```

### 高效查询

```typescript
// ✅ 好：使用索引的前缀查询
const { data } = await supabase
  .from('files')
  .select('*')
  .like('path', '华为/5G项目/%')

// ✅ 好：使用 scope + ref_id
const { data } = await supabase
  .from('files')
  .select('*')
  .eq('scope', 'product')
  .eq('ref_id', productId)

// ❌ 避免：全表扫描
const { data } = await supabase
  .from('files')
  .select('*')
  .like('path', '%/photo%')  // 中间匹配效率低
```

---

## 🔐 权限控制

### RLS 策略示例

```sql
-- 用户只能访问自己参与的项目的文件
CREATE POLICY "Users can access project files"
ON files FOR SELECT
TO authenticated
USING (
  ref_id IN (
    SELECT project_id FROM project_members 
    WHERE user_id = auth.uid()
  )
);

-- 按路径前缀控制权限
CREATE POLICY "Users can access customer files"
ON files FOR SELECT
TO authenticated
USING (
  path LIKE (
    SELECT customers.name || '/%'
    FROM customers
    JOIN customer_contacts ON customers.id = customer_contacts.customer_id
    WHERE customer_contacts.user_id = auth.uid()
  )
);
```

---

## ✨ 特性总结

### ✅ 支持的功能

- ✅ **多层目录结构** - 无限层级，灵活组织
- ✅ **中文路径** - 自动 URL 编码，支持中文
- ✅ **路径前缀查询** - 快速查找某个目录下的所有文件
- ✅ **自动创建目录** - 上传时自动创建路径
- ✅ **原子操作** - 上传失败自动清理
- ✅ **数据库同步** - Storage + files 表双重管理

### 🎯 路径规范

| Scope | 路径格式 | 示例 |
|-------|---------|-----|
| **产品** | `{客户}/{项目}/products/{产品名}/` | `华为/5G项目/products/天线/spec.pdf` |
| **RFQ** | `{客户}/{项目}/rfqs/{RFQ编号}/` | `华为/5G项目/rfqs/RFQ-001/quote.pdf` |
| **订单** | `{客户}/{项目}/orders/{订单号}/{分类}/` | `华为/5G项目/orders/PO-001/PI/invoice.pdf` |
| **报价** | `{客户}/{项目}/quotations/{报价号}/` | `华为/5G项目/quotations/Q-001/quote.pdf` |

### 📦 Category 分类

- `specification` - 规格书
- `quotation` - 报价单
- `pi` - 形式发票 (Proforma Invoice)
- `po` - 采购订单 (Purchase Order)
- `contract` - 合同
- `drawing` - 图纸
- `photo` - 照片
- `general` - 通用文档

---

## 🚀 下一步

1. **更新现有代码** - 将旧的上传方式替换为 `uploadFileWithHierarchy`
2. **添加面包屑导航** - 显示文件的层次路径
3. **实现文件浏览器** - 树形展示文件结构
4. **批量操作** - 支持文件夹级别的操作

---

## 📚 相关文档

- [FILE_HIERARCHY_DESIGN.md](./FILE_HIERARCHY_DESIGN.md) - 详细设计文档
- [FILE_STORAGE_GUIDE.md](./FILE_STORAGE_GUIDE.md) - 存储系统指南
- [Supabase Storage Docs](https://supabase.com/docs/guides/storage)

---

**更新时间**: 2024-12-02  
**版本**: v1.0.0  
**状态**: ✅ 已实现
