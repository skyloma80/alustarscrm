# AI 提示词配置功能

## 📋 概述

RFQ报价分析功能支持双层提示词机制：
1. **代码默认提示词**：写死在API代码中，作为后备方案
2. **数据库配置提示词**：通过 `/ai-agents` 页面管理，优先级更高

## 🎯 工作原理

### 提示词加载逻辑

```
1. API启动
   ↓
2. 尝试从数据库加载 'rfq_quotation_analysis' Agent 的提示词
   ↓
3. 找到活跃的提示词？
   ├─ 是 → 使用数据库配置的提示词和AI参数
   └─ 否 → 使用代码中的默认提示词
   ↓
4. 执行AI分析
```

### 优先级

- **高优先级**：数据库中配置的提示词（`agent_prompts.is_active = true`）
- **低优先级**：代码中的默认提示词（作为后备）

## 🛠️ 使用方法

### 1. 访问AI Agents管理页面

```
URL: http://localhost:3000/ai-agents
```

### 2. 查找RFQ报价分析Agent

- **Agent名称**: `rfq_quotation_analysis`
- **显示名称**: "RFQ报价分析助手"
- **分类**: 分析 (analysis)

### 3. 编辑提示词

1. 点击Agent卡片上的"配置"按钮
2. 切换到"提示词设置"标签
3. 编辑两个部分：
   - **系统提示词** (`system_prompt`)：定义AI角色和行为规范
   - **用户提示词模板** (`user_prompt_template`)：定义输入数据的格式

### 4. 提示词模板变量

用户提示词模板支持以下变量：

| 变量名 | 描述 | 示例 |
|--------|------|------|
| `{{rfq_number}}` | RFQ编号 | `RFQ-2025-00001` |
| `{{rfq_items}}` | RFQ产品列表（格式化） | 产品名称、SKU、数量等 |
| `{{quotations}}` | 供应商报价数据（格式化） | 供应商名称、价格、交货期等 |

### 5. 保存更改

- 点击"保存修改"按钮
- 系统会创建新版本的提示词并设为活跃状态
- 下次AI分析时会自动使用新提示词

## 📂 数据库结构

### ai_agents 表

```sql
- id: agent-rfq-quotation-analysis
- name: rfq_quotation_analysis
- display_name: RFQ报价分析助手
- ai_model: deepseek-chat
- ai_temperature: 0.3
- ai_max_tokens: 4000
- status: active
```

### agent_prompts 表

```sql
- agent_id: agent-rfq-quotation-analysis
- system_prompt: 系统提示词内容
- user_prompt_template: 用户提示词模板
- is_active: true
- version: v1.0
```

## 🔧 初始化

运行SQL种子文件来创建初始Agent和提示词：

```bash
# 在Supabase SQL Editor中执行
/supabase/seeds/08_ai_agents_data.sql
```

或使用Supabase CLI：

```bash
supabase db seed
```

## 📝 默认提示词内容

默认的系统提示词定义了AI的角色、分析要求和输出格式（JSON）。

默认的用户提示词模板使用变量来构建完整的分析请求。

**注意**：即使数据库没有配置，代码中的默认提示词也能保证功能正常运行。

## 🎨 配置AI参数

在AI Agents页面还可以配置：

- **AI提供商** (`ai_provider`): deepseek, openai, claude
- **AI模型** (`ai_model`): 模型名称
- **温度** (`ai_temperature`): 0-2，控制创造性
- **最大Token** (`ai_max_tokens`): 响应长度限制

这些参数在使用数据库配置时会自动应用。

## ⚠️ 注意事项

1. **提示词格式**：确保JSON输出格式定义正确，否则可能导致解析失败
2. **变量替换**：用户提示词模板中的变量必须使用 `{{variable_name}}` 格式
3. **活跃状态**：一个Agent只能有一个活跃的提示词版本
4. **后备机制**：如果数据库配置出错，系统会自动使用代码中的默认提示词
5. **测试验证**：修改提示词后建议先测试，确认输出格式正确

## 🚀 最佳实践

1. **版本管理**：每次修改提示词时更新版本号（如 v1.0 → v1.1）
2. **增量修改**：不要一次性大幅改动提示词，建议逐步优化
3. **保留备份**：重大修改前，复制当前提示词作为备份
4. **测试环境**：在测试环境验证提示词效果后再应用到生产
5. **文档记录**：记录提示词修改的原因和期望效果

## 📊 监控和优化

在AI Agents页面可以查看：

- **使用次数** (`usage_count`)：Agent被调用的次数
- **执行记录**：历史执行日志
- **成功率**：分析成功的比例
- **响应时间**：平均响应时长

根据这些指标可以持续优化提示词和AI参数配置。

## 🔗 相关文件

- API实现：`/app/api/rfqs/[id]/analyze-quotations/route.ts`
- 管理页面：`/app/ai-agents/page.tsx`
- 数据库种子：`/supabase/seeds/04_ai_agents_data.sql`
- 数据库表定义：`/supabase/migrations/10_ai_agent_tables.sql`
