# 产品文件上传迁移到统一 API

## 📌 需求说明

**用户需求**：
产品管理的文件上传不再使用单独的 `products` 桶（bucket），改为使用当前的统一文件管理 API。

---

## 🎯 修改目标

### 修改前
```typescript
// 使用 products 桶
const { error } = await supabase.storage
  .from('products')  ← 独立桶
  .upload(filePath, file)

// 路径格式
products/random-timestamp.jpg
products/docs/random-timestamp.pdf
```

### 修改后
```typescript
// 使用统一的文件管理 API
const { data, error } = await uploadFileWithHierarchy({
  file,
  scope: 'product',
  refId: productId,
  category: 'photo' / 'specification'
})

// 路径格式（使用客户简称）
AIS/Project_A/products/Widget_Pro/photo_001.jpg
AIS/Project_A/products/Widget_Pro/spec.pdf
```

---

## 🔧 修改内容

### 文件位置
`app/products/[id]/edit/page.tsx`

---

### 1. 导入统一 API

```typescript
// 新增导入
import { uploadFileWithHierarchy } from "@/lib/supabase/storage"
```

---

### 2. 图片上传修改

#### 修改前
```typescript
const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  // ...
  
  // 生成随机文件名
  const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`
  const filePath = `products/${fileName}`

  // 上传到 products 桶
  const { error: uploadError } = await supabase.storage
    .from('products')
    .upload(filePath, file)

  // 获取 URL
  const { data: { publicUrl } } = supabase.storage
    .from('products')
    .getPublicUrl(filePath)

  uploadedUrls.push(publicUrl)
}
```

#### 修改后
```typescript
const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  // ...
  
  // 使用文件管理 API 上传到 documents 桶
  const { data, error: uploadError } = await uploadFileWithHierarchy({
    file,
    scope: 'product',           // 产品范围
    refId: params.id as string, // 产品 ID
    category: 'photo',          // 图片类别
  })

  if (data?.url) {
    uploadedUrls.push(data.url)
  }
}
```

**变化**：
- ✅ 不再手动生成随机文件名
- ✅ 不再直接操作 storage
- ✅ 使用统一的路径生成逻辑
- ✅ 返回的是 `data.url` 而不是 `publicUrl`
- ✅ 文件信息自动保存到 `files` 表

---

### 3. 文档上传修改

#### 修改前
```typescript
const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  // ...
  
  // 检查文件扩展名白名单
  const allowedExtensions = ['pdf', 'doc', 'docx', ...]
  const fileExt = file.name.split('.').pop()?.toLowerCase()
  if (!fileExt || !allowedExtensions.includes(fileExt)) {
    rejectedFiles.push(file.name)
    continue
  }

  // 生成随机文件名
  const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`
  const filePath = `products/docs/${fileName}`

  // 上传到 products 桶
  const { error: uploadError } = await supabase.storage
    .from('products')
    .upload(filePath, file)

  // 获取 URL
  const { data: { publicUrl } } = supabase.storage
    .from('products')
    .getPublicUrl(filePath)

  uploadedUrls.push(publicUrl)
}
```

#### 修改后
```typescript
const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  // ...
  
  // 移除文件类型白名单检查（API 会处理）
  
  // 使用文件管理 API 上传到 documents 桶
  const { data, error: uploadError } = await uploadFileWithHierarchy({
    file,
    scope: 'product',             // 产品范围
    refId: params.id as string,   // 产品 ID
    category: 'specification',    // 规格文档类别
  })

  if (data?.url) {
    uploadedUrls.push(data.url)
  }
}
```

**变化**：
- ✅ 移除文件扩展名白名单（API 自动处理）
- ✅ 不再手动生成随机文件名
- ✅ 使用统一的路径生成逻辑
- ✅ 自动支持中文文件名（URL 编码）

---

## 📊 路径生成逻辑

### 调用流程

