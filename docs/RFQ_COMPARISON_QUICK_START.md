# RFQ报价比较功能 - 快速开始 ⚡

## 5分钟快速上手

### ✅ 前置条件检查

- [ ] Node.js 和 npm 已安装
- [ ] Supabase CLI 已安装（可选，用于数据库迁移）
- [ ] 项目依赖已安装 (`npm install`)
- [ ] Supabase 数据库已配置

### 🚀 3步开始使用

#### Step 1: 运行数据库迁移（1分钟）

**选项A：使用 Supabase CLI（推荐）**
```bash
npx supabase db push
```

**选项B：在 Supabase Dashboard 手动执行**
1. 打开 Supabase Dashboard
2. 进入 SQL Editor
3. 复制 `supabase/migrations/013_rfq_quotation_structure.sql` 的内容
4. 点击 Run 执行

#### Step 2: 启动开发服务器（30秒）
```bash
npm run dev
```

访问: `http://localhost:3000`

#### Step 3: 测试功能（3分钟）

1. **创建或打开一个RFQ**
   - 访问 `/rfqs`
   - 选择一个已有的RFQ或创建新的

2. **导入供应商报价**
   - 在RFQ详情页找到供应商列表
   - 点击"Import Quote"按钮
   - 填写报价信息并保存

3. **查看报价比较**
   - 点击"Compare Quotations"按钮
   - 查看并排比价结果
   - 标记优选供应商

🎉 **完成！** 现在你可以使用完整的报价比较功能了。

---

## 📋 详细步骤

### 1️⃣ 准备环境

#### 安装依赖（如未安装）
```bash
npm install
```

#### 验证Supabase连接
确保 `.env.local` 包含正确的配置：
```
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 2️⃣ 数据库设置

#### 运行迁移
```bash
npx supabase db push
```

#### 验证迁移成功
在 Supabase Dashboard 的 Database > Functions 中应该能看到：
- `rfq_has_quotations`
- `get_lowest_quotation`
- `get_rfq_quotation_stats`

### 3️⃣ 使用测试数据（可选）

#### 准备测试数据
1. 打开 `supabase/seeds/rfq_quotation_test_data.sql`
2. 替换所有 `your-xxx-id` 为实际的ID
3. 在 Supabase SQL Editor 中运行

#### 验证测试数据
```sql
SELECT * FROM rfq_records WHERE id = 'test-rfq-001';
SELECT * FROM rfq_supplier_records WHERE rfq_id = 'test-rfq-001';
```

### 4️⃣ 功能验证清单

完成以下测试以确保功能正常：

#### 基本功能
- [ ] 打开RFQ详情页
- [ ] 看到"Import Quote"按钮
- [ ] 点击按钮打开导入对话框
- [ ] 成功保存一个报价
- [ ] 看到"Compare Quotations"按钮

#### 报价导入
- [ ] 填写币种、交货期
- [ ] 修改产品单价
- [ ] 验证总价自动计算
- [ ] 添加备注信息
- [ ] 保存成功并关闭对话框

#### 报价比较
- [ ] 进入比价页面
- [ ] 看到所有供应商的报价
- [ ] 最低价格以绿色高亮
- [ ] 可以标记优选供应商
- [ ] 产品明细正确显示

#### 编辑功能
- [ ] 点击"Edit Quote"按钮
- [ ] 修改现有报价
- [ ] 保存后更新成功

---

## 🎯 使用场景示例

### 场景1：基本报价导入

```
情境：收到供应商A的邮件报价

步骤：
1. 打开RFQ详情页
2. 找到供应商A，点击"Import Quote"
3. 填写：
   - 总价: $14,900
   - 币种: USD
   - 交货期: 20天
   - 付款条件: Net 45
   - 运输条款: CIF Los Angeles
4. 填写产品明细：
   - Aluminum Rod: $2.45/pc × 5000 = $12,250
   - Aluminum Plate: $5.30/sheet × 500 = $2,650
5. 点击"Save Quotation"

结果：✅ 报价已保存，RFQ状态自动更新为"Responded"
```

### 场景2：多供应商比价

```
情境：收到3家供应商报价，需要比较选择

步骤：
1. 依次导入3家供应商的报价
2. 点击"Compare Quotations"
3. 查看比价表：
   - 供应商B价格最低（绿色高亮）
   - 供应商C交货期最短（绿色高亮）
4. 标记供应商B为优选（点击星标）
5. 团队讨论决定选择供应商B
6. 点击"Select Supplier & Create PO"

结果：✅ 选定最佳供应商，准备创建采购订单
```

### 场景3：编辑报价

```
情境：供应商提供了新的报价，需要更新

