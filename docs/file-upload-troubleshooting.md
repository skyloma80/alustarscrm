# 文件上传故障排查指南

本文档介绍如何排查和解决 Supabase Storage 文件上传不显示的常见问题。

## 🎯 常见症状

- ✅ 文件上传成功（无错误提示）
- ❌ 文件无法显示或下载
- ❌ 报错 "Bucket not found"
- ❌ 图片无法加载
- ❌ 下载链接无效

## 🔍 排查步骤

### 1️⃣ 检查 Storage Bucket 配置

#### 确认 Bucket 是否存在
```sql
-- 在 Supabase SQL Editor 中执行
SELECT id, name, public FROM storage.buckets;
```

常见的 Bucket：
- `avatars`: 用户头像（公开）
- `documents`: 项目文档（私有）
- `products`: 产品图片和文档（公开）

#### 检查 Bucket 的公开状态
```sql
-- 查看特定 bucket 的配置
SELECT * FROM storage.buckets WHERE name = 'products';
```

**关键字段**：
- `public = true`: 公开 bucket，可以使用 `getPublicUrl()`
- `public = false`: 私有 bucket，必须使用 `createSignedUrl()`

### 2️⃣ 检查代码中的 Bucket 使用

#### ❌ 错误示例：私有 Bucket 使用公开 URL

```typescript
// 错误！'documents' 是私有 bucket，不能用 getPublicUrl()
const { error } = await supabase.storage
  .from('documents')  // ❌ 私有 bucket
  .upload(filePath, file)

const { data: { publicUrl } } = supabase.storage
  .from('documents')  // ❌ 会导致 "Bucket not found" 错误
  .getPublicUrl(filePath)
```

#### ✅ 正确示例 1：公开 Bucket 使用公开 URL

```typescript
// 正确！'products' 是公开 bucket
const { error } = await supabase.storage
  .from('products')  // ✅ 公开 bucket
  .upload(filePath, file)

const { data: { publicUrl } } = supabase.storage
  .from('products')  // ✅ 可以使用 getPublicUrl()
  .getPublicUrl(filePath)
```

#### ✅ 正确示例 2：私有 Bucket 使用签名 URL

```typescript
// 正确！'documents' 是私有 bucket，使用签名 URL
const { error } = await supabase.storage
  .from('documents')  // ✅ 私有 bucket
  .upload(filePath, file)

const { data: signedUrlData } = await supabase.storage
  .from('documents')  // ✅ 使用 createSignedUrl()
  .createSignedUrl(filePath, 3600)  // 有效期 1 小时

const downloadUrl = signedUrlData?.signedUrl
```

### 3️⃣ 检查 RLS（Row Level Security）策略

#### 查看 Storage Objects 的策略
```sql
-- 查看 storage.objects 表的所有策略
SELECT 
    schemaname, 
    tablename, 
    policyname, 
    permissive, 
    roles, 
    cmd, 
    qual, 
    with_check 
FROM pg_policies 
WHERE schemaname = 'storage' AND tablename = 'objects';
```

#### 常见策略问题

**问题**：用户无法上传文件
```sql
-- 解决方案：添加上传策略
CREATE POLICY "Authenticated users can upload to products"
ON storage.objects FOR INSERT
WITH CHECK (
    bucket_id = 'products' 
    AND auth.role() = 'authenticated'
);
```

**问题**：用户无法查看/下载文件
```sql
-- 解决方案：添加查看策略
CREATE POLICY "Authenticated users can view products"
ON storage.objects FOR SELECT
USING (
    bucket_id = 'products' 
    AND auth.role() = 'authenticated'
);
```

### 4️⃣ 检查文件路径格式

#### 路径规范
- ✅ 正确：`products/abc123/image.jpg`
- ✅ 正确：`products/docs/document.pdf`
- ❌ 错误：`/products/image.jpg`（前面不要斜杠）
- ❌ 错误：`products//image.jpg`（双斜杠）

#### 路径示例
```typescript
// 产品图片
const filePath = `products/${fileName}`

// 产品文档
const filePath = `products/docs/${fileName}`

// 项目文档
const filePath = `projects/${projectId}/${Date.now()}-${file.name}`

// 用户头像
const filePath = `avatars/${userId}.${fileExt}`
```

### 5️⃣ 检查文件类型限制

#### 查看 Bucket 允许的文件类型
```sql
SELECT 
    name, 
    allowed_mime_types,
    file_size_limit 
FROM storage.buckets;
```

#### 常见配置

**产品 Bucket**：
```typescript
allowed_mime_types: [
  'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
  'application/pdf', 'application/zip', 'text/plain'
]
file_size_limit: 52428800  // 50MB
```

**文档 Bucket**：
```typescript
allowed_mime_types: [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/png', 'image/jpeg', 'image/jpg'
]
file_size_limit: 52428800  // 50MB
```

### 6️⃣ 调试技巧

#### 打印上传结果
```typescript
const { data, error } = await supabase.storage
  .from('products')
  .upload(filePath, file)

console.log('Upload result:', { data, error })

if (error) {
  console.error('Upload error:', error.message)
}
```

#### 打印 URL
```typescript
const { data: { publicUrl } } = supabase.storage
  .from('products')
  .getPublicUrl(filePath)

console.log('Public URL:', publicUrl)
```

#### 检查文件是否真的上传了
```typescript
const { data: files } = await supabase.storage
  .from('products')
  .list('products/')

console.log('Files in bucket:', files)
```