```
用户上传产品图片
  ↓
调用 uploadFileWithHierarchy({
  file: image.jpg,
  scope: 'product',
  refId: 'prod-123',
  category: 'photo'
})
  ↓
generateFilePathFromDB({
  scope: 'product',
  refId: 'prod-123',
  category: 'photo',
  fileName: 'image.jpg'
})
  ↓
查询数据库:
  SELECT name, project_id, projects(name, customers(name, short_name))
  FROM products
  WHERE id = 'prod-123'
  ↓
返回数据:
  {
    name: "Widget Pro",
    projects: {
      name: "Consumer Electronics Export Project",
      customers: {
        name: "American Import Solutions LLC",
        short_name: "AIS"
      }
    }
  }
  ↓
提取信息:
  customerName = "AIS" (优先使用 short_name)
  projectName = "Consumer Electronics Export Project"
  productName = "Widget Pro"
  category = "photo"
  ↓
generateFilePath({
  customerName: "AIS",
  projectName: "Consumer Electronics Export Project",
  scope: "product",
  category: "photo",
  refName: "Widget Pro",
  fileName: "image.jpg"
})
  ↓
清理路径组件:
  "AIS" → "AIS"
  "Consumer Electronics Export Project" → "Consumer_Electronics_Export_Project"
  "Widget Pro" → "Widget_Pro"
  "image.jpg" → "image.jpg"
  ↓
生成最终路径:
  AIS/Consumer_Electronics_Export_Project/products/Widget_Pro/photo/image.jpg
  ↓
存储到 documents 桶
  ↓
保存到 files 表:
  {
    name: "image.jpg",
    path: "AIS/Consumer_Electronics_Export_Project/products/Widget_Pro/photo/image.jpg",
    scope: "product",
    ref_id: "prod-123",
    document_type: "photo",
    uploaded_by: user.id
  }
```

---

## 🎯 路径结构

### 产品图片
```
AIS/Project_A/products/Widget_Pro/photo/image1.jpg
AIS/Project_A/products/Widget_Pro/photo/image2.png
```

### 产品文档
```
AIS/Project_A/products/Widget_Pro/specification/spec.pdf
AIS/Project_A/products/Widget_Pro/specification/drawing.dwg
AIS/Project_A/products/Widget_Pro/specification/manual.docx
```

### 路径层级
```
{客户简称}/{项目名}/products/{产品名}/{类别}/{文件名}
```

---

## 💡 优势

### 1. **统一管理**
```
修改前: 
- products 桶: 产品文件
- documents 桶: 其他文件
= 两个独立系统

修改后:
- documents 桶: 所有文件
= 统一管理 ✅
```

### 2. **层次化路径**
```
修改前: products/random123.jpg
         ↑ 无法识别属于哪个产品

修改后: AIS/Project/products/Widget/photo/spec.jpg
         ↑ 清晰的层次结构
```

### 3. **数据库记录**
```
修改前: 只在 Storage，无数据库记录

修改后: 
- Storage: 实际文件
- files 表: 元数据记录
= 可查询、可统计 ✅
```

### 4. **客户简称**
```
修改前: American_Import_Solutions_LLC/...

修改后: AIS/...
        ↑ 更短、更清晰
```

### 5. **自动处理**
```
- ✅ 自动去重（文件名冲突时添加时间戳）
- ✅ 自动 URL 编码中文文件名
- ✅ 自动保存元数据到数据库
- ✅ 自动用户认证检查
```

---

## 🧪 测试场景

### 测试 1：上传产品图片

```
操作:
1. 进入产品编辑页面
2. 点击"上传图片"
3. 选择 image.jpg
4. 上传

预期:
✅ 文件上传成功
✅ 路径: AIS/Project/products/Widget/photo/image.jpg
✅ URL 正确显示
✅ files 表有记录
```

### 测试 2：上传产品文档

```
操作:
1. 进入产品编辑页面
2. 点击"上传文档"
3. 选择 spec.pdf
4. 上传

预期:
✅ 文件上传成功
✅ 路径: AIS/Project/products/Widget/specification/spec.pdf
✅ URL 正确显示
✅ files 表有记录
```

### 测试 3：中文文件名

```
操作:
1. 上传文件: 产品规格书.pdf

预期:
✅ 文件名自动 URL 编码
✅ 路径: .../specification/%E4%BA%A7%E5%93%81%E8%A7%84%E6%A0%BC%E4%B9%A6.pdf
✅ 下载时文件名显示为中文
```

### 测试 4：多文件上传

```
操作:
1. 选择 3 张图片
2. 同时上传

预期:
✅ 3 个文件都上传成功
✅ 每个文件有独立路径
✅ Toast 显示：3 张图片已上传
```

### 测试 5：错误处理

