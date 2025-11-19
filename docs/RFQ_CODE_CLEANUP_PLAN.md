# RFQ代码清理计划

## 🎯 目标
删除所有旧表的代码，统一使用新RFQ系统

## 📋 表名映射

| 旧表名 | 新表名 | 说明 |
|-------|--------|------|
| `rfq_records` | `rfqs` | RFQ主表 |
| `rfq_supplier_records` | `rfq_suppliers` | RFQ发送供应商记录 |

## 🔍 需要修复的文件清单

### API文件（9个）
1. ✅ `/api/rfqs/[id]/save-selections/route.ts` - 已修复
2. ✅ `/api/rfqs/[id]/analyze-quotations/route.ts` - 已修复
3. ⚠️ `/api/rfqs/route.ts` - 需修复（9处）
4. ⚠️ `/api/rfqs/[id]/route.ts` - 需修复（10处）
5. ⚠️ `/api/rfqs/[id]/quotations/route.ts` - 需修复（10处）
6. ⚠️ `/api/rfqs/[id]/generate-purchase-orders/route.ts` - 需修复（4处）
7. ⚠️ `/api/rfqs/[id]/generate-procurement-plan/route.ts` - 需修复（5处）
8. ⚠️ `/api/rfqs/[id]/cost-budget/route.ts` - 需修复（1处）

### 页面文件（4个）
1. ⚠️ `/app/rfqs/page.tsx` - 需修复（1处）
2. ⚠️ `/app/rfqs/[id]/page.tsx` - 需修复（5处）
3. ⚠️ `/app/rfqs/[id]/comparison/page.tsx` - 需修复（1处）
4. ⚠️ `/app/projects/[id]/_components/rfqs-tab.tsx` - 需修复（4处）
5. ⚠️ `/app/rfqs/[id]/quotations/new/page.tsx` - 需修复
6. ⚠️ `/app/rfqs/[id]/quotations/ai-extract/page.tsx` - 需修复

### 种子数据文件
⚠️ 需要检查是否有旧表的测试数据

## 🔄 自动替换规则

### 1. 表名替换
```typescript
// 替换 1
.from('rfq_records') → .from('rfqs')

// 替换 2
.from('rfq_supplier_records') → .from('rfq_suppliers')
```

### 2. 字段名调整

#### rfqs 表（对比 rfq_records）
```typescript
// 新增字段
title                    // 新增
description              // 新增
customer_id              // 新增
payment_terms            // 新增
expected_delivery_date   // 新增
created_by               // 新增
updated_at               // 新增

// 删除的字段
items                    // 移到 rfq_items 表
documents                // 不再需要
port_of_loading          // 移到 notes
port_of_destination      // 移到 notes
response_deadline        // 移到 notes
required_by_date         // 移到 expected_delivery_date
special_instructions     // 移到 description
attachments              // 不再需要
sent_by                  // 改为 created_by
sent_at                  // 由 rfq_suppliers 表记录
```

#### rfq_suppliers 表（对比 rfq_supplier_records）
```typescript
// 新字段名
sent_to_email            // 新增
send_status              // 替代 send_status（值不同）
reply_status             // 替代 reply_status（值不同）
replied_at               // 新增
created_at               // 新增
updated_at               // 新增

// 状态值变化
send_status: 'Pending' → 'pending'
send_status: 'Sent' → 'sent'
send_status: 'Failed' → 'failed'

reply_status: 'Pending' → 'pending'
reply_status: 'Replied' → 'replied'
reply_status: 'Declined' → 'declined'
```

## 🛠️ 具体修改步骤

### 步骤1：执行数据库迁移
```bash
cd scripts
./migrate-to-new-rfq-system.bat
```

### 步骤2：修改API文件
需要修改的API逻辑：
1. **创建RFQ** (`POST /api/rfqs`)
   - 将 `items` 数据插入 `rfq_items` 表
   - 将供应商关联插入 `rfq_suppliers` 表
   - 调整字段映射

2. **获取RFQ** (`GET /api/rfqs/[id]`)
   - 联查 `rfq_items` 表
   - 联查 `rfq_suppliers` 表
   - 联查 `rfq_quotations` 表

3. **更新RFQ** (`PATCH /api/rfqs/[id]`)
   - 同步更新 `rfq_items` 表
   - 同步更新 `rfq_suppliers` 表

### 步骤3：修改页面组件
1. 更新数据结构接口定义
2. 更新列表/详情页面的数据展示
3. 更新表单提交逻辑

### 步骤4：清理种子数据
删除或更新旧表的测试数据

## 📝 详细修改记录

### rfqs 表数据转换示例
```typescript
// 旧数据结构（rfq_records）
{
  id: "xxx",
  project_id: "xxx",
  rfq_number: "RFQ-2025-001",
  items: [
    { product_name: "产品A", quantity: 100, unit: "PCS" }
  ],
  status: "Draft",
  sent_by: "user_id",
  sent_at: null
}

// 新数据结构（rfqs + rfq_items）
// rfqs 表
{
  id: "xxx",
  project_id: "xxx",
  rfq_number: "RFQ-2025-001",
  title: "产品A采购询价",
  status: "draft",
  created_by: "user_id",
  created_at: "2025-01-01T00:00:00Z"
}

// rfq_items 表
{
  id: "item_xxx",
  rfq_id: "xxx",
  product_name: "产品A",
  quantity: 100,
  unit: "PCS",
  sort_order: 0
}
```

## ✅ 验证清单
修改完成后，需要验证：
- [ ] 创建RFQ功能正常
- [ ] RFQ列表显示正常
- [ ] RFQ详情页面正常
- [ ] 发送RFQ给供应商功能正常
- [ ] 供应商报价功能正常
- [ ] AI分析功能正常
- [ ] 比价页面正常
- [ ] 生成采购订单功能正常