步骤：
1. 打开RFQ详情页
2. 找到该供应商，点击"Edit Quote"
3. 修改价格和条件
4. 保存更新

结果：✅ 报价已更新，可重新比较
```

---

## 🎨 界面导览

### RFQ详情页
```
┌─────────────────────────────────────────┐
│ RFQ-2024-11-001              [Edit] [X] │
│ Status: Responded                        │
├─────────────────────────────────────────┤
│ Basic Information                        │
│ Project: ABC Project                     │
│ Customer: XYZ Corp                       │
│ Issue Date: Nov 11, 2024                 │
├─────────────────────────────────────────┤
│ Requested Items                          │
│ • Aluminum Rod (5000 pcs)               │
│ • Aluminum Plate (500 sheets)           │
├─────────────────────────────────────────┤
│ Suppliers (3)                            │
│                                          │
│ [Compare Quotations] 👈 点击这里       │
│                                          │
│ Supplier Alpha    [Edit Quote]          │
│ Supplier Bravo    [Edit Quote]          │
│ Supplier Charlie  [Import Quote] 👈 新   │
└─────────────────────────────────────────┘
```

### 导入对话框
```
┌─────────────────────────────────────────┐
│ Import Quotation - Supplier Alpha       │
├─────────────────────────────────────────┤
│ Currency: [USD]  Lead Time: [20] days  │
│ Payment: [Net 45] Shipping: [CIF LA]   │
├─────────────────────────────────────────┤
│ Quoted Items                             │
│ ┌───────────────────────────────────┐  │
│ │ Aluminum Rod                      │  │
│ │ Quantity: [5000] Unit: [pcs]     │  │
│ │ Unit Price: [2.45] Total: 12250  │  │
│ │ Notes: [Best price]              │  │
│ └───────────────────────────────────┘  │
│ ┌───────────────────────────────────┐  │
│ │ Aluminum Plate                    │  │
│ │ ...                               │  │
│ └───────────────────────────────────┘  │
├─────────────────────────────────────────┤
│ Total Price: USD 14,900.00              │
│                     [Cancel] [Save]     │
└─────────────────────────────────────────┘
```

### 比价页面
```
┌──────────────────────────────────────────┐
│ Compare RFQ Replies                      │
│ RFQ-2024-11-001                          │
├──────────────────────────────────────────┤
│        │ Supplier A│ Supplier B│Supplier C│
│ Price  │ $15,250  │ $14,900 ✓│ $15,500  │
│ Lead   │ 15 days  │ 20 days  │ 12 days ✓│
│ Payment│ Net 30   │ Net 45   │ Net 30   │
│ ────────────────────────────────────────│
│ Items                                    │
│ Rod    │ $2.50    │ $2.45 ✓  │ $2.55    │
│ Plate  │ $5.50    │ $5.30 ✓  │ $5.50    │
├──────────────────────────────────────────┤
│           [Select Supplier & Create PO]  │
└──────────────────────────────────────────┘
```

---

## 💡 使用技巧

### 快速导入
- 使用Tab键在表单字段间快速切换
- 单价输入后按Tab，总价自动计算

### 高效比较
- 绿色高亮自动标记最佳值
- 使用星标记录备选方案

### 团队协作
- 在备注中记录重要信息
- 使用优选标记标识推荐方案

### 数据准确
- 导入前核对邮件中的报价
- 保存后立即验证数据

---

## 🔧 故障排除

### 问题：看不到"Import Quote"按钮
✅ **解决**：确保已运行数据库迁移

### 问题："Compare Quotations"按钮不显示
✅ **解决**：至少需要一个供应商已提交报价（reply_status='Replied'）

### 问题：保存报价失败
✅ **检查**：
1. 确认数据库连接正常
2. 验证供应商记录存在
3. 查看浏览器控制台错误信息

### 问题：总价计算不正确
✅ **解决**：刷新页面重新计算，或检查输入的数字格式

---

## 📞 需要帮助？

### 文档资源
- [完整功能指南](./RFQ_QUOTATION_COMPARISON_GUIDE.md)
- [实施说明](./RFQ_COMPARISON_IMPLEMENTATION.md)
- [RFQ功能概述](./RFQ_QUICK_START.md)

### 常见问题
查看文档中的"故障排除"部分

### 技术支持
如遇问题请提供：
- 错误截图
- 浏览器控制台日志
- 操作步骤描述

---

## ✨ 下一步

掌握基础功能后，可以探索：
- [ ] 批量导入多个供应商报价
- [ ] 生成报价比较PDF报告
- [ ] 设置报价提醒和截止日期
- [ ] 分析供应商历史报价趋势

**祝使用愉快！** 🎉

---

最后更新: 2024年11月  
版本: v1.0
