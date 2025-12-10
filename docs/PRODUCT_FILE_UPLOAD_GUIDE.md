# 产品文件上传指南

## 📁 产品文件路径结构

产品文件应该存储在**客户-项目**的层次结构下，而不是独立的产品目录。

### 正确的路径结构

```
documents/
└── {客户名}/
    └── {项目名}/
        └── products/
            └── {产品名}/
                ├── photo/              # 产品照片
                │   ├── front.jpg
                │   └── back.jpg
                ├── drawing/            # 产品图纸
                │   ├── technical.pdf
                │   └── dimensions.dwg
                ├── specification/      # 产品规格书
                │   └── spec.pdf
                └── general/            # 其他文件
                    └── notes.txt
```

### ❌ 错误的路径（已废弃）

```
products/
└── {product_id}/
    ├── image.jpg
    └── attachments/
        └── file.pdf
```

## 🚀 正确的上传方式

### 使用 `uploadFileWithHierarchy()` 函数

```typescript
import { uploadFileWithHierarchy } from '@/lib/supabase/storage'

// 上传产品照片
const result = await uploadFileWithHierarchy({
  file: photoFile,
  scope: 'product',         // 指定为产品文件
  refId: productId,         // 产品 ID
  category: 'photo'         // 文件类别：photo, drawing, specification
})

if (result.error) {
  console.error('上传失败:', result.error)
} else {
  console.log('文件 URL:', result.data.url)
  console.log('文件路径:', result.data.path)
  // 示例路径: Acme-Corp/Project-Alpha/products/LED-Display/photo/front.jpg
}
```

### 上传不同类型的产品文件

```typescript
// 1. 产品照片
await uploadFileWithHierarchy({
  file: photoFile,
  scope: 'product',
  refId: productId,
  category: 'photo'
})

// 2. 产品图纸
await uploadFileWithHierarchy({
  file: drawingFile,
  scope: 'product',
  refId: productId,
  category: 'drawing'
})

// 3. 产品规格书
await uploadFileWithHierarchy({
  file: specFile,
  scope: 'product',
  refId: productId,
  category: 'specification'
})

// 4. 通用文件
await uploadFileWithHierarchy({
  file: file,
  scope: 'product',
  refId: productId,
  category: 'general'
})
```

## 🔧 自动路径生成

`uploadFileWithHierarchy()` 会自动：

1. **查询产品关联的项目和客户信息**
   ```sql
   -- 通过 products_projects 关联表
   SELECT 
     products.name as product_name,
     projects.name as project_name,
     customers.short_name as customer_name
   FROM products
   JOIN products_projects ON products.id = products_projects.product_id
   JOIN projects ON products_projects.project_id = projects.id
   JOIN customers ON projects.customer_id = customers.id
   WHERE products.id = ?
   ```

2. **生成层次化路径**
   ```
   {客户名}/{项目名}/products/{产品名}/{category}/{文件名}
   ```

3. **清理路径组件**
   - 移除中文字符
   - 替换特殊字符为 `_` 或 `-`
   - 确保路径安全

4. **保存文件记录到数据库**
   ```sql
   INSERT INTO files (name, path, size, type, scope, ref_id, document_type, uploaded_by)
   VALUES (?, ?, ?, ?, 'product', ?, ?, ?)
   ```

## 📊 示例路径

| 客户 | 项目 | 产品 | 类别 | 文件名 | 生成路径 |
|------|------|------|------|--------|----------|
| Acme Corp | Smart Home | LED Display | photo | front.jpg | `Acme-Corp/Smart-Home/products/LED-Display/photo/front.jpg` |
| TechCo | IoT Project | Sensor Module | drawing | circuit.pdf | `TechCo/IoT-Project/products/Sensor-Module/drawing/circuit.pdf` |
| GlobalTrade | Export 2025 | Cotton Fabric | specification | spec.pdf | `GlobalTrade/Export-2025/products/Cotton-Fabric/specification/spec.pdf` |

## ⚠️ 已废弃的函数

### `uploadProductImage()` - 不推荐使用

```typescript
// ❌ 不推荐：使用简化路径，不符合层次结构
await uploadProductImage(productId, file)
// 生成路径: products/{productId}/xxxxx.jpg
```

### `uploadProductAttachment()` - 不推荐使用

