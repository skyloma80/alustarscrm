# 智能报价系统 - 完整解决方案

> **版本**: v2.0 (补充贸易条款费用处理)  
> **更新时间**: 2024-11-18

---

## 📋 解决方案概述

### 核心业务流程

```
RFQ询价 → 向多家供应商询价
   ↓
供应商报价 (rfq_quotations) ← [成本价在这里！]
   ↓
AI比价分析 → 推荐混合采购方案
   ↓
产品级别选择供应商 ← [混合采购：A产品选供应商A，B产品选供应商B]
   ↓ [保存到rfq_product_selections]
   ↓ [触发器自动同步]
项目产品库 ← [estimated_cost + selected_supplier_id 更新]
   ↓
报价草稿 ← [获取混合采购后的成本] + [配置贸易条款]
   ↓
服务商询价 (物流/保险) → [等待报价] → [持久化草稿]
   ↓ [收到报价]
费用分摊计算 → [按数量/重量/价值]
   ↓
最终售价 = 成本 + 分摊费用 + 利润率
   ↓
AI辅助优化
   ↓
正式报价 → 发送给客户
   ↓
客户接受 → 创建销售订单(Sales Order)
   ↓
创建采购订单(PO) → 按供应商分组，向各供应商下单 ← [这时才有PO]
```

---

## 🔧 核心功能模块

### 1. 成本数据流 ✅

**问题**: 报价页面无法获取RFQ供应商报价中的真实成本

**关键认知**: 
- ❌ 错误：采购订单(PO)在报价之前确认
- ✅ 正确：采购订单(PO)是客户接受报价**之后**才创建的

**解决方案**:

```sql
-- 1. 扩展 products_projects 表（支持混合采购）
ALTER TABLE products_projects 
ADD COLUMN selected_quotation_item_id TEXT,  -- 到产品级别的报价项
ADD COLUMN selected_supplier_id TEXT,        -- 该产品选定的供应商
ADD COLUMN rfq_id TEXT,
ADD COLUMN estimated_cost DECIMAL(15,2),
ADD COLUMN cost_source TEXT;  -- 'rfq_quotation' | 'manual' | 'historical'

-- 2. 新增：RFQ产品供应商选择表
CREATE TABLE rfq_product_selections (
  rfq_id TEXT,
  product_id TEXT,
  selected_supplier_id TEXT,
  unit_price DECIMAL(15,2),
  UNIQUE(rfq_id, product_id)  -- 一个产品只能选一个供应商
);

-- 3. 触发器：产品级别选择后自动同步
CREATE TRIGGER trigger_sync_cost_from_selection
  ON rfq_product_selections
  → UPDATE products_projects 
    SET estimated_cost = NEW.unit_price,
        selected_supplier_id = NEW.selected_supplier_id;
```

**数据流（支持混合采购）**:
```
RFQ询价 → 多家供应商报价
              ↓
         AI比价分析 → 推荐混合采购方案:
              - 产品A: 供应商A最便宜 ($480)
              - 产品B: 供应商B最便宜 ($780)
              - 产品C: 供应商C最便宜 ($25)
              ↓
    用户确认或调整 → 保存到rfq_product_selections
              ↓
         [触发器自动执行]
              ↓
    products_projects更新（每个产品有自己的供应商和成本）:
              - 产品A: $480 (供应商A)
              - 产品B: $780 (供应商B)
              - 产品C: $25  (供应商C)
              ↓
         报价页面获取混合采购后的成本
              ↓
         生成客户报价 → 客户接受
              ↓
         按供应商分组生成PO:
              - PO-001 → 供应商A (产品A)
              - PO-002 → 供应商B (产品B)
              - PO-003 → 供应商C (产品C)
```

---

### 2. 贸易条款费用计算 ✅

**问题**: FOB/CIF/DDP等不同贸易条款有不同的费用构成

**费用构成表**:

| 贸易条款 | 包含费用 |
|---------|---------|
| **EXW** | 产品成本 |
| **FOB** | 产品成本 + 国内运费 + 报关费 + 港杂费 |
| **CIF** | FOB + 国际运费 + 保险费 |
| **DDP** | CIF + 进口关税 + 目的国清关 + 目的国运费 |

**费用分摊方式**:

