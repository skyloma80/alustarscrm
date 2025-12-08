# 报价单 PDF vs 收款凭证 - 实现对比

## 📋 **报价单 PDF 实现（参考）**

### 1. 路径生成（使用统一函数）
```typescript
// 使用 generateFilePathFromDB 自动查询关联信息
const { path: filePath, error: pathError } = await generateFilePathFromDB({
  scope: 'quotation',
  refId: id,
  category: 'quotation',
  fileName: fileName,
  supabase: supabase  // 传递服务器端 supabase 客户端
})

// 生成的路径示例：
// {客户名}/{项目名}/quotations/{报价编号}/Quotation-QT-2025-00001-en.pdf
```

**优势**：
- ✅ 自动查询客户、项目信息
- ✅ 统一的路径规则
- ✅ 错误处理完善

---

### 2. 文件去重逻辑
```typescript
// 先检查是否存在
const { data: existingFile } = await supabase
  .from('files')
  .select('id')
  .eq('path', filePath)
  .maybeSingle()

if (existingFile) {
  // 更新现有记录
  await supabase
    .from('files')
    .update({
      name: fileName,
      size: pdfBuffer.length,
      type: 'application/pdf',
      // ...
    })
    .eq('id', existingFile.id)
} else {
  // 插入新记录
  await supabase
    .from('files')
    .insert({
      name: fileName,
      path: filePath,
      // ...
    })
}
```

**优势**：
- ✅ 避免重复文件
- ✅ 保留文件历史
- ✅ 更新元数据

---

### 3. 标签分类
```typescript
tags: ['pdf', 'quotation', lang]  // 多个标签，便于筛选
```

**优势**：
- ✅ 按文件类型筛选（pdf）
- ✅ 按业务类型筛选（quotation）
- ✅ 按语言筛选（en/zh）

---

### 4. 错误处理（非阻塞式）
```typescript
try {
  // 保存到网盘
  await saveToStorage()
  await saveToDatabase()
  console.log('✅ PDF saved to disk successfully')
} catch (saveError) {
  console.error('⚠️ Failed to save PDF to disk (non-blocking):', saveError)
  // Don't throw - PDF download should still work
}

// 返回 PDF 给用户下载（即使保存失败）
return new NextResponse(Buffer.from(pdfBuffer), {
  headers: {
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${fileName}"`,
  },
})
```

**优势**：
- ✅ 即使保存失败，用户仍可下载
- ✅ 详细的错误日志
- ✅ 不影响主流程

---

## 📝 **收款凭证实现（当前）**

### 1. 路径生成（手动拼接）
```typescript
// 手动查询订单信息
const orderResponse = await fetch(`/api/orders/${orderId}`)
const order = orderResponse.json().order

// 手动提取信息
const customerName = order.projects?.customers?.short_name || ...
const projectName = order.projects?.name || ...

// 手动拼接路径
const filePath = `${customerName.replace(/[^a-zA-Z0-9-]/g, '_')}/${projectName.replace(/[^a-zA-Z0-9-]/g, '_')}/orders/${orderNumber}/payment_receipts/${fileName}`
```

**问题**：
- ⚠️ 代码重复（路径清理逻辑）
- ⚠️ 不统一（没用 generateFilePathFromDB）
- ⚠️ 容易出错

---

### 2. 文件保存（直接插入）
```typescript
// 直接插入，不检查重复
const { data: fileRecord, error: fileError } = await supabase
  .from('files')
  .insert({
    name: file.name,
    path: filePath,
    size: file.size,
    type: file.type,
    scope: 'order',
    ref_id: orderId,
    document_type: 'payment_receipt',
    uploaded_by: user?.id,
    tags: paymentId ? [`payment:${paymentId}`] : []
  })
  .select()
  .single()
```

**问题**：
- ⚠️ 可能重复上传同一文件
- ⚠️ 没有更新逻辑
- ⚠️ 标签单一

---

## 🎯 **改进建议**

### 建议 1: 使用 generateFilePathFromDB（⭐ 推荐）
```typescript
// 修改 app/api/orders/[id]/receipts/upload/route.ts

// 替换手动路径生成
const { path: filePath, error: pathError } = await generateFilePathFromDB({
  scope: 'order',
  refId: orderId,
  category: 'payment_receipt',
  fileName: fileName,
  supabase: supabase
})

