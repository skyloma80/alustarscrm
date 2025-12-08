# 采购订单状态修复文档

## 问题

采购订单状态更新失败，违反数据库约束：
```
Error: new row for relation "purchase_orders" violates check constraint "purchase_orders_status_check"
```

## 根本原因

**数据库约束**和**前端/API代码**的状态值不一致：

### 数据库约束（小写）
```sql
CHECK (status IN ('draft', 'sent', 'confirmed', 'received', 'cancelled'))
```

### API 修复前（大写 + 多余状态）
```typescript
const validStatuses = [
  'Draft',      // ❌ 大写
  'Sent',       // ❌ 大写
  'Confirmed',  // ❌ 大写
  'Processing', // ❌ 数据库没有
  'Shipped',    // ❌ 数据库没有
  'Delivered',  // ❌ 数据库没有
  'Completed',  // ❌ 数据库没有
  'Cancelled'   // ❌ 大写
];
```

## 修复方案

### 1. API 层修复

**文件**: `app/api/purchase-orders/[id]/status/route.ts`

```typescript
// ✅ 修复后：使用小写，移除不支持的状态
const validStatuses = [
  'draft',      // 草稿
  'sent',       // 已发送
  'confirmed',  // 已确认
  'received',   // 已收货
  'cancelled'   // 已取消
];

// ✅ 确保小写
status: status.toLowerCase()
```

### 2. 前端修复

**文件**: `app/purchase-orders/[id]/page.tsx`

#### 修复前
```typescript
const statusColors: Record<string, string> = {
  Draft: "...",
  Sent: "...",
  // ...
  Processing: "...",  // ❌ 不支持
  Shipped: "...",     // ❌ 不支持
  Delivered: "...",   // ❌ 不支持
  Completed: "...",   // ❌ 不支持
}
```

#### 修复后
```typescript
const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-800 ...",
  sent: "bg-blue-100 text-blue-800 ...",
  confirmed: "bg-green-100 text-green-800 ...",
  received: "bg-cyan-100 text-cyan-800 ...",
  cancelled: "bg-red-100 text-red-800 ...",
}

const statusLabels: Record<string, string> = {
  draft: "草稿",
  sent: "已发送",
  confirmed: "已确认",
  received: "已收货",
  cancelled: "已取消",
}
```

### 3. 状态选择器修复

```tsx
<SelectContent>
  <SelectItem value="draft">草稿</SelectItem>
  <SelectItem value="sent">已发送</SelectItem>
  <SelectItem value="confirmed">已确认</SelectItem>
  <SelectItem value="received">已收货</SelectItem>
  <SelectItem value="cancelled">已取消</SelectItem>
</SelectContent>
```

## 支持的状态

| 状态 | 说明 | 颜色 |
|------|------|------|
| `draft` | 草稿 | 灰色 |
| `sent` | 已发送给供应商 | 蓝色 |
| `confirmed` | 供应商已确认 | 绿色 |
| `received` | 已收货 | 青色 |
| `cancelled` | 已取消 | 红色 |

## 状态流转

```
draft → sent → confirmed → received
  ↓
cancelled (任何状态都可以取消)
```

## 数据迁移

**现有数据**：如果数据库中已有大写状态值，需要运行迁移：

```sql
-- 将现有的大写状态转为小写
UPDATE purchase_orders 
SET status = LOWER(status)
WHERE status IN ('Draft', 'Sent', 'Confirmed', 'Received', 'Cancelled');

-- 处理不支持的状态
UPDATE purchase_orders 
SET status = 'confirmed' 
WHERE status IN ('Processing', 'Shipped', 'Delivered', 'Completed');
```

## 测试验证

### 1. 创建采购订单
- ✅ 状态应为 `draft`（小写）

### 2. 更新状态
```bash
# 测试 API
curl -X PATCH http://localhost:3001/api/purchase-orders/{id}/status \
  -H "Content-Type: application/json" \
  -d '{"status": "sent"}'
```

### 3. 前端验证
- 状态选择器只显示5个选项
- 状态 Badge 正确显示中文标签
- 编辑/删除按钮在 draft 状态可用

## 修复的文件

1. `app/api/purchase-orders/[id]/status/route.ts` - API 验证和更新
2. `app/purchase-orders/[id]/page.tsx` - 前端状态显示和选择

## 注意事项

1. **统一小写**：所有状态值必须使用小写
2. **移除不支持的状态**：Processing, Shipped, Delivered, Completed
3. **数据一致性**：确保数据库中没有大写或不支持的状态值

## 相关约束

**数据库**: `supabase/migrations/31_normalize_status_values.sql`

```sql
ALTER TABLE purchase_orders 
ADD CONSTRAINT purchase_orders_status_check 
CHECK (status IN ('draft', 'sent', 'confirmed', 'received', 'cancelled'));
```