```typescript
// 1. 按数量分摊
cost_per_unit = total_cost × (item_quantity / total_quantity)

// 2. 按重量分摊
cost_per_unit = total_cost × (item_weight / total_weight)

// 3. 按体积分摊  
cost_per_unit = total_cost × (item_volume / total_volume)

// 4. 按价值分摊
cost_per_unit = total_cost × (item_value / total_value)
```

**数据表**: `quotation_cost_allocations` 记录每个产品的费用分摊明细

---

### 3. 服务商询价系统 ✅

**问题**: 物流、保险等费用需要向服务商询价，询价过程可能中断

**解决方案**:

```typescript
// 询价流程
1. 用户配置贸易条款(CIF)
2. 系统识别需要的服务:
   - 国内物流 → 向物流商询价
   - 国际运输 → 向货代询价
   - 保险     → 向保险公司询价
3. 创建询价记录(quotation_service_inquiries)
4. 状态: pending → 草稿自动保存
5. 收到报价 → 状态: quoted → 更新费用
6. 继续编辑报价
```

**数据表**: `quotation_service_inquiries`

---

### 4. 报价草稿持久化 ✅

**问题**: 询价过程可能中断，如何保存当前状态？

**解决方案**:

```typescript
// 自动保存机制
useEffect(() => {
  const timer = setTimeout(() => {
    saveDraft(formData);  // 防抖500ms
  }, 500);
  return () => clearTimeout(timer);
}, [formData]);

// 草稿状态
- editing: 编辑中 → 自动保存
- waiting_quotes: 等待服务商报价 → 可随时返回
- ready: 准备完成 → 可转为正式报价
```

**数据表**: `quotation_drafts` (存储完整表单状态)

---

### 5. AI智能辅助 ✅

**AI辅助的内容**:

```
1. 产品推荐 → 基于项目和客户历史
2. 定价建议 → 三档策略(激进/中庸/保守)
3. 利润分析 → 实时计算+风险预警
4. 内容生成 → 产品描述/报价说明
```

**重要**: AI只是辅助，真实费用需要通过服务商询价获得

---

## 📊 数据库设计

### 新增/修改的表

```sql
-- 1. products_projects (扩展 - 支持混合采购)
+ selected_quotation_item_id -- 选定的RFQ报价项ID（产品级别）
+ selected_supplier_id       -- 该产品选定的供应商ID
+ rfq_id                     -- 关联的RFQ记录ID
+ estimated_cost             -- 从RFQ报价同步的预估成本
+ cost_source                -- 成本来源(rfq_quotation/manual/historical)
+ cost_updated_at            -- 成本更新时间
+ cost_notes                 -- 成本备注（记录供应商名称）

-- 2. rfq_product_selections (新增 - 混合采购核心表)
RFQ产品供应商选择记录，支持：
- 一个RFQ中，每个产品选择不同供应商
- 记录选择原因（best_price/best_quality/ai_recommended）
- 触发器自动同步到products_projects

-- 3. quotation_drafts (新增)
草稿ID, 项目, 客户, 草稿数据(JSON), 
贸易条款, 费用配置, 询价状态, 草稿状态

-- 4. quotation_service_inquiries (新增)
询价ID, 草稿ID, 服务类型(物流/保险),
服务商, 询价详情, 报价金额, 状态

-- 5. quotation_cost_allocations (新增)  
产品ID, 各项费用分摊, 分摊方式, 
单位成本, 售价, 利润率

-- 6. quotation_ai_insights (已有)
AI推荐, 定价建议, 利润分析

-- 7. quotation_pricing_history (已有)
历史定价记录
```

---

## 🎯 完整工作流程示例

### 场景: FOB上海 → CIF洛杉矶报价

