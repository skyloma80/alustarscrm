# RFQ Agent 配置使用指南

> 参考 Zela CRM 的配置分离设计，为每个 RFQ 提供独立的 AI 提示词配置

---

## 🎯 设计理念（Zela CRM 风格）

### 配置分离原则

| 配置类型 | 存储位置 | 用途 | 示例 |
|---------|---------|------|------|
| **系统配置** | `app_config` 表 | 全局 AI 服务配置 | API Key、Base URL、Model |
| **业务配置** | `rfqs.agent_config` 字段 | 每个 RFQ 独立的提示词 | 系统提示词、用户提示词模板 |

### Zela CRM 参考

```typescript
// Zela CRM: 客户 PO Agent 配置
const { data: customer } = await supabase
  .from('customers')
  .select('po_agent_config')
  .eq('id', customerId)
  .single()

const poAgentConfig = customer?.po_agent_config || { enabled: false }
```

### WedoCRM 实现

```typescript
// WedoCRM: RFQ Agent 配置
const { data: rfq } = await supabase
  .from('rfqs')
  .select('agent_config')
  .eq('id', rfqId)
  .single()

const agentConfig = rfq?.agent_config || getDefaultAgentConfig()
```

---

## 📊 数据库设计

### rfqs 表结构

```sql
CREATE TABLE rfqs (
  id text PRIMARY KEY,
  rfq_number text,
  title text,
  -- ... 其他字段
  
  -- AI Agent 配置（提示词）
  agent_config jsonb,
  
  -- AI 分析结果
  ai_analysis jsonb,
  ai_analyzed_at timestamptz,
  
  created_at timestamptz,
  updated_at timestamptz
);
```

### agent_config 结构

```json
{
  "enabled": true,
  "system_prompt": "你是一个专业的采购分析师...",
  "user_prompt_template": "请分析RFQ {{rfq_number}}...",
  "variables": ["rfq_number", "rfq_title", "rfq_items", "quotations"],
  "model": "deepseek-chat",
  "temperature": 0.3,
  "max_tokens": 4000
}
```

---

## 🚀 使用方法

### 1. 为 RFQ 设置自定义提示词

```sql
-- 创建 RFQ 时设置
INSERT INTO rfqs (
  rfq_number,
  title,
  agent_config
) VALUES (
  'RFQ-2025-001',
  'Electronics Components',
  '{
    "enabled": true,
    "system_prompt": "你是专业的电子元件采购专家...",
    "user_prompt_template": "分析以下报价：{{quotations}}",
    "variables": ["rfq_number", "rfq_items", "quotations"]
  }'::jsonb
);

-- 更新现有 RFQ 的配置
UPDATE rfqs
SET agent_config = '{
  "enabled": true,
  "system_prompt": "你是工业设备采购专家，重点关注质量和交期...",
  "user_prompt_template": "...",
  "model": "gpt-4",
  "temperature": 0.2
}'::jsonb
WHERE id = 'rfq-001';
```

### 2. 使用 API 更新配置

```typescript
// PATCH /api/rfqs_v2/[id]
const response = await fetch(`/api/rfqs_v2/${rfqId}`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    agent_config: {
      enabled: true,
      system_prompt: "自定义提示词...",
      user_prompt_template: "分析 {{rfq_number}}...",
      variables: ["rfq_number", "rfq_items", "quotations"]
    }
  })
});
```

### 3. 使用 UI 组件管理配置

```typescript
import { RFQAgentConfig } from "@/components/rfq/rfq-agent-config";

// 在 RFQ 详情页面中使用
<RFQAgentConfig
  rfqId={rfq.id}
  initialConfig={rfq.agent_config}
  onSave={async (config) => {
    await fetch(`/api/rfqs_v2/${rfq.id}`, {
      method: "PATCH",
      body: JSON.stringify({ agent_config: config })
    });
  }}
/>
```

---

## 🔧 API 工作流程

### 1. AI 分析 API 读取配置