if (pathError || !filePath) {
  throw new Error('Failed to generate file path')
}
```

**优势**：
- ✅ 统一路径生成逻辑
- ✅ 自动处理特殊字符
- ✅ 代码简洁
- ✅ 易于维护

---

### 建议 2: 添加文件去重
```typescript
// 先检查文件是否已存在
const { data: existingFile } = await supabase
  .from('files')
  .select('id')
  .eq('path', filePath)
  .maybeSingle()

if (existingFile) {
  // 更新现有记录（替换文件）
  await supabase
    .from('files')
    .update({
      name: file.name,
      size: file.size,
      type: file.type,
      uploaded_by: user?.id,
      updated_at: new Date().toISOString()
    })
    .eq('id', existingFile.id)
    
  uploadedFileIds.push(existingFile.id)
} else {
  // 插入新记录
  const { data: fileRecord } = await supabase
    .from('files')
    .insert({ ... })
    .select()
    .single()
    
  uploadedFileIds.push(fileRecord.id)
}
```

**优势**：
- ✅ 避免重复文件
- ✅ 支持文件替换
- ✅ 保持数据整洁

---

### 建议 3: 丰富标签
```typescript
tags: [
  'receipt',                    // 类型：凭证
  'payment',                    // 业务：收款
  payment.payment_type,         // 收款类型：deposit/progress/final
  file.type.split('/')[0],      // 文件格式：image/application
  `order:${orderId}`,           // 关联订单
  `payment:${paymentId}`        // 关联收款记录
]

// 示例：['receipt', 'payment', 'deposit', 'image', 'order:xxx', 'payment:yyy']
```

**优势**：
- ✅ 多维度筛选
- ✅ 快速定位文件
- ✅ 数据分析

---

### 建议 4: 添加文件验证
```typescript
// 在上传前验证文件 MD5
import crypto from 'crypto'

const md5 = crypto.createHash('md5').update(fileBuffer).digest('hex')

// 检查是否已有相同内容的文件
const { data: duplicateFile } = await supabase
  .from('files')
  .select('id, path')
  .eq('md5', md5)
  .maybeSingle()

if (duplicateFile) {
  console.log('⚠️ 文件已存在，使用现有文件:', duplicateFile.path)
  return duplicateFile.id  // 复用已有文件
}
```

**优势**：
- ✅ 节省存储空间
- ✅ 防止重复上传
- ✅ 提升性能

---

## 📊 **实施优先级**

| 优先级 | 改进项 | 工作量 | 收益 |
|--------|--------|--------|------|
| ⭐⭐⭐ | 使用 generateFilePathFromDB | 15分钟 | 高 |
| ⭐⭐ | 添加文件去重 | 20分钟 | 中 |
| ⭐ | 丰富标签 | 10分钟 | 中 |
| 可选 | MD5 验证 | 30分钟 | 低 |

---

## 🚀 **实施步骤**

### Step 1: 修改路径生成（15分钟）
1. 编辑 `app/api/orders/[id]/receipts/upload/route.ts`
2. 替换手动路径拼接为 `generateFilePathFromDB()`
3. 测试路径生成

### Step 2: 添加去重逻辑（20分钟）
1. 上传前检查文件是否存在
2. 存在则更新，不存在则插入
3. 测试重复上传

### Step 3: 优化标签（10分钟）
1. 扩展 tags 数组
2. 添加多个维度的标签
3. 测试文件筛选

**总耗时**: 约 45 分钟

---

## 💡 **参考代码位置**

- **报价单 PDF**: `app/api/quotations/[id]/download/route.ts`（第 93-202 行）
- **路径生成函数**: `lib/utils/file-paths.ts`
- **收款凭证上传**: `app/api/orders/[id]/receipts/upload/route.ts`

---

## ✅ **总结**

报价单 PDF 的实现更加**健壮和完善**，主要体现在：

1. **统一路径生成** - 使用 generateFilePathFromDB
2. **文件去重** - 避免重复
3. **丰富标签** - 便于筛选
4. **错误处理** - 非阻塞式

建议**优先实施 Step 1**（使用 generateFilePathFromDB），这是最重要的改进！