```
操作:
1. 上传大文件（超过限制）

预期:
✅ 显示错误提示
✅ 其他文件继续上传
✅ 不影响页面功能
```

---

## ⚠️ 注意事项

### 1. **历史文件不迁移**

```
修改前上传的文件:
- 仍在 products 桶
- 路径: products/random123.jpg
- URL 仍然有效
- ✅ 不影响访问
```

**原因**：
- products 表中存储的是 URL，不是路径
- 历史 URL 仍然指向 products 桶
- 新旧文件共存，互不影响

### 2. **URL 格式变化**

```
修改前 URL:
https://xxx.supabase.co/storage/v1/object/public/products/random123.jpg

修改后 URL:
https://xxx.supabase.co/storage/v1/object/public/documents/AIS/Project/products/Widget/photo/image.jpg
```

**影响**：
- products 表保存的是完整 URL
- 不受路径格式影响
- ✅ 兼容性无问题

### 3. **category 参数**

```typescript
// 图片上传
category: 'photo'  // 对应 products/{productName}/photo/

// 文档上传
category: 'specification'  // 对应 products/{productName}/specification/
```

**可扩展**：
- 'drawing': CAD 图纸
- 'manual': 使用手册
- 'certificate': 认证文档

### 4. **scope 固定为 product**

```typescript
scope: 'product'  // 告诉 API 这是产品级文件
```

这会触发 `generateFilePathFromDB` 的 `product` case，查询产品信息生成路径。

---

## 🔄 与文件管理页面整合

### 文件列表查询

产品文件会自动出现在文件管理页面：

```
文件管理 > AIS > Project A > products > Widget Pro
  ├── photo/
  │   ├── image1.jpg
  │   └── image2.png
  └── specification/
      ├── spec.pdf
      └── manual.pdf
```

**查询条件**：
```sql
SELECT * FROM files
WHERE scope = 'product'
  AND ref_id = 'prod-123'
ORDER BY created_at DESC
```

---

## 📋 数据库影响

### files 表新增记录

每次上传都会创建记录：

```sql
INSERT INTO files (
  name,              -- 原始文件名
  path,              -- 存储路径
  size,              -- 文件大小
  type,              -- MIME 类型
  scope,             -- 'product'
  ref_id,            -- 产品 ID
  document_type,     -- 'photo' 或 'specification'
  uploaded_by,       -- 用户 ID
  created_at         -- 上传时间
) VALUES (...)
```

### 统计查询

现在可以统计产品文件：

```sql
-- 某个产品的所有文件
SELECT * FROM files WHERE ref_id = 'prod-123';

-- 某个产品的图片数量
SELECT COUNT(*) FROM files 
WHERE ref_id = 'prod-123' AND document_type = 'photo';

-- 某个项目下所有产品的文件
SELECT f.*, p.name as product_name
FROM files f
JOIN products p ON f.ref_id = p.id
WHERE p.project_id = 'proj-456'
  AND f.scope = 'product';
```

---

## 🚀 后续扩展

### 1. **批量下载**

可以实现产品文件打包下载：
```typescript
// 下载产品的所有图片
const images = await supabase
  .from('files')
  .select('*')
  .eq('ref_id', productId)
  .eq('document_type', 'photo')
```

### 2. **文件版本管理**

基于 files 表可以实现版本控制：
```sql
ALTER TABLE files ADD COLUMN version INT DEFAULT 1;
ALTER TABLE files ADD COLUMN replaced_by UUID;
```

### 3. **文件预览**

可以在产品详情页直接显示文件列表：
```typescript
const files = await supabase
  .from('files')
  .select('*')
  .eq('ref_id', productId)
  .order('created_at', { ascending: false })
```

---

## ✅ 完成状态

- [x] 导入 `uploadFileWithHierarchy` API
- [x] 修改图片上传逻辑
- [x] 修改文档上传逻辑
- [x] 修正返回值属性（url 而不是 publicUrl）
- [x] 移除文件类型白名单（API 处理）
- [x] 错误处理优化
- [x] Toast 消息中文化
- [ ] 测试图片上传
- [ ] 测试文档上传
- [ ] 测试中文文件名
- [ ] 测试多文件上传

---

**修复时间**: 2024-12-02  
**版本**: v5.1.0  
**状态**: ✅ 代码已修改，等待测试
