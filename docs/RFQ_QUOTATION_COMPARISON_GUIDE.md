# RFQ 供应商报价比较功能指南

## 概述

本功能允许用户导入供应商报价、查看报价详情并并排比较多个供应商的报价，帮助做出最佳采购决策。

## ✨ 核心功能

### 1. 供应商报价导入
- 📥 **手动导入报价** - 为每个供应商手动输入报价信息
- ✏️ **编辑已有报价** - 修改已导入的报价
- 🔢 **自动计算** - 自动计算产品小计和总价
- 💱 **多币种支持** - 支持不同币种的报价

### 2. 报价比较页面
- 📊 **并排比较** - 在一个页面比较所有供应商的报价
- 🏆 **最佳值高亮** - 自动标记最低价格和最短交货期
- ⭐ **标记优选** - 可以标记偏好的供应商
- 📈 **详细对比** - 包含总价、交货期、付款条件、运输条款等

### 3. RFQ详情页增强
- 📤 **导入按钮** - 每个供应商都有导入报价的按钮
- 📊 **比价入口** - 如有报价则显示"Compare Quotations"按钮
- 🔄 **实时更新** - 导入后自动更新RFQ状态

## 📋 数据库结构

### 报价数据格式 (quotation JSONB)

```json
{
  "total_price": 14900.00,
  "currency": "USD",
  "lead_time_days": 20,
  "payment_terms": "Net 45",
  "shipping_terms": "CIF Los Angeles",
  "incoterm": "CIF",
  "port_of_loading": "Shanghai",
  "port_of_destination": "Los Angeles",
  "validity_days": 30,
  "items": [
    {
      "product_name": "Aluminum Rod",
      "sku": "ALU-ROD-001",
      "quantity": 5000,
      "unit": "pcs",
      "unit_price": 2.45,
      "total_price": 12250.00,
      "lead_time_days": 15,
      "notes": "Premium quality"
    }
  ],
  "additional_costs": [
    {
      "type": "Packaging",
      "amount": 500.00,
      "description": "Special packaging"
    }
  ],
  "notes": "Bulk discount applied",
  "contact_person": "John Doe",
  "contact_email": "john@supplier.com",
  "contact_phone": "+1-234-567-8900"
}
```

### 数据库函数

#### `rfq_has_quotations(rfq_id)`
检查RFQ是否有供应商报价

#### `get_lowest_quotation(rfq_id)`
获取RFQ的最低报价供应商

#### `get_rfq_quotation_stats(rfq_id)`
获取RFQ的所有报价统计（平均价、最低价、最高价等）

## 🚀 使用流程

### 完整工作流

```
1. 创建RFQ并发送给供应商
   ↓
2. 供应商通过邮件回复报价
   ↓
3. 在RFQ详情页点击"Import Quote"按钮
   ↓
4. 在对话框中输入供应商报价信息
   ↓
5. 保存后RFQ状态自动更新为"Responded"
   ↓
6. 点击"Compare Quotations"查看比价页面
   ↓
7. 分析比较结果，标记优选供应商
   ↓
8. 选择供应商并创建采购订单
```

### 导入供应商报价

1. **进入RFQ详情页**
   - 访问 `/rfqs/[id]`

2. **找到供应商记录**
   - 在"Suppliers"表格中找到目标供应商

3. **点击导入按钮**
   - 点击"Import Quote"按钮打开导入对话框

4. **填写报价信息**
   - **基本信息**：币种、交货期、报价有效期
   - **付款和运输**：付款条件、运输条款
   - **产品明细**：每个产品的单价、数量（系统会自动计算小计）
   - **备注**：额外说明

5. **保存报价**
   - 点击"Save Quotation"
   - 系统自动更新供应商回复状态

### 查看比价

1. **从RFQ详情页进入**
   - 如果有至少一个供应商报价，会显示"Compare Quotations"按钮
   - 点击按钮进入比价页面

2. **比价页面功能**
   - **总价对比** - 最低价会以绿色高亮显示
   - **交货期对比** - 最短交货期会高亮显示
   - **付款条件** - 查看不同供应商的付款要求
   - **运输条款** - 比较运输成本和条件
   - **产品明细** - 查看每个产品的单价对比

3. **标记优选供应商**
   - 点击供应商名称旁的星标按钮
   - 可以标记多个供应商

4. **选择供应商并创建PO**
   - 点击"Select Supplier & Create PO"按钮
   - （待实现）自动创建采购订单

## 📁 文件结构