## 🛠️ 实际案例：产品图片上传修复

### 问题描述
产品表单上传图片时报错 "Bucket not found"，图片无法显示。

### 问题原因
代码使用了**私有** `documents` bucket，但却调用了 `getPublicUrl()`：

```typescript
// ❌ 问题代码
const { error } = await supabase.storage
  .from('documents')  // 私有 bucket
  .upload(filePath, file)

const { data: { publicUrl } } = supabase.storage
  .from('documents')  // ❌ 无法获取公开 URL
  .getPublicUrl(filePath)
```

### 解决方案
改用**公开** `products` bucket：

```typescript
// ✅ 修复后
const { error } = await supabase.storage
  .from('products')  // 公开 bucket
  .upload(filePath, file)

const { data: { publicUrl } } = supabase.storage
  .from('products')  // ✅ 可以获取公开 URL
  .getPublicUrl(filePath)
```

### 修改文件
1. `components/forms/product-form.tsx`
2. `app/products/[id]/edit/page.tsx`

## 📋 快速检查清单

上传文件不显示时，按此顺序检查：

- [ ] **Bucket 是否存在？**
  ```sql
  SELECT * FROM storage.buckets WHERE name = 'your-bucket';
  ```

- [ ] **Bucket 是公开还是私有？**
  - 公开 (`public = true`) → 使用 `getPublicUrl()`
  - 私有 (`public = false`) → 使用 `createSignedUrl()`

- [ ] **代码中使用的 Bucket 名称是否正确？**
  ```typescript
  .from('products')  // 确认名称正确
  ```

- [ ] **是否有正确的 RLS 策略？**
  - 需要 INSERT 策略用于上传
  - 需要 SELECT 策略用于查看

- [ ] **文件类型是否被允许？**
  ```sql
  SELECT allowed_mime_types FROM storage.buckets WHERE name = 'your-bucket';
  ```

- [ ] **文件大小是否超限？**
  ```sql
  SELECT file_size_limit FROM storage.buckets WHERE name = 'your-bucket';
  ```

- [ ] **文件路径格式是否正确？**
  - 不要以斜杠开头
  - 避免双斜杠

## 🔗 相关参考

### 项目中的 Bucket 配置
查看文件：`supabase/migrations/006_ensure_storage_buckets.sql`

### 项目中的文档管理示例
查看文件：`app/projects/[id]/_components/documents-tab.tsx`

这个文件展示了如何正确处理私有 bucket 的文件上传和下载：
- 上传到私有 `documents` bucket
- 使用 `createSignedUrl()` 生成临时下载链接
- 在文件表中记录元数据

### Storage Helper Functions
查看文件：`lib/supabase/storage.ts`

包含封装好的上传/删除函数：
- `uploadFile()`: 通用文件上传
- `uploadProductImage()`: 产品图片上传
- `uploadProductAttachment()`: 产品附件上传
- `deleteProductFile()`: 删除产品文件

## 💡 最佳实践

### 1. 明确 Bucket 用途
- **公开 Bucket**：产品图片、公司 Logo 等需要公开访问的资源
- **私有 Bucket**：项目文档、客户资料等敏感信息

### 2. 统一命名规范
```typescript
// 推荐的文件路径格式
`${scope}/${entityId}/${timestamp}-${filename}`

// 示例
products/abc-123/1699876543210-image.jpg
projects/proj-456/1699876543210-contract.pdf
avatars/user-789.png
```

### 3. 记录文件元数据
除了存储文件，还要在数据库中记录：
```typescript
await supabase.from('files').insert({
  name: file.name,
  path: filePath,
  size: file.size,
  type: file.type,
  scope: 'product',
  ref_id: productId,
  uploaded_by: user.id,
})
```

### 4. 处理过期的签名 URL
私有文件的签名 URL 会过期，需要重新生成：
```typescript
if (!downloadUrl || isExpired(downloadUrl)) {
  // 重新生成签名 URL
  const { data } = await supabase.storage
    .from('documents')
    .createSignedUrl(filePath, 3600)
  
  downloadUrl = data?.signedUrl
}
```

### 5. 错误处理
```typescript
try {
  const { error: uploadError } = await supabase.storage
    .from('products')
    .upload(filePath, file)
  
  if (uploadError) {
    // 处理特定错误
    if (uploadError.message.includes('Bucket not found')) {
      console.error('Bucket 配置错误')
    } else if (uploadError.message.includes('Duplicate')) {
      console.error('文件已存在')
    }
    throw uploadError
  }
} catch (error) {
  toast({
    title: "上传失败",
    description: error.message,
    variant: "destructive"
  })
}
```

## 🚨 常见错误及解决

| 错误信息 | 原因 | 解决方案 |
|---------|------|---------|
| `Bucket not found` | 私有 bucket 使用了 `getPublicUrl()` | 改用 `createSignedUrl()` 或换成公开 bucket |
| `Invalid mime type` | 文件类型不在允许列表中 | 更新 bucket 的 `allowed_mime_types` |
| `File size limit exceeded` | 文件太大 | 压缩文件或增加 `file_size_limit` |
| `new row violates row-level security policy` | RLS 策略阻止上传 | 检查并添加正确的 RLS 策略 |
| `Duplicate` | 文件路径已存在 | 使用唯一的文件名（如添加时间戳） |

---

**更新日期**：2024-11-11  
**适用版本**：WedoCRM v1.0+
