# 智能报价系统文档导航

> **创建时间**: 2024-11-19  
> **目的**: 开发人员快速找到需要的文档

---

## 📚 文档结构

### 🎯 核心文档（开发必读）

#### 1. **QUOTATION_COMPLETE_SOLUTION.md** ⭐⭐⭐
**用途**: **开发的主要参考文档**

**包含内容**:
- ✅ 完整业务流程图
- ✅ 所有功能模块设计
- ✅ 数据库表设计
- ✅ 完整工作流程示例
- ✅ 实施优先级

**适合人群**: 
- 项目负责人（了解全局）
- 前端开发（了解整体流程）
- 后端开发（了解数据结构）

**开发建议**: 
```
第一步：通读此文档，了解整体架构
第二步：根据需要查阅专项文档
```

---

#### 2. **数据库迁移脚本** ⭐⭐⭐
**文件**: `supabase/migrations/22_quotation_costing_system.sql`

**用途**: **数据库开发的唯一依据**

**包含内容**:
- ✅ 所有新增表的CREATE语句
- ✅ 所有字段扩展的ALTER语句
- ✅ 触发器和函数定义
- ✅ 索引创建

**开发建议**:
```bash
# 执行迁移
psql -U postgres -d wedocrm -f supabase/migrations/22_quotation_costing_system.sql

# 或使用Supabase CLI
supabase db push
```

---

### 📖 专项文档（按需查阅）

#### 3. **RFQ_MIXED_PROCUREMENT_DESIGN.md** ⭐⭐
**用途**: 混合采购功能开发参考

**包含内容**:
- 混合采购业务场景
- `rfq_product_selections` 表设计
- API设计（保存/获取产品选择）
- UI组件设计
- 完整工作流程代码

**适合人群**:
- 开发RFQ比价页面的前端工程师
- 开发产品供应商选择API的后端工程师

**开发建议**:
```
实现混合采购功能时必读
参考API设计和UI代码示例
```

---

#### 4. **QUOTATION_TRADE_TERMS_COSTING.md** ⭐⭐
**用途**: 贸易条款费用处理开发参考

**包含内容**:
- FOB/CIF/DDP费用构成
- 费用分摊计算算法
- 服务商询价流程
- 报价草稿自动保存

**适合人群**:
- 开发报价页面费用计算的前端工程师
- 开发费用分摊逻辑的后端工程师

**开发建议**:
```
实现贸易条款费用功能时参考
重点关注费用分摊计算部分
```

---

### 📝 概念说明文档（理解业务）

#### 5. **QUOTATION_COST_SOURCE_CORRECTION.md** ⭐
**用途**: 理解成本数据流的正确设计

**包含内容**:
- ❌ 原错误设计
- ✅ 正确的成本数据流
- 为什么从RFQ同步而不是PO

**适合人群**:
- 新加入项目的开发人员
- 需要理解业务逻辑的开发人员

---

#### 6. **PURCHASE_PLAN_VS_ORDER.md** ⭐
**用途**: 区分采购计划和采购订单

**包含内容**:
- 采购计划 vs 采购订单的区别
- 完整业务流程
- 数据结构对比

**适合人群**:
- 开发RFQ相关功能的工程师
- 需要理解采购流程的产品经理

---

#### 7. **MIXED_PROCUREMENT_SUMMARY.md**
**用途**: 快速理解混合采购概念

**包含内容**:
- 混合采购场景示例
- 核心数据结构
- 数据流图

**适合人群**:
- 快速了解混合采购的开发人员

---

### 🔧 实施文档

#### 8. **QUOTATION_IMPLEMENTATION_PLAN.md** ⭐⭐
**用途**: 项目实施的阶段规划

**包含内容**:
- 实施阶段划分
- 每个阶段的任务清单
- API设计规范

**适合人群**:
- 项目经理（制定开发计划）
- 团队负责人（分配任务）

---

#### 9. **INTELLIGENT_QUOTATION_SYSTEM.md**
**用途**: AI智能功能设计参考

**包含内容**:
- AI产品推荐
- AI智能定价
- AI内容生成

**适合人群**:
- 开发AI功能的工程师

---

## 🚀 开发流程指南

### 对于项目负责人

```
第1步：阅读 QUOTATION_COMPLETE_SOLUTION.md
       了解整体架构和功能模块

第2步：查看 QUOTATION_IMPLEMENTATION_PLAN.md
       制定开发计划和任务分配

第3步：执行数据库迁移
       22_quotation_costing_system.sql
```

---

### 对于后端开发

```
第1步：执行数据库迁移
       22_quotation_costing_system.sql

第2步：阅读 QUOTATION_COMPLETE_SOLUTION.md
       了解数据库表结构

第3步：根据开发任务查阅专项文档
       - 混合采购功能 → RFQ_MIXED_PROCUREMENT_DESIGN.md
       - 费用计算功能 → QUOTATION_TRADE_TERMS_COSTING.md

第4步：参考API设计实现接口
```

---

### 对于前端开发

```
第1步：阅读 QUOTATION_COMPLETE_SOLUTION.md
       了解业务流程和UI设计

第2步：根据开发任务查阅专项文档
       - RFQ比价页面 → RFQ_MIXED_PROCUREMENT_DESIGN.md
       - 报价页面 → QUOTATION_TRADE_TERMS_COSTING.md

第3步：参考UI组件设计实现界面
```