```typescript
// app/api/rfqs_v2/[id]/analyze/route.ts

async function getAIConfig(rfq: any) {
  const supabase = await createClient();
  
  // 1. 从 app_config 读取系统配置（API Key、Base URL）
  const { data: serviceConfig } = await supabase
    .from('app_config')
    .select('config_value')
    .eq('config_key', 'ai_service_config')
    .single();
  
  // 2. 从 rfq.agent_config 读取业务配置（提示词）
  const agentConfig = rfq.agent_config || getDefaultAgentConfig();
  
  // 3. 合并配置
  return {
    model: serviceConfig?.config_value?.model,
    base_url: serviceConfig?.config_value?.base_url,
    system_prompt: agentConfig?.system_prompt,
    user_prompt_template: agentConfig?.user_prompt_template,
    ...
  };
}
```

### 2. 变量替换

```typescript
// 使用 replaceAll 替换所有变量（参考 Zela CRM）
const userPrompt = config.user_prompt_template
  .replaceAll('{{rfq_number}}', rfq.rfq_number)
  .replaceAll('{{rfq_title}}', rfq.title)
  .replaceAll('{{rfq_items}}', JSON.stringify(rfq.items, null, 2))
  .replaceAll('{{quotations}}', JSON.stringify(rfq.quotations, null, 2));
```

### 3. 调用 AI API

```typescript
const response = await fetch(`${config.base_url}/chat/completions`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${process.env.AI_API_KEY}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    model: config.model,
    messages: [
      { role: 'system', content: config.system_prompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: config.temperature,
    max_tokens: config.max_tokens
  })
});
```

---

## 📋 可用变量

### RFQ 分析可用变量

| 变量名 | 说明 | 数据类型 |
|--------|------|---------|
| `{{rfq_number}}` | RFQ 编号 | 字符串 |
| `{{rfq_title}}` | RFQ 标题 | 字符串 |
| `{{rfq_items}}` | 产品清单 | JSON 数组 |
| `{{quotations}}` | 供应商报价列表 | JSON 数组 |

### 数据结构示例

```json
{
  "rfq_number": "RFQ-2025-001",
  "rfq_title": "Electronics Components Inquiry",
  "rfq_items": [
    {
      "id": "item-001",
      "product_name": "Resistor 10K Ohm",
      "quantity": 1000,
      "unit": "pcs",
      "target_price": 0.05
    }
  ],
  "quotations": [
    {
      "supplier": {
        "id": "supplier-001",
        "name": "ABC Electronics"
      },
      "items": [
        {
          "product_name": "Resistor 10K Ohm",
          "unit_price": 0.04,
          "moq": 500,
          "lead_time_days": 7
        }
      ]
    }
  ]
}
```

---

## 🎨 UI 组件特性

### RFQAgentConfig 组件

**功能**：
- ✅ 启用/禁用 AI 分析
- ✅ 自定义模型参数（Model、Temperature、Max Tokens）
- ✅ 编辑系统提示词
- ✅ 编辑用户提示词模板
- ✅ 显示可用变量提示
- ✅ 重置为默认配置
- ✅ 保存配置到数据库

**使用示例**：
```typescript
<RFQAgentConfig
  rfqId="rfq-001"
  initialConfig={rfq.agent_config}
  onSave={async (config) => {
    // 保存逻辑
  }}
/>
```

---

## 💡 最佳实践

### 1. 为不同类型的 RFQ 设置不同提示词

```sql
-- 电子元件 RFQ
UPDATE rfqs SET agent_config = '{
  "enabled": true,
  "system_prompt": "你是电子元件采购专家，重点关注规格、质量认证和价格..."
}'::jsonb WHERE id = 'rfq-electronics';

-- 工业设备 RFQ
UPDATE rfqs SET agent_config = '{
  "enabled": true,
  "system_prompt": "你是工业设备采购专家，重点关注质量、交期和售后服务..."
}'::jsonb WHERE id = 'rfq-machinery';
```

### 2. 为特定客户定制提示词

```sql
-- 为大客户 RFQ 使用更严格的分析标准
UPDATE rfqs SET agent_config = '{
  "enabled": true,
  "system_prompt": "这是VIP客户，优先考虑质量和交期，价格其次...",
  "temperature": 0.1
}'::jsonb WHERE customer_id = 'vip-customer-001';
```

### 3. A/B 测试不同提示词