```
WedoCRM/
├── app/
│   ├── rfqs/
│   │   └── [id]/
│   │       ├── page.tsx              # RFQ详情页（已增强）
│   │       └── comparison/
│   │           └── page.tsx          # 比价页面（新）
│   └── api/
│       └── rfqs/
│           └── [id]/
│               └── quotations/
│                   └── route.ts      # 报价API（新）
├── components/
│   └── rfq/
│       └── quotation-import-dialog.tsx  # 报价导入对话框（新）
├── lib/
│   └── types/
│       └── rfq.ts                    # 类型定义（已扩展）
├── supabase/
│   └── migrations/
│       └── 013_rfq_quotation_structure.sql  # 数据库迁移（新）
└── docs/
    └── RFQ_QUOTATION_COMPARISON_GUIDE.md    # 本文档
```

## 🎯 API 端点

### POST `/api/rfqs/[id]/quotations`
保存或更新供应商报价

**请求体**：
```json
{
  "supplier_record_id": "uuid",
  "quotation": { /* quotation object */ }
}
```

**响应**：
- `200` - 报价保存成功
- `400` - 请求参数错误
- `500` - 服务器错误

### GET `/api/rfqs/[id]/quotations`
获取RFQ的所有报价

**响应**：
```json
{
  "rfq": { /* RFQ object */ },
  "suppliers": [
    {
      "supplier": { /* supplier object */ },
      "record": { /* supplier record */ },
      "quotation": { /* quotation object */ }
    }
  ]
}
```

### DELETE `/api/rfqs/[id]/quotations?supplier_record_id=uuid`
删除供应商报价

## 🎨 UI/UX 特性

### 报价导入对话框
- ✅ 响应式设计，支持移动端
- ✅ 自动计算产品小计和总价
- ✅ 预填充RFQ中的产品信息
- ✅ 表单验证
- ✅ 深色模式支持

### 比价页面
- ✅ 横向滚动表格，支持多个供应商
- ✅ 最佳值自动高亮（绿色背景）
- ✅ 趋势图标（↓表示最低值）
- ✅ 优选供应商星标功能
- ✅ 空状态处理（无报价时）

## 🔍 比价指标

| 指标 | 说明 | 高亮规则 |
|------|------|---------|
| Total Price | 总价 | 最低价高亮 |
| Lead Time | 交货期 | 最短时间高亮 |
| Payment Terms | 付款条件 | 无高亮 |
| Shipping Terms | 运输条款 | 无高亮 |
| Unit Price | 单价（每个产品） | 最低单价高亮 |

## ⚙️ 配置说明

### 运行数据库迁移

```bash
# 使用 Supabase CLI
npx supabase db push

# 或者在 Supabase Dashboard 中手动运行
# 文件: supabase/migrations/013_rfq_quotation_structure.sql
```

### 必需的依赖

所有UI组件已存在于项目中：
- `@/components/ui/dialog`
- `@/components/ui/button`
- `@/components/ui/input`
- `@/components/ui/label`
- `@/components/ui/textarea`
- `@/components/ui/select`
- `@/components/ui/table`
- `@/components/ui/badge`

## 🔐 权限和安全

- 所有API端点使用Supabase认证
- RLS策略确保数据安全
- 只有认证用户可以访问和修改报价

## 📊 数据分析

### 可用的统计函数

```sql
-- 检查是否有报价
SELECT rfq_has_quotations('rfq-id');

-- 获取最低报价
SELECT * FROM get_lowest_quotation('rfq-id');

-- 获取报价统计
SELECT * FROM get_rfq_quotation_stats('rfq-id');
```

## 🐛 故障排除

### 无法保存报价
- ✅ 确认已运行数据库迁移
- ✅ 检查供应商记录是否存在
- ✅ 验证报价数据格式是否正确

### 比价页面为空
- ✅ 确认至少有一个供应商已提交报价
- ✅ 检查`reply_status`是否为'Replied'
- ✅ 验证`quotation`字段不为空

### "Compare Quotations"按钮不显示
- ✅ 确认至少一个供应商有报价且`reply_status='Replied'`
- ✅ 刷新页面重新加载数据

## 🚀 未来增强功能

1. **Excel导入** - 批量导入供应商报价
2. **邮件解析** - 自动从邮件中提取报价信息
3. **报价历史** - 查看供应商历史报价趋势
4. **价格预警** - 当报价超出预算时发出提醒
5. **自动选择** - 基于规则自动推荐最佳供应商
6. **PDF导出** - 导出比价报告
7. **图表分析** - 可视化报价对比
8. **供应商评分** - 综合价格、交货期等因素评分

## 💡 最佳实践

1. **及时导入** - 收到供应商报价后尽快导入系统
2. **完整信息** - 尽量填写完整的报价信息以便准确比较
3. **备注说明** - 在备注中记录特殊条件或要求
4. **多次比较** - 在不同时间点比较价格趋势
5. **验证数据** - 导入前核对报价数据的准确性

## 📞 支持

如遇问题请查看：
- [RFQ功能快速启动](./RFQ_QUICK_START.md)
- [RFQ完整功能指南](./RFQ_FEATURE_GUIDE.md)
- [数据库Schema](../supabase/migrations/)

---

**最后更新**: 2024年11月
**版本**: 1.0
