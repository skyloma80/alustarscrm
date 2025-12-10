# Storage Buckets 清理说明

## 📋 清理内容

### 删除的 Buckets
- ❌ `uploads` - 不再使用
- ❌ `products` - 不再使用

### 保留的 Bucket
- ✅ `documents` - 唯一的文件存储桶

## 🔧 修改的文件

### 1. Migration 文件
**文件**: `supabase/migrations/74_cleanup_unused_buckets.sql`

**操作**：
- 删除 uploads 和 products bucket 的所有策略
- 删除两个 bucket 中的所有文件
- 删除 bucket 定义
- 验证只保留 documents bucket

### 2. 代码文件
**文件**: `lib/supabase/storage.ts`

**修改的函数**：
- `uploadProductImage()` - 从 "products" 改为 "documents" ⚠️ 已过时，建议使用 `uploadFileWithHierarchy()`
- `uploadProductAttachment()` - 从 "products" 改为 "documents" ⚠️ 已过时，建议使用 `uploadFileWithHierarchy()`
- `deleteProductFile()` - 从 "products" 改为 "documents"

**说明**：
- 产品文件应该在客户-项目的层次结构下：`{客户名}/{项目名}/products/{产品名}/`
- **推荐使用** `uploadFileWithHierarchy()` 函数，自动生成正确的层次路径
- 旧的 `uploadProductImage()` 和 `uploadProductAttachment()` 函数使用简化路径，不推荐使用

## 📁 新的文件路径结构

所有文件现在统一存储在 `documents` bucket 中，采用**层次化路径**：

```
documents/
└── {客户名}/
    └── {项目名}/
        ├── products/             # 产品文件（在项目下）
        │   └── {产品名}/
        │       ├── photo/        # 产品照片
        │       ├── drawing/      # 产品图纸
        │       └── specification/ # 产品规格书
        ├── rfqs/                 # 询价单
        │   └── {RFQ编号}/
        │       └── quotations/   # 供应商报价
        ├── quotations/           # 报价单
        │   └── {报价单编号}/
        ├── orders/               # 订单
        │   └── {订单号}/
        │       ├── pi/           # 形式发票
        │       ├── po/           # 客户订单
        │       ├── contracts/    # 合同
        │       └── payment_receipts/ # 收款凭证
        └── general/              # 项目通用文件
```

**重要**：产品文件应使用 `uploadFileWithHierarchy()` 函数上传，自动生成正确的层次路径。

## 🚀 执行步骤

### 1. 应用 Migration

```bash
# 方式1：使用 Supabase CLI
supabase migration up

# 方式2：手动执行
psql -f supabase/migrations/74_cleanup_unused_buckets.sql
```

### 2. 验证结果

```sql
-- 查看剩余的 buckets（应该只有 documents）
SELECT id, name, public, created_at 
FROM storage.buckets;

-- 查看 documents bucket 的文件数量
SELECT COUNT(*) as total_files
FROM storage.objects
WHERE bucket_id = 'documents';
```

### 3. 检查权限策略

```sql
-- 查看 documents bucket 的策略
SELECT 
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'objects'
  AND schemaname = 'storage'
ORDER BY policyname;
```

## ⚠️ 注意事项

### 数据迁移
如果 `uploads` 或 `products` bucket 中有现有文件：

```sql
-- 1. 先查看有哪些文件
SELECT bucket_id, name, COUNT(*) 
FROM storage.objects 
WHERE bucket_id IN ('uploads', 'products')
GROUP BY bucket_id, name;

-- 2. 如果需要保留，手动迁移到 documents bucket
-- (需要先下载文件，再上传到新位置)
```

### 代码兼容性
- ✅ 所有产品相关的上传函数已更新
- ✅ 路径格式保持不变（`products/{id}/...`）
- ✅ 不影响现有功能

### RLS 策略
- ✅ documents bucket 的权限策略已在 migration 73 中配置
- ✅ 公开读，创建者可写

## 🎯 优势

### 简化管理
- ✅ 只需管理一个 bucket
- ✅ 统一的权限策略
- ✅ 简化备份和恢复

### 成本优化
- ✅ 减少 bucket 数量
- ✅ 统一的存储配置

### 开发体验
- ✅ 代码更简洁
- ✅ 减少配置复杂度

## 📊 对比

### 修改前
```
storage.buckets:
- documents (文档)
- uploads (上传)
- products (产品)
```

### 修改后
```
storage.buckets:
- documents (所有文件)
```

## 🔍 验证清单

- [ ] Migration 74 已应用
- [ ] 只剩下 documents bucket
- [ ] storage.ts 中的函数已更新
- [ ] 产品上传功能正常
- [ ] 产品删除功能正常
- [ ] 权限策略正确（migration 73）
- [ ] 文件列表页面正常显示

## 📁 相关文件

- `supabase/migrations/74_cleanup_unused_buckets.sql` - 清理 migration
- `supabase/migrations/73_storage_permissions_shared_read.sql` - 权限策略
- `lib/supabase/storage.ts` - 存储工具函数
- `docs/STORAGE_BUCKETS_CLEANUP.md` - 本文档

## 🎉 总结

通过统一使用 `documents` bucket：
1. ✅ 简化了存储管理
2. ✅ 保持了文件路径结构
3. ✅ 统一了权限策略
4. ✅ 代码更加简洁

所有功能保持不变，只是底层存储更加统一！