```sql
-- 测试不同的提示词效果
UPDATE rfqs SET agent_config = '{
  "enabled": true,
  "system_prompt": "Version A: 重点关注成本优化...",
  "user_prompt_template": "..."
}'::jsonb WHERE id IN (SELECT id FROM rfqs WHERE created_at > '2025-01-01' LIMIT 50);

-- 对比分析结果
SELECT 
  rfq_number,
  agent_config->>'system_prompt' as prompt_version,
  ai_analysis->'cost_analysis'->>'savings_percentage' as savings
FROM rfqs
WHERE ai_analyzed_at IS NOT NULL;
```

---

## 🔄 与 Zela CRM 的对比

| 特性 | Zela CRM | WedoCRM |
|------|---------|---------|
| 配置存储 | `customers.po_agent_config` | `rfqs.agent_config` |
| 配置对象 | 客户级（每个客户独立） | RFQ级（每个RFQ独立） |
| 变量语法 | `{{TEXT}}`, `{{PRODUCT_LIST}}` | `{{rfq_number}}`, `{{rfq_items}}` |
| API 端点 | `/api/ai/parse-po-to-db` | `/api/rfqs_v2/[id]/analyze` |
| UI 组件 | `customer-agent-management` | `rfq-agent-config` |

**共同点**：
- ✅ 业务配置存储在业务表中
- ✅ 系统配置存储在配置表中
- ✅ 使用 `replaceAll` 替换变量
- ✅ 支持客户级/业务级个性化配置
- ✅ 详细的日志输出

---

## ⚙️ 环境配置

### 必需的环境变量

```env
# .env.local
AI_API_KEY=sk-your-api-key
```

### app_config 表配置

```sql
-- AI 服务配置（全局）
INSERT INTO app_config (
  config_key,
  config_name,
  config_value,
  config_type,
  is_active,
  is_required
) VALUES (
  'ai_service_config',
  'AI服务配置',
  '{
    "api_key": "",
    "base_url": "https://api.deepseek.com/v1",
    "model": "deepseek-chat",
    "temperature": 0.3,
    "max_tokens": 4000
  }'::jsonb,
  'ai',
  true,
  true
);
```

---

## 🐛 故障排除

### 1. AI 分析失败

**问题**：提示"AI 未配置提示词"
**解决**：检查 RFQ 的 agent_config 字段是否为空

```sql
SELECT id, rfq_number, agent_config 
FROM rfqs 
WHERE agent_config IS NULL;

-- 设置默认配置
UPDATE rfqs 
SET agent_config = '{
  "enabled": true,
  "system_prompt": "...",
  "user_prompt_template": "..."
}'::jsonb
WHERE agent_config IS NULL;
```

### 2. 变量未替换

**问题**：提示词中仍包含 `{{variable}}`
**解决**：确保使用 `replaceAll` 而不是 `replace`

```typescript
// ❌ 错误：只替换第一个
prompt.replace('{{rfq_number}}', value)

// ✅ 正确：替换所有
prompt.replaceAll('{{rfq_number}}', value)
```

### 3. Agent 配置无法更新

**问题**：RFQ 已发送后无法更新配置
**解决**：`agent_config` 可以随时更新，不受状态限制

```typescript
// API 已支持在任何状态下更新 agent_config
PATCH /api/rfqs_v2/[id]
{
  "agent_config": { ... }
}
```

---

## 📚 相关文档

- [AI 配置使用指南](./AI_CONFIG_GUIDE.md)
- [RFQ 数据库架构](./database/RFQ_DATABASE_SCHEMA.md)
- [Zela CRM 参考设计](../examples/zela-crm-agent-design.md)

---

## ✅ 总结

**成功采用 Zela CRM 的配置分离设计！**

✅ **系统配置**（API Key、Model）→ `app_config` 表  
✅ **业务配置**（提示词）→ `rfqs.agent_config` 字段  
✅ **灵活性强**：每个 RFQ 独立配置  
✅ **查询简单**：无需 JOIN，直接读取  
✅ **易于维护**：配置跟随业务数据  
✅ **完整日志**：详细的调试信息  
✅ **UI 友好**：可视化配置界面  

**现在可以**：
- 为不同类型的 RFQ 设置不同的 AI 分析策略
- 为特定客户定制 AI 分析逻辑
- 灵活调整提示词而不影响其他 RFQ
- A/B 测试不同的提示词效果
