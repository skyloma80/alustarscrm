# 收款凭证上传改进 - 完成总结

## 🎯 **改进目标**

修复路径错误，实现与报价单 PDF 相同的完善实现。

---

## ✅ **完成的改进**

### 1. 修复路径生成函数（⭐ 关键）

**文件**: `lib/utils/file-paths.ts`

**问题**: `generateFilePathFromDB` 的 `order` case 查询的是 `purchase_orders`（采购订单），而收款凭证需要查询 `orders`（销售订单）。

**修复**:
```typescript
case 'order': {
  // 先尝试查询销售订单 (orders)
  const { data: salesOrder } = await supabase
    .from('orders')
    .select('order_number, project_id, projects(name, customers(name, short_name))')
    .eq('id', refId)
    .single()
  
  if (salesOrder) {
    refName = salesOrder.order_number
    // 提取客户、项目信息
  } else {
    // 如果不是销售订单，尝试查询采购订单
    const { data: purchaseOrder } = await supabase
      .from('purchase_orders')
      .select('...')
      .eq('id', refId)
      .single()
    // ...
  }
}
```

**优势**:
- ✅ 同时支持销售订单和采购订单
- ✅ 自动识别订单类型
- ✅ 路径生成正确

---

### 2. 统一路径生成（⭐ 核心改进）

**文件**: `app/api/orders/[id]/receipts/upload/route.ts`

**修改前（手动拼接）**:
```typescript
// 手动查询订单信息
const { data: order } = await supabase
  .from('orders')
  .select(`id, order_number, project_id, projects(...)`)
  .eq('id', orderId)
  .single()

// 手动提取信息
const customerName = order.projects?.customers?.short_name || ...
const projectName = order.projects?.name || ...

// 手动清理和拼接路径
const filePath = `${customerName.replace(/[^a-zA-Z0-9-]/g, '_')}/${projectName.replace(/[^a-zA-Z0-9-]/g, '_')}/orders/${orderNumber}/payment_receipts/${fileName}`
```

**修改后（统一函数）**:
```typescript
import { generateFilePathFromDB } from '@/lib/utils/file-paths'

// 使用统一的路径生成函数
const { path: filePath, error: pathError } = await generateFilePathFromDB({
  scope: 'order',
  refId: orderId,
  category: 'payment_receipt',
  fileName: fileName,
  supabase: supabase
})
```

**优势**:
- ✅ 代码简洁（从 10 行减少到 6 行）
- ✅ 逻辑统一（与报价单 PDF 相同）
- ✅ 自动处理特殊字符
- ✅ 错误处理完善
- ✅ 易于维护

---

### 3. 添加文件去重（⭐ 重要）

**修改前**:
```typescript
// 直接插入，可能重复
const { data: fileRecord } = await supabase
  .from('files')
  .insert({ ... })
  .select()
  .single()
```

**修改后**:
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
    .update({ name, size, type, tags, uploaded_by })
    .eq('id', existingFile.id)
  fileId = existingFile.id
} else {
  // 插入新记录
  const { data: fileRecord } = await supabase
    .from('files')
    .insert({ ... })
  fileId = fileRecord.id
}
```

**优势**:
- ✅ 避免重复文件记录
- ✅ 支持文件替换
- ✅ 保持数据整洁
- ✅ Storage 使用 `upsert: true`

---

### 4. 优化标签分类（⭐ 便于筛选）

**修改前**:
```typescript
tags: paymentId ? [`payment:${paymentId}`] : []
```

**修改后**:
```typescript
tags: [
  'receipt',                      // 文档类型
  'payment',                      // 业务类型
  file.type.split('/')[0],        // 文件格式（image/application）
  `order:${orderId}`,             // 关联订单
  ...(paymentId ? [`payment:${paymentId}`] : [])  // 关联收款记录
]

