# 报价成本来源修正说明

> **创建时间**: 2024-11-19  
> **重要性**: 🔴 核心业务流程修正

---

## ❌ 原设计错误

### 错误理解的流程
```
RFQ询价 → 供应商报价 → 采购订单(PO)确认 → 报价给客户
                         ↑
                    错误！PO不在这个阶段
```

**错误假设**:
- 认为采购订单(PO)在给客户报价**之前**就确认了
- 设计了从PO同步成本到项目产品库的触发器

**数据库错误设计**:
```sql
-- ❌ 错误
ALTER TABLE products_projects 
ADD COLUMN purchase_plan_id TEXT,
ADD COLUMN confirmed_cost DECIMAL(15,2);

CREATE TRIGGER trigger_sync_cost_from_purchase
  ON purchase_orders
  WHEN status = 'Confirmed'
  → UPDATE products_projects...
```

---

## ✅ 正确的业务流程

### 真实的外贸报价流程

```
1. RFQ询价
   ↓
2. 供应商报价 (rfq_quotations表) ← [成本价在这里！]
   ↓
3. 比价分析 → 选择最优供应商 → 标记为'selected'
   ↓
4. 对客户报价 (基于供应商报价的成本)
   ↓
5. 客户接受报价
   ↓
6. 创建销售订单 (Sales Order)
   ↓
7. 创建采购订单 (PO) → 向供应商下单 ← [这时才有PO！]
```

**关键认知**:
- 采购订单(PO)是在客户**接受报价之后**才创建的
- 报价时的成本来源应该是**RFQ供应商报价**，而不是PO

---

## 🔧 修正方案

### 1. 数据库设计修正

```sql
-- ✅ 正确
ALTER TABLE products_projects 
ADD COLUMN selected_rfq_quotation_id TEXT REFERENCES rfq_quotations(id),
ADD COLUMN estimated_cost DECIMAL(15,2),           -- 预估采购成本
ADD COLUMN cost_source TEXT CHECK (cost_source IN (
    'rfq_quotation',  -- 从RFQ供应商报价
    'manual',         -- 手动输入
    'historical'      -- 历史数据
)),
ADD COLUMN cost_updated_at TIMESTAMPTZ;
```

### 2. 触发器修正

```sql
-- ✅ 正确：从RFQ报价同步成本
CREATE OR REPLACE FUNCTION sync_cost_from_rfq_quotation()
RETURNS TRIGGER AS $$
BEGIN
    -- 当RFQ报价被标记为'accepted'或'selected'时
    IF NEW.status IN ('accepted', 'selected') THEN
        
        UPDATE products_projects pp
        SET 
            selected_rfq_quotation_id = NEW.id,
            estimated_cost = rqi.unit_price,
            cost_source = 'rfq_quotation',
            cost_updated_at = NOW()
        FROM rfq_quotation_items rqi
        JOIN rfq_records rfq ON NEW.rfq_id = rfq.id
        WHERE pp.product_id = rqi.product_id
          AND pp.project_id = rfq.project_id
          AND rqi.rfq_quotation_id = NEW.id;
          
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_sync_cost_from_rfq
    AFTER UPDATE ON rfq_quotations
    FOR EACH ROW
    EXECUTE FUNCTION sync_cost_from_rfq_quotation();
```

---

## 📊 成本数据流对比

### ❌ 错误流程
```
RFQ → 供应商报价 → ??? → 采购订单(PO)确认
                             ↓
                    products_projects.confirmed_cost
                             ↓
                        报价页面获取成本
```
**问题**: PO在报价之前不存在

### ✅ 正确流程
```
RFQ → 供应商报价 → 用户选择 → 标记为'selected'
                                  ↓
                           [触发器自动执行]
                                  ↓
                    products_projects.estimated_cost
                                  ↓
                        报价页面获取成本
                                  ↓
                        生成客户报价 → 客户接受
                                  ↓
                        创建采购订单(PO) ← [这时才有]
```

---

## 🎯 RFQ系统需要的功能

### 现有功能 (已实现)
1. ✅ RFQ创建和发送
2. ✅ 供应商报价提交 (`rfq_quotations`表)
3. ✅ AI智能比价分析
4. ✅ 生成采购计划（用于对客户报价）

### 需要补充的功能
1. ⏳ **标记选中的报价** 
   - 在RFQ比价页面添加"选择此报价"按钮
   - 更新`rfq_quotations.status = 'selected'`
   - 触发器自动同步成本到`products_projects`

2. ⏳ **报价页面显示成本来源**
   ```typescript
   // 显示成本来源
   <CostSourceIndicator>
     成本: $500/台
     来源: RFQ-2024-001 供应商A报价
     更新时间: 2024-11-15
     [查看RFQ详情]
   </CostSourceIndicator>
   ```

3. ⏳ **手动输入成本**
   - 如果RFQ中没有该产品，允许手动输入
   - 设置`cost_source = 'manual'`

---

## 📝 实施步骤

### 第1步: 修正数据库 (紧急)
```bash
# 执行修正后的迁移脚本
psql -f supabase/migrations/22_quotation_costing_system.sql
```

### 第2步: 更新RFQ比价页面
- 添加"选择此报价"功能
- 更新报价状态为'selected'

### 第3步: 更新报价页面
- 从`products_projects.estimated_cost`获取成本
- 显示成本来源和更新时间
- 允许手动输入成本（如果RFQ中没有）

### 第4步: 测试完整流程
```
1. 创建RFQ → 发送给供应商
2. 供应商提交报价
3. 在比价页面选择最优报价 → 标记为'selected'
4. 验证成本自动同步到项目产品库
5. 创建客户报价 → 验证成本正确显示
6. 客户接受 → 生成采购订单
```

---

## 💡 关键要点总结

### 1. 时间顺序
```
RFQ供应商报价 → 客户报价 → 客户接受 → 采购订单(PO)
     ↑                                      ↑
   成本来源                              这时才创建
```

### 2. 成本来源优先级
```
1. RFQ供应商报价 (最准确) → estimated_cost
2. 手动输入 (备选)
3. 历史数据 (参考)
4. AI建议 (仅供参考)
```

### 3. 字段对应关系
```
products_projects.estimated_cost        ← 报价时使用的成本
products_projects.selected_rfq_quotation_id ← 成本来源
products_projects.cost_source           ← 来源类型标识
```

---

## 📞 相关文档

- [修正后的完整解决方案](./QUOTATION_COMPLETE_SOLUTION.md)
- [修正后的成本处理方案](./QUOTATION_TRADE_TERMS_COSTING.md)
- [修正后的数据库迁移](../../supabase/migrations/22_quotation_costing_system.sql)

---

**文档版本**: v1.0  
**创建时间**: 2024-11-19  
**重要性**: 核心业务流程修正