```typescript
// ❌ 不推荐：使用简化路径，不符合层次结构
await uploadProductAttachment(productId, file)
// 生成路径: products/{productId}/attachments/xxxxx.pdf
```

### 为什么废弃？

1. **路径不规范**：不在客户-项目层次结构下
2. **查询困难**：无法按客户/项目查询产品文件
3. **备份不便**：无法按项目备份所有相关文件
4. **权限管理复杂**：难以实现基于项目的权限控制

## 🎯 最佳实践

### 1. 始终使用层次化路径

```typescript
// ✅ 推荐
import { uploadFileWithHierarchy } from '@/lib/supabase/storage'

await uploadFileWithHierarchy({
  file: file,
  scope: 'product',
  refId: productId,
  category: 'photo'
})
```

### 2. 选择正确的 category

| category | 用途 | 示例文件 |
|----------|------|----------|
| `photo` | 产品照片 | JPG, PNG |
| `drawing` | 技术图纸 | PDF, DWG, DXF |
| `specification` | 规格说明书 | PDF, DOCX |
| `general` | 其他文件 | 任何类型 |

### 3. 处理上传结果

```typescript
const result = await uploadFileWithHierarchy({
  file: file,
  scope: 'product',
  refId: productId,
  category: 'photo'
})

if (result.error) {
  // 处理错误
  if (result.error.message.includes('already exists')) {
    toast.error('文件已存在')
  } else if (result.error.message.includes('not authenticated')) {
    toast.error('请先登录')
  } else {
    toast.error('上传失败: ' + result.error.message)
  }
} else {
  // 上传成功
  toast.success('上传成功')
  
  // 保存文件信息到产品表或其他地方
  const fileInfo = {
    id: result.data.id,
    name: result.data.name,
    url: result.data.url,
    path: result.data.path,
    size: result.data.size,
    type: result.data.type
  }
}
```

### 4. 查询产品文件

```typescript
import { listFilesByPathPrefix } from '@/lib/supabase/storage'

// 查询某个产品的所有文件
const pathPrefix = `${customerName}/${projectName}/products/${productName}/`
const { data: files, error } = await listFilesByPathPrefix(pathPrefix)

if (files) {
  files.forEach(file => {
    console.log(file.name, file.url)
  })
}

// 只查询产品照片
const photoPrefix = `${customerName}/${projectName}/products/${productName}/photo/`
const { data: photos } = await listFilesByPathPrefix(photoPrefix)
```

## 🔍 文件记录数据库

所有上传的文件都会在 `files` 表中记录：

```sql
CREATE TABLE files (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,              -- 显示名称
  path TEXT NOT NULL,               -- 存储路径
  size BIGINT,                      -- 文件大小（字节）
  type TEXT,                        -- MIME 类型
  scope TEXT,                       -- product, rfq, order 等
  ref_id UUID,                      -- 关联对象 ID
  document_type TEXT,               -- photo, drawing, specification 等
  uploaded_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP DEFAULT NOW()
)
```

查询示例：

```sql
-- 查询某个产品的所有照片
SELECT * FROM files
WHERE scope = 'product'
  AND ref_id = '产品ID'
  AND document_type = 'photo'
ORDER BY created_at DESC;

-- 查询某个项目下所有产品的文件
SELECT f.*, p.name as product_name
FROM files f
JOIN products p ON f.ref_id = p.id
JOIN products_projects pp ON p.id = pp.product_id
WHERE f.scope = 'product'
  AND pp.project_id = '项目ID'
ORDER BY f.created_at DESC;
```

## 📚 相关文档

- `lib/supabase/storage.ts` - 存储工具函数
- `lib/utils/file-paths.ts` - 路径生成逻辑
- `docs/STORAGE_BUCKETS_CLEANUP.md` - Storage buckets 清理说明
- `docs/STORAGE_PERMISSIONS_GUIDE.md` - Storage 权限配置

## 🎉 总结

1. **使用** `uploadFileWithHierarchy()` 上传产品文件
2. **指定** `scope: 'product'` 和正确的 `category`
3. **路径** 自动生成为 `{客户名}/{项目名}/products/{产品名}/{category}/文件名`
4. **记录** 自动保存到 `files` 表
5. **废弃** 旧的 `uploadProductImage()` 和 `uploadProductAttachment()` 函数

层次化路径让文件管理更规范、查询更方便、备份更简单！