// 示例: ['receipt', 'payment', 'image', 'order:xxx-123', 'payment:yyy-456']
```

**优势**:
- ✅ 多维度筛选
- ✅ 按类型查找（receipt）
- ✅ 按业务查找（payment）
- ✅ 按格式查找（image/application）
- ✅ 按订单查找（order:xxx）

---

### 5. 改进日志输出

**新增日志**:
```typescript
console.log('📁 开始处理文件上传，共', files.length, '个文件')
console.log('📋 生成文件路径...', { orderId, fileName })
console.log('📤 上传文件到:', filePath)
console.log('✅ 文件上传成功:', uploadData.path)
console.log('📝 更新现有文件记录:', existingFile.id)  // 或 '创建新文件记录'
console.log('✅ 文件处理完成:', fileId)
```

**优势**:
- ✅ 便于调试
- ✅ 追踪处理流程
- ✅ 快速定位问题

---

## 📊 **改进前后对比**

| 特性 | 改进前 | 改进后 |
|------|--------|--------|
| **路径生成** | ❌ 手动查询+拼接（10+行） | ✅ 统一函数（6行） |
| **路径正确性** | ❌ 查询采购订单（错误） | ✅ 查询销售订单（正确） |
| **文件去重** | ❌ 直接插入，可能重复 | ✅ 检查+更新/插入 |
| **标签分类** | ❌ 单一标签 | ✅ 多维度标签 |
| **代码量** | 多 | 少 |
| **可维护性** | 低 | 高 |
| **错误处理** | 基础 | 完善 |

---

## 🎯 **生成的路径示例**

### 正确的路径
```
{客户简称}/{项目名}/orders/{订单号}/payment_receipts/{文件名}

实际示例:
ABC-Corp/Project-Alpha/orders/ORD-2025-00001/payment_receipts/receipt-1733305123456-payment.jpg
```

### 路径清理规则
- 移除中文字符
- 替换空格为下划线
- 移除特殊字符
- 只保留：字母、数字、下划线、连字符、点

---

## 🧪 **测试步骤**

### 1. 测试路径生成
```
1. 访问订单详情页
2. 点击"记录收款"
3. 上传凭证文件
4. 查看控制台日志：
   📁 开始处理文件上传，共 1 个文件
   📋 生成文件路径... { orderId: 'xxx', fileName: 'receipt-xxx.jpg' }
   📤 上传文件到: ABC-Corp/Project-Alpha/orders/ORD-2025-00001/payment_receipts/receipt-xxx.jpg
   ✅ 文件上传成功: ABC-Corp/Project-Alpha/orders/ORD-2025-00001/payment_receipts/receipt-xxx.jpg
   📝 创建新文件记录
   ✅ 文件处理完成: file-id-xxx
```

### 2. 测试文件去重
```
1. 上传同一文件两次
2. 第二次应该看到日志：
   📝 更新现有文件记录: file-id-xxx
3. 检查 files 表，应该只有一条记录
```

### 3. 测试网盘跳转
```
1. 点击凭证 Badge
2. 打开网盘对应目录
3. 路径应该是正确的订单目录
4. 显示该订单的所有凭证
```

### 4. 测试标签筛选
```
1. 在文件管理页面
2. 按标签筛选：receipt, payment, image
3. 应该能正确筛选出凭证文件
```

---

## 📁 **修改的文件**

1. ✅ `lib/utils/file-paths.ts`
   - 修复 order case，支持销售订单和采购订单

2. ✅ `app/api/orders/[id]/receipts/upload/route.ts`
   - 添加 generateFilePathFromDB 导入
   - 替换手动路径生成为统一函数
   - 添加文件去重逻辑
   - 优化标签分类
   - 改进日志输出

---

## 🎉 **改进完成！**

现在收款凭证的实现与报价单 PDF 完全一致：

- ✅ 统一的路径生成
- ✅ 完善的去重逻辑
- ✅ 丰富的标签分类
- ✅ 详细的日志输出
- ✅ 正确的路径结构

**刷新页面测试吧！** 🚀

---

## 💡 **使用建议**

1. **上传凭证**：在收款记录中上传，会自动保存到订单目录
2. **查看凭证**：点击凭证 Badge，跳转到网盘对应目录
3. **管理凭证**：在文件管理页面，按标签筛选和管理
4. **替换凭证**：重新上传同名文件会自动更新

---

## 🔍 **故障排除**

如果路径还是不对，检查：
1. 控制台日志中的路径是否正确
2. `files` 表中的 `path` 字段
3. Supabase Storage 中的实际文件路径
4. 订单是否有正确的客户和项目信息

如有问题，查看控制台日志中的 ❌ 标记！
