# 智能报价系统设计文档

> **创建时间**: 2024-11-18  
> **版本**: v1.0  
> **状态**: 设计阶段

## 📋 目录

1. [系统概述](#系统概述)
2. [当前系统分析](#当前系统分析)
3. [智能化功能设计](#智能化功能设计)
4. [技术实现方案](#技术实现方案)

---

## 🎯 系统概述

### 业务目标

打造一个AI驱动的智能报价系统，提供以下核心能力：

- ✨ **智能产品推荐**: 基于项目和客户历史自动推荐相关产品
- 💰 **智能定价建议**: AI分析成本和市场数据提供定价方案
- 📊 **实时利润分析**: 动态计算利润率并预警风险
- 🤖 **内容自动生成**: AI生成产品描述和报价说明
- 📈 **竞争力分析**: 对比历史数据评估报价竞争力
- 🎯 **多方案对比**: 快速生成和对比多个报价策略

### 核心价值

- **效率提升**: 减少50%的报价准备时间
- **准确性提高**: 减少定价错误和产品遗漏
- **科学决策**: 基于数据的智能定价
- **经验沉淀**: 积累报价知识和最佳实践

---

## 🔍 当前系统分析

### 现有报价流程

```
项目选择 → 客户自动加载 → 手动添加产品 → 手动定价 → 计算总价 → 保存/发送
```

### 现有功能清单

✅ **已具备**:
- 项目-客户自动关联
- 产品库集成（`products` 和 `products_projects` 表）
- 基础价格计算（小计、税额、总计）
- 条款模板导入
- 报价版本管理

❌ **缺失的智能化功能**:
- 产品智能推荐
- 定价建议和分析
- 利润实时计算和预警
- 历史数据参考
- AI内容生成
- 多方案快速对比

### 数据基础

现有数据库包含完整的业务数据：
- `products`: 产品信息（含成本、退税率等）
- `quotations`: 报价记录
- `quotation_items`: 报价明细
- `quotation_pricing_history`: 可新增，用于价格趋势分析
- `ai_agents`: AI Agent配置系统
- `projects`, `customers`: 项目和客户数据

---

## 🤖 智能化功能设计

### 1. 智能产品推荐

#### 功能描述
当用户选择项目和客户后，系统自动分析并推荐相关产品。

#### 推荐策略

**多维度推荐算法**:

```typescript
// 推荐权重分配
const recommendationWeights = {
  projectHistory: 0.40,      // 项目已有产品 + 同类产品
  customerHistory: 0.30,     // 客户历史采购
  categoryMatch: 0.20,       // 分类匹配
  aiSuggestion: 0.10         // AI智能分析
};

// 推荐结果结构
interface ProductRecommendation {
  product_id: string;
  product_name: string;
  confidence: number;        // 0-1置信度
  reason: string;            // 推荐理由
  suggested_price: number;   // 建议价格
  historical_data: {
    times_quoted: number;
    acceptance_rate: number;
    last_price: number;
  };
}
```

#### 实现逻辑

1. **项目历史分析** (40%权重)
   - 查询项目关联产品: `products_projects` 表
   - 找到同分类的其他产品
   - 推荐互补或升级产品

2. **客户历史分析** (30%权重)
   - 查询客户所有历史订单
   - 统计高频采购的产品类别
   - 识别采购周期和模式

3. **分类匹配** (20%权重)
   - 基于项目类型匹配产品分类
   - 行业通用配套产品

4. **AI智能推荐** (10%权重)
   - 分析项目描述
   - 理解潜在需求
   - 推荐创新方案

### 2. 智能定价系统

#### 功能描述
为每个产品提供科学的定价建议，包含多个定价策略。

#### 定价模型

**有效成本计算**:
```typescript
// 计算出口产品的真实成本
effective_cost = price_without_tax * (1 - tax_refund_rate / 100)

// 示例: 
// 不含税价: 100元
// 退税率: 13%
// 有效成本: 100 * (1 - 0.13) = 87元
```

**三档定价策略**:

| 策略 | 利润率 | 适用场景 | 风险 |
|------|--------|----------|------|
| 激进定价 | 10-15% | 高竞争、首单客户 | 高 |
| 中庸定价 | 20-25% | 标准订单、老客户 | 中 |
| 保守定价 | 30-40% | 独家产品、高价值客户 | 低 |

**AI定价因素**:
```typescript
interface PricingFactors {
  cost_basis: 0.40,           // 成本因素
  historical_data: 0.25,      // 历史成交价
  market_trend: 0.20,         // 市场趋势
  customer_value: 0.15        // 客户价值
}
```

#### 定价建议输出

```typescript
interface PricingSuggestion {
  product_id: string;
  
  // 成本分析
  cost_analysis: {
    supplier_price: number;
    price_with_tax: number;
    price_without_tax: number;
    tax_refund_rate: number;
    effective_cost: number;
  };
  
  // AI推荐价格
  recommended_price: number;
  confidence_level: number;
  reasoning: string;
  
  // 三档价格
  price_strategies: {
    aggressive: {
      price: number;
      margin: number;
      risk: 'high';
    };
    moderate: {
      price: number;
      margin: number;
      risk: 'medium';
    };
    conservative: {
      price: number;
      margin: number;
      risk: 'low';
    };
  };
  
  // 历史参考
  historical_pricing: {
    min_price: number;
    max_price: number;
    avg_price: number;
    last_price: number;
    acceptance_rate: number;
  };
}
```

### 3. 实时利润分析

#### 功能描述
在用户修改价格或数量时，实时计算和显示利润率，并提供风险预警。

#### 分析维度

```typescript
interface ProfitAnalysis {
  // 单项分析
  items: Array<{
    product_name: string;
    unit_cost: number;
    unit_price: number;
    quantity: number;
    profit_margin: number;    // %
    total_profit: number;
    status: 'good' | 'warning' | 'critical';
  }>;
  
  // 整体分析
  overall: {
    total_cost: number;
    total_revenue: number;
    total_profit: number;
    profit_margin: number;
    target_margin: number;
    variance: number;         // 与目标的差异
  };
  
  // 风险预警
  warnings: Array<{
    type: 'low_margin' | 'loss' | 'cost_spike';
    severity: 'critical' | 'warning' | 'info';
    message: string;
    recommendation: string;
  }>;
}
```

#### 预警规则

| 利润率 | 状态 | 提示 |
|--------|------|------|
| < 0% | 🔴 Critical | 亏本销售，请重新定价 |
| 0-10% | 🟡 Warning | 利润率过低，建议提高 |
| 10-20% | 🟢 Good | 利润率合理 |
| > 20% | 🟢 Excellent | 利润率良好 |

### 4. AI内容生成

#### 生成场景

**场景1: 产品描述增强**
```
输入: 
  产品名: 工业伺服电机
  规格: { power: "3KW", voltage: "380V" }

AI生成:
  "高性能工业级伺服电机，额定功率3KW，适用于380V工业电网。
   采用精密编码器，定位精度±0.01mm，响应速度快，
   适合自动化生产线、机械臂等精密控制场景。
   符合CE认证，提供12个月质保。"
```

**场景2: 报价总结**
```
AI根据项目和产品自动生成:
  "尊敬的XXX公司，根据贵司机械设备采购项目需求，
   我司提供如下产品报价方案。本报价基于FOB上海条款，
   T/T 30%预付款，70%见提单复印件付款，交货期30-45天。
   所有产品均符合国际标准，提供完整的技术文档和售后支持。"
```

**场景3: 条款智能推荐**
- 根据客户国家推荐合适的Incoterms
- 根据客户信用推荐付款条件
- 自动生成标准T&C文本

### 5. 竞争力分析

#### 分析指标

```typescript
interface CompetitiveAnalysis {
  // 价格竞争力评分 (0-100)
  competitiveness_score: number;
  
  // 价格定位
  price_position: 'very_competitive' | 'competitive' | 'average' | 'premium';
  
  // 对比分析
  vs_market_avg: number;      // 相对市场平均 %
  vs_last_quote: number;      // 相对上次报价 %
  vs_target_margin: number;   // 相对目标利润 %
  
  // 历史表现
  historical: {
    total_quotes: number;
    acceptance_rate: number;
    avg_discount_negotiated: number;
  };
  
  // AI建议
  recommendations: Array<{
    type: 'pricing' | 'products' | 'terms';
    priority: 'high' | 'medium' | 'low';
    suggestion: string;
    expected_impact: string;
  }>;
}
```

### 6. 多方案对比

#### 功能描述
快速生成3个不同策略的报价方案，并进行对比。

#### 方案类型

| 方案 | 定价策略 | 利润率 | 竞争力 | 适用场景 |
|------|----------|--------|--------|----------|
| 激进方案 | 低价抢单 | 10-15% | ⭐⭐⭐⭐⭐ | 新客户开拓、高竞争项目 |
| 平衡方案 | 标准定价 | 20-25% | ⭐⭐⭐⭐ | 常规订单、老客户 |
| 保守方案 | 高利润 | 30-40% | ⭐⭐⭐ | 独家产品、优质客户 |

#### 方案对比界面

```
┌──────────────────────────────────────────────────┐
│ 多方案对比                                        │
├──────────┬──────────┬──────────┬──────────────────┤
│ 指标     │ 激进方案 │ 平衡方案 │ 保守方案          │
├──────────┼──────────┼──────────┼──────────────────┤
│ 总价     │ $10,500  │ $12,000  │ $14,000          │
│ 利润率   │ 12%      │ 23%      │ 35%              │
│ 竞争力   │ ⭐⭐⭐⭐⭐│ ⭐⭐⭐⭐  │ ⭐⭐⭐             │
│ 成交概率 │ 75%      │ 60%      │ 40%              │
│ 风险     │ 高       │ 中       │ 低               │
├──────────┴──────────┴──────────┴──────────────────┤
│ AI推荐: 建议使用平衡方案，综合竞争力最佳          │
└──────────────────────────────────────────────────┘
```

---

## 🏗️ 技术实现方案

### 系统架构

```
┌─────────────────────────────────────────┐
│          前端层 (Next.js)                │
│  报价表单 + AI面板 + 利润分析面板        │
└─────────────────────────────────────────┘
                  ↕
┌─────────────────────────────────────────┐
│          API层 (Next.js API Routes)     │
│  推荐API + 定价API + 分析API            │
└─────────────────────────────────────────┘
                  ↕
┌─────────────────────────────────────────┐
│          AI服务层 (DeepSeek)            │
│  产品推荐 + 智能定价 + 内容生成         │
└─────────────────────────────────────────┘
                  ↕
┌─────────────────────────────────────────┐
│          数据层 (Supabase)              │
│  quotations + products + ai_agents      │
└─────────────────────────────────────────┘
```

### 新增数据表

#### 1. quotation_ai_insights 表

```sql
CREATE TABLE IF NOT EXISTS quotation_ai_insights (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    quotation_id TEXT NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
    
    -- AI推荐和分析结果
    recommended_products JSONB DEFAULT '[]'::jsonb,
    pricing_suggestions JSONB DEFAULT '[]'::jsonb,
    profit_analysis JSONB DEFAULT '{}'::jsonb,
    competitive_analysis JSONB DEFAULT '{}'::jsonb,
    generated_content JSONB DEFAULT '{}'::jsonb,
    scenarios JSONB DEFAULT '[]'::jsonb,
    
    -- 元数据
    ai_model_used TEXT,
    confidence_score DECIMAL(5,2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### 2. quotation_pricing_history 表

```sql
CREATE TABLE IF NOT EXISTS quotation_pricing_history (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    product_id TEXT REFERENCES products(id),
    customer_id TEXT REFERENCES customers(id),
    quotation_id TEXT REFERENCES quotations(id),
    
    -- 价格信息
    unit_price DECIMAL(15, 2) NOT NULL,
    quantity INTEGER,
    cost_at_time DECIMAL(15, 2),
    profit_margin DECIMAL(5,2),
    
    -- 结果
    quotation_status TEXT,
    was_accepted BOOLEAN,
    negotiated_price DECIMAL(15, 2),
    
    quoted_at TIMESTAMPTZ DEFAULT NOW()
);
```

### AI Agent配置

需要创建4个新的AI Agent：

1. **quotation_product_recommender** - 产品推荐
2. **quotation_smart_pricing** - 智能定价
3. **quotation_profit_analyzer** - 利润分析
4. **quotation_content_generator** - 内容生成

---

## 📝 实施步骤

### 阶段1: 数据层准备 (1周)
- [ ] 创建新数据表
- [ ] 配置AI Agent
- [ ] 准备历史数据

### 阶段2: 后端API开发 (2周)
- [ ] 产品推荐API
- [ ] 智能定价API
- [ ] 利润分析API
- [ ] 内容生成API

### 阶段3: 前端改造 (2周)
- [ ] 报价页面重构
- [ ] AI面板组件
- [ ] 利润分析面板
- [ ] 多方案对比界面

### 阶段4: 测试和优化 (1周)
- [ ] 功能测试
- [ ] AI效果调优
- [ ] 性能优化
- [ ] 用户反馈收集

---

## 📊 预期效果

### 量化指标
- 报价准备时间减少: **50%**
- 定价准确率提升: **30%**
- 利润率提升: **5-10%**
- 报价接受率提升: **15%**

### 用户体验
- 一键获取产品推荐
- 实时查看利润分析
- 快速对比多个方案
- AI辅助决策

---

## 🔗 相关文档

- [AI Agent配置指南](./AI_PROMPT_CONFIGURATION.md)
- [报价系统API文档](./QUOTATION_API_REFERENCE.md) (待创建)
- [前端组件开发规范](./FRONTEND_COMPONENTS.md) (待创建)

---

**文档版本**: v1.0  
**最后更新**: 2024-11-18  
**维护人员**: Development Team