```
第1步: 创建报价草稿
- 选择项目: "机械设备采购项目"
- 选择客户: "美国ABC公司"
→ 系统自动创建草稿并持久化

第2步: 添加产品（从项目产品库）
- 产品A: 伺服电机 × 100台
  成本: $500/台 (从RFQ-2024-001供应商A报价同步) ✅
- 产品B: 控制器 × 50台
  成本: $800/台 (从RFQ-2024-002供应商B报价同步) ✅
→ 成本来源: rfq_quotation (真实供应商报价)
→ AI推荐: 建议添加配套电缆

第3步: 配置贸易条款
- 选择: CIF (Cost, Insurance, Freight)
- 起运港: 上海
- 目的港: 洛杉矶
→ 系统识别需要询价: 国际运费、保险费

第4步: 服务商询价
- 物流询价:
  * 总重量: 2.5吨
  * 总体积: 15立方米
  * 向3家货代询价
  状态: pending → 草稿自动保存 ✅
  
- 保险询价:
  * 货值: $58,000
  * 向2家保险公司询价
  状态: pending → 草稿自动保存 ✅
  
→ 用户可以离开页面，询价过程在后台进行

第5步: 收到报价（1-3天后）
- 物流: $1,200 (货代A报价最低)
- 保险: $150 (保险公司B报价)
→ 系统更新草稿状态: ready

第6步: 返回编辑（恢复草稿）
→ 所有数据完整保留，包括产品、费用

第7步: 计算费用分摊
选择分摊方式: 按价值分摊

产品A分摊:
- 价值占比: $50,000 / $90,000 = 55.56%
- 物流分摊: $1,200 × 55.56% = $667
- 保险分摊: $150 × 55.56% = $83
- 国内费用: $300 (报关+港杂)
- 单位成本: $500 + ($667+$83+$300)/100 = $510.5

产品B分摊:
- 价值占比: $40,000 / $90,000 = 44.44%
- 物流分摊: $533
- 保险分摊: $67
- 国内费用: $300
- 单位成本: $800 + ($533+$67+$300)/50 = $818

第8步: 确定售价
- 产品A: $510.5 × 1.25 (25%利润) = $638
- 产品B: $818 × 1.25 = $1,023
→ AI建议: 产品A可以定价$650更有竞争力

第9步: AI辅助优化
- 利润分析: 整体利润率24.5% ✅
- 竞争力: 相比历史价格有竞争力
- 多方案对比:
  激进方案(-10%): 利润率15%
  平衡方案(当前): 利润率24.5%
  保守方案(+15%): 利润率35%

第10步: 转为正式报价并发送
→ 草稿转换为正式报价
→ 发送给客户
```

---

## 🗂️ 相关文档

### 核心文档
1. [贸易条款费用处理详细方案](./QUOTATION_TRADE_TERMS_COSTING.md)
2. [智能报价系统设计](./INTELLIGENT_QUOTATION_SYSTEM.md)
3. [实施计划](./QUOTATION_IMPLEMENTATION_PLAN.md)

### 数据库
4. [费用系统迁移脚本](../../supabase/migrations/22_quotation_costing_system.sql)
5. [AI系统迁移脚本](../../supabase/migrations/21_quotation_ai_system.sql)

---

## 🚀 实施优先级

### P0 (必须实现) - 核心业务功能
1. ✅ 成本数据流修复 (从PO同步成本)
2. ✅ 报价草稿持久化
3. ✅ 贸易条款费用计算
4. ✅ 服务商询价系统

### P1 (重要) - AI辅助功能
5. ⏳ AI产品推荐
6. ⏳ AI智能定价
7. ⏳ 实时利润分析

### P2 (增强) - 优化功能
8. ⏳ 多方案对比
9. ⏳ AI内容生成
10. ⏳ 竞争力分析

---

## 💡 关键要点

### 1. 成本来源优先级
```
1. products_projects.estimated_cost (最高 - 从RFQ供应商报价同步)
   来源标识: cost_source = 'rfq_quotation'
2. products.price_without_tax (次选 - 产品主表历史成本)
3. 手动输入成本 (cost_source = 'manual')
4. AI建议成本 (参考 - 仅供参考，不存入数据库)

重要: 
- RFQ供应商报价是最准确的成本来源
- 采购订单(PO)是在客户报价接受后才创建，不能作为报价时的成本来源
```

### 2. 费用真实性
```
❌ 错误: AI估算物流费用
✅ 正确: 向物流商实际询价
```

### 3. 草稿持久化
```
任何时候离开页面:
→ 500ms防抖自动保存
→ 包含完整状态(产品、费用、询价)
→ 下次访问完整恢复
```

### 4. AI的角色
```
AI辅助 ≠ AI决策
- 推荐产品 → 用户确认
- 建议定价 → 用户调整
- 分析利润 → 用户决策
- 生成内容 → 用户审核
```

---

## 📞 技术支持

**文档版本**: v2.0  
**最后更新**: 2024-11-18  
**维护团队**: WedoCRM Development Team