---

## 📋 快速索引

### 我要实现...

**1. RFQ比价页面的产品级别供应商选择**
→ 主要参考: `RFQ_MIXED_PROCUREMENT_DESIGN.md`
→ 数据库: `22_quotation_costing_system.sql` (rfq_product_selections表)
→ API: POST /api/rfqs/[id]/save-selections

**2. 报价页面的贸易条款费用计算**
→ 主要参考: `QUOTATION_TRADE_TERMS_COSTING.md`
→ 数据库: `22_quotation_costing_system.sql` (quotation_cost_allocations表)
→ 功能: 费用分摊计算器

**3. 报价草稿自动保存**
→ 主要参考: `QUOTATION_TRADE_TERMS_COSTING.md` (方案4)
→ 数据库: `22_quotation_costing_system.sql` (quotation_drafts表)
→ 功能: 防抖自动保存

**4. 服务商询价系统**
→ 主要参考: `QUOTATION_TRADE_TERMS_COSTING.md` (方案3)
→ 数据库: `22_quotation_costing_system.sql` (quotation_service_inquiries表)

**5. 成本数据流（从RFQ同步到报价）**
→ 主要参考: `QUOTATION_COMPLETE_SOLUTION.md` (成本数据流部分)
→ 概念说明: `QUOTATION_COST_SOURCE_CORRECTION.md`
→ 数据库: 触发器 `sync_cost_from_rfq_selection`

---

## 🎯 核心表格对应关系

| 功能 | 数据表 | 参考文档 |
|------|--------|---------|
| **混合采购选择** | `rfq_product_selections` | RFQ_MIXED_PROCUREMENT_DESIGN.md |
| **项目产品成本** | `products_projects` (扩展) | QUOTATION_COMPLETE_SOLUTION.md |
| **报价草稿** | `quotation_drafts` | QUOTATION_TRADE_TERMS_COSTING.md |
| **服务商询价** | `quotation_service_inquiries` | QUOTATION_TRADE_TERMS_COSTING.md |
| **费用分摊** | `quotation_cost_allocations` | QUOTATION_TRADE_TERMS_COSTING.md |
| **AI洞察** | `quotation_ai_insights` | INTELLIGENT_QUOTATION_SYSTEM.md |

---

## ⚠️ 重要提醒

### 概念区分

**采购计划 vs 采购订单**
- 采购计划：客户报价**之前**，用于成本预估
- 采购订单：客户接受**之后**，正式向供应商下单
- 详细说明：`PURCHASE_PLAN_VS_ORDER.md`

**单一采购 vs 混合采购**
- 单一采购：选择一个供应商的整个报价单
- 混合采购：每个产品选择最优供应商（成本最低）
- 详细说明：`RFQ_MIXED_PROCUREMENT_DESIGN.md`

---

## 🔗 文档依赖关系

```
QUOTATION_COMPLETE_SOLUTION.md (核心)
    ├── 引用 → QUOTATION_TRADE_TERMS_COSTING.md
    ├── 引用 → QUOTATION_COST_SOURCE_CORRECTION.md
    └── 引用 → 22_quotation_costing_system.sql

RFQ_MIXED_PROCUREMENT_DESIGN.md
    ├── 引用 → QUOTATION_COST_SOURCE_CORRECTION.md
    └── 引用 → 22_quotation_costing_system.sql

QUOTATION_TRADE_TERMS_COSTING.md
    ├── 引用 → QUOTATION_COST_SOURCE_CORRECTION.md
    └── 引用 → 22_quotation_costing_system.sql

PURCHASE_PLAN_VS_ORDER.md (概念说明)
    └── 被所有文档引用
```

---

## 📞 遇到问题时

1. **不清楚业务流程** → 阅读 `QUOTATION_COMPLETE_SOLUTION.md`
2. **数据库设计疑问** → 查看 `22_quotation_costing_system.sql`
3. **混合采购不理解** → 阅读 `RFQ_MIXED_PROCUREMENT_DESIGN.md`
4. **成本数据流不清楚** → 阅读 `QUOTATION_COST_SOURCE_CORRECTION.md`
5. **概念混淆** → 查看对应的概念说明文档

---

## 🎯 开发优先级

### P0 (必须实现)
1. ✅ 数据库迁移 - `22_quotation_costing_system.sql`
2. ⏳ 混合采购功能 - `RFQ_MIXED_PROCUREMENT_DESIGN.md`
3. ⏳ 报价草稿持久化 - `QUOTATION_TRADE_TERMS_COSTING.md`

### P1 (重要)
4. ⏳ 贸易条款费用计算 - `QUOTATION_TRADE_TERMS_COSTING.md`
5. ⏳ 服务商询价系统 - `QUOTATION_TRADE_TERMS_COSTING.md`

### P2 (增强)
6. ⏳ AI辅助功能 - `INTELLIGENT_QUOTATION_SYSTEM.md`

---

**文档版本**: v1.0  
**创建时间**: 2024-11-19  
**维护**: 随开发进度更新
