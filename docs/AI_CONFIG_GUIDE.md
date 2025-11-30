# AI 配置使用指南

> 基于 Zela CRM 的配置分离设计理念

---

## 🎯 设计理念（参考 Zela CRM）

### 配置分离原则 ⭐

**系统配置存储在配置表，业务配置存储在业务表**

| 配置类型 | 存储位置 | 示例 | 说明 |
|---------|---------|------|------|
| **系统配置** | `app_config` 表 | AI API Key、Base URL、Model | 全局共享的系统级配置 |
| **业务配置** | 业务表 JSONB 字段 | `rfqs.agent_config` | 每条业务记录可独立配置 |

### Zela CRM 设计示例

```sql
-- Zela CRM: 客户级 PO 解析配置
UPDATE customers
SET po_agent_config = '{
  "enabled": true,
  "system_prompt": "你是 {{customer_name}} 的专属 PO 解析助手...",
  "user_prompt_template": "解析PO：{{TEXT}}"
}'::jsonb
WHERE customer_code = 'BIHR';
```

### WedoCRM 实现

```sql
-- 系统配置：AI 服务配置（存储在 app_config）
SELECT config_value FROM app_config WHERE config_key = 'ai_service_config';

-- 业务配置：RFQ 比价提示词（存储在 rfqs.agent_config）
SELECT agent_config FROM rfqs WHERE id = 'rfq-001';
```

### 核心优势

- ✅ **配置分离**：系统配置和业务配置职责清晰
- ✅ **灵活性强**：每个 RFQ 可以有不同的提示词
- ✅ **查询简单**：无需多表关联，直接读取字段
- ✅ **易于维护**：业务配置跟随业务数据
- ✅ **支持个性化**：可以为特定业务场景定制配置

---

## 📊 数据库设计

### app_config 表结构

```sql
CREATE TABLE app_config (
  id uuid PRIMARY KEY,                  -- UUID主键
  config_key varchar(100) UNIQUE,       -- 配置键（如：ai_service_config）
  config_name varchar(200),             -- 配置名称
  config_description text,              -- 描述
  config_value jsonb NOT NULL,          -- 配置值（灵活的JSON）
  config_type varchar(50),              -- 配置类型（ai, email, system）
  config_group varchar(50),             -- 配置分组（service, prompt）
  is_active boolean DEFAULT true,       -- 是否启用
  is_required boolean DEFAULT false,    -- 是否必需
  created_at timestamptz,
  updated_at timestamptz,
  updated_by uuid                       -- 更新人
);
```

### config_value 结构示例

**AI 服务配置**：
```json
{
  "api_key": "sk-xxx",
  "base_url": "https://api.deepseek.com/v1",
  "model": "deepseek-chat",
  "temperature": 0.3,
  "max_tokens": 4000,
  "timeout": 30000,
  "retry_attempts": 3
}
```

**RFQ Agent 配置（存储在 rfqs.agent_config）**：
```json
{
  "enabled": true,
  "system_prompt": "你是专业的采购分析师...",
  "user_prompt_template": "分析报价：{{rfq_items}}...",
  "variables": ["rfq_number", "rfq_items", "quotations"]
}
```

### rfqs 表结构（业务配置字段）

```sql
CREATE TABLE rfqs (
  id text PRIMARY KEY,
  rfq_number text,
  title text,
  -- ... 其他字段
  agent_config jsonb,  -- 存储 AI 提示词配置
  ai_analysis jsonb,   -- 存储 AI 分析结果
  ai_analyzed_at timestamptz
);
```

---

## 🚀 使用方法

### 1. 查看当前配置

```sql
-- 查看所有活跃的 AI 配置
SELECT 
  config_key,
  config_name,
  config_type,
  config_group,
  config_value->>'model' as model,
  config_value->>'enabled' as enabled,
  is_required,
  is_active
FROM app_config
WHERE config_type = 'ai'
ORDER BY config_group, config_key;

-- 或使用视图
SELECT * FROM v_app_config_active WHERE config_type = 'ai';
```

### 2. 修改 AI 服务配置

```sql
-- 更新 API Key
UPDATE app_config
SET config_value = jsonb_set(
  config_value,
  '{api_key}',
  '"sk-your-new-api-key"'
)
WHERE config_key = 'ai_service_config';

-- 切换模型
UPDATE app_config
SET config_value = jsonb_set(
  config_value,
  '{model}',
  '"gpt-4"'
)
WHERE config_key = 'ai_service_config';

-- 批量更新多个字段
UPDATE app_config
SET config_value = config_value || 
  '{"model": "gpt-4", "temperature": 0.5, "max_tokens": 8000}'::jsonb
WHERE config_key = 'ai_service_config';
```

### 3. 配置 RFQ 的 AI 提示词（业务配置）

```sql
-- 为特定 RFQ 配置自定义提示词
UPDATE rfqs
SET agent_config = '{
  "enabled": true,
  "system_prompt": "你是一个专业的采购分析师，擅长比较供应商报价...",
  "user_prompt_template": "请分析RFQ {{rfq_number}}：\n\n产品：{{rfq_items}}\n报价：{{quotations}}",
  "variables": ["rfq_number", "rfq_items", "quotations"]
}'::jsonb
WHERE id = 'rfq-001';

-- 为所有 RFQ 设置默认配置
UPDATE rfqs
SET agent_config = '{
  "enabled": true,
  "system_prompt": "你是一个专业的采购分析师...",
  "user_prompt_template": "请分析以下报价..."
}'::jsonb
WHERE agent_config IS NULL;

-- 禁用特定 RFQ 的 AI 分析
UPDATE rfqs
SET agent_config = jsonb_set(
  agent_config,
  '{enabled}',
  'false'
)
WHERE id = 'rfq-002';
```

### 4. 查询配置

```sql
-- 获取系统级 AI 服务配置
SELECT config_value 
FROM app_config 
WHERE config_key = 'ai_service_config' 
AND is_active = true;

-- 获取特定 RFQ 的 Agent 配置
SELECT agent_config 
FROM rfqs 
WHERE id = 'rfq-001';

-- 查询所有启用 AI 分析的 RFQ
SELECT id, rfq_number, title, agent_config
FROM rfqs
WHERE agent_config->>'enabled' = 'true';

-- 查询未配置 AI 的 RFQ（使用默认配置）
SELECT id, rfq_number, title
FROM rfqs
WHERE agent_config IS NULL;
```

---

## 🔧 API 使用

### API 自动读取配置

```typescript
// 在 API 路由中自动读取
export async function POST(request: NextRequest) {
  // 1. 获取配置（分别读取服务配置和提示词配置）
  const config = await getAIConfig(rfq);
  
  // 2. 如果启用了 AI
  if (config?.enabled && process.env.AI_API_KEY) {
    return await callRealAI(rfq, config);
  }
  
  // 3. 否则使用规则引擎
  return await performRuleBasedAnalysis(rfq);
}

// 获取 AI 配置函数（配置分离设计）
async function getAIConfig(rfq: any) {
  const supabase = await createClient();
  
  // 1. 获取系统级 AI 服务配置（从 app_config）
  const { data: serviceConfig } = await supabase
    .from('app_config')
    .select('config_value')
    .eq('config_key', 'ai_service_config')
    .eq('is_active', true)
    .single();
  
  // 2. 获取业务级提示词配置（从 rfq.agent_config）
  // 参考 Zela CRM 设计：业务配置存储在业务表中
  const agentConfig = rfq.agent_config || getDefaultAgentConfig();
  
  // 3. 合并配置
  return {
    enabled: agentConfig?.enabled ?? true,
    model: serviceConfig?.config_value?.model,
    temperature: serviceConfig?.config_value?.temperature,
    max_tokens: serviceConfig?.config_value?.max_tokens,
    base_url: serviceConfig?.config_value?.base_url,
    system_prompt: agentConfig?.system_prompt,
    user_prompt_template: agentConfig?.user_prompt_template,
  };
}

// 默认提示词配置（如果 RFQ 未配置 agent_config）
function getDefaultAgentConfig() {
  return {
    enabled: true,
    system_prompt: "你是一个专业的采购分析师...",
    user_prompt_template: "请分析RFQ {{rfq_number}}...",
    variables: ["rfq_number", "rfq_items", "quotations"]
  };
}
```

### 变量替换

```typescript
// 自动替换模板变量
const prompt = config.user_prompt_template
  .replace('{{rfq_number}}', rfq.rfq_number)
  .replace('{{rfq_title}}', rfq.title)
  .replace('{{rfq_items}}', JSON.stringify(rfq.items, null, 2))
  .replace('{{quotations}}', JSON.stringify(rfq.quotations, null, 2));
```

---

## 🎨 前端管理界面（可选）

### 创建 AI 配置管理页面

```tsx
// app/admin/ai-config/page.tsx
export default function AIConfigPage() {
  const [config, setConfig] = useState(null);
  
  useEffect(() => {
    fetch('/api/config/rfq_quotation_analysis')
      .then(res => res.json())
      .then(data => setConfig(data.config_data));
  }, []);
  
  const handleSave = async () => {
    await fetch('/api/config/rfq_quotation_analysis', {
      method: 'PATCH',
      body: JSON.stringify(config)
    });
  };
  
  return (
    <div>
      <h1>RFQ AI 配置</h1>
      
      <Label>AI 模型</Label>
      <Select value={config?.model} onChange={...}>
        <option value="deepseek-chat">DeepSeek Chat</option>
        <option value="gpt-4">GPT-4</option>
      </Select>
      
      <Label>系统提示词</Label>
      <Textarea 
        value={config?.system_prompt}
        onChange={...}
        rows={10}
      />
      
      <Button onClick={handleSave}>保存</Button>
    </div>
  );
}
```

---

## 🆚 对比旧设计

### 旧设计（复杂）

```sql
-- 需要两个表 + 多个关联
ai_agents (id, name, model, temperature, ...)
  └─> agent_prompts (id, agent_id, system_prompt, user_prompt, version, ...)

-- 查询复杂
SELECT a.*, p.*
FROM ai_agents a
LEFT JOIN agent_prompts p ON p.agent_id = a.id AND p.is_active = true
WHERE a.name = 'rfq_quotation_analysis';
```

### 新设计（简单）⭐ - 参考 Zela CRM

```sql
-- 一个表搞定，字段清晰
app_config (
  id uuid,
  config_key varchar(100) UNIQUE,
  config_name varchar(200),
  config_value jsonb,
  config_type varchar(50),
  config_group varchar(50),
  is_active boolean,
  is_required boolean
)

-- 查询简单直接
SELECT config_value 
FROM app_config 
WHERE config_key = 'rfq_quotation_analysis' 
AND is_active = true;

-- 分组查询
SELECT config_key, config_name, config_value
FROM app_config
WHERE config_type = 'ai' 
AND config_group = 'prompt'
AND is_active = true;
```

**对比优势：**
- ✅ 减少 50% 的表（2个→1个）
- ✅ 减少 80% 的代码（无需复杂JOIN）
- ✅ 查询速度更快（单表查询）
- ✅ 更易维护（集中管理）
- ✅ 灵活扩展（JSONB存储）
- ✅ 清晰分组（config_type + config_group）

---

## 📋 预设配置

### AI 服务配置

```sql
INSERT INTO app_config (
  config_key,
  config_name,
  config_description,
  config_value,
  config_type,
  config_group,
  is_active,
  is_required
) VALUES (
  'ai_service_config',
  'AI服务配置',
  'AI解析服务的全局配置',
  '{
    "api_key": "",
    "base_url": "https://api.deepseek.com/v1",
    "model": "deepseek-chat",
    "temperature": 0.3,
    "max_tokens": 4000,
    "timeout": 30000,
    "retry_attempts": 3
  }'::jsonb,
  'ai',
  'service',
  true,
  true
);
```

### RFQ 提示词配置（存储在业务表中）

```sql
-- 注意：RFQ 提示词配置不存储在 app_config 中
-- 而是直接存储在 rfqs 表的 agent_config 字段
-- 这样每个 RFQ 可以有独立的提示词配置

-- 创建 RFQ 时设置 agent_config
INSERT INTO rfqs (
  rfq_number,
  title,
  agent_config
) VALUES (
  'RFQ-2025-001',
  'Electronics Components Inquiry',
  '{
    "enabled": true,
    "system_prompt": "你是专业的采购分析师...",
    "user_prompt_template": "分析RFQ {{rfq_number}}...",
    "variables": ["rfq_number", "rfq_items", "quotations"]
  }'::jsonb
);
```

### 客户 PO 解析（参考 Zela CRM）

```sql
-- 方法1: 在 customers 表中添加字段（客户级配置）
ALTER TABLE customers ADD COLUMN po_agent_config jsonb;

UPDATE customers
SET po_agent_config = '{
  "enabled": true,
  "auto_parse": false,
  "custom_prompt": "你是 {{customer_name}} 的PO解析助手..."
}'::jsonb
WHERE customer_code = 'BIHR';

-- 方法2: 使用 app_config 表（全局配置）
INSERT INTO app_config (
  config_key,
  config_name,
  config_value,
  config_type,
  config_group
) VALUES (
  'customer_po_parser',
  '客户PO解析配置',
  '{
    "enabled": true,
    "system_prompt": "你是PO解析助手...",
    "user_prompt_template": "解析PO: {{po_content}}"
  }'::jsonb,
  'ai',
  'prompt'
);
```

---

## 🔐 环境变量

```.env.local
# AI API 配置
AI_API_KEY=sk-xxx
AI_BASE_URL=https://api.deepseek.com/v1
```

---

## ⚡ 最佳实践

### 1. 提示词优化

```json
{
  "system_prompt": "简短明确的角色定义",
  "user_prompt_template": "包含清晰的指令和示例输出格式"
}
```

### 2. 变量命名规范

```
{{variable_name}}  - 使用双大括号
{{rfq_number}}     - 使用下划线分隔
{{customer_name}}  - 小写字母
```

### 3. 版本控制

```sql
-- 保存配置历史
INSERT INTO app_config_history
SELECT *, now() as archived_at
FROM app_config
WHERE id = 'rfq_quotation_analysis';

-- 更新配置
UPDATE app_config SET ... WHERE id = 'rfq_quotation_analysis';
```

### 4. 测试配置

```sql
-- 创建测试配置
INSERT INTO app_config VALUES (
  'rfq_quotation_analysis_test',
  'ai_prompt',
  '{ "enabled": true, ... }',
  'RFQ分析测试配置',
  false  -- 默认不启用
);
```

---

## 🐛 故障排查

### 1. AI 不工作

```sql
-- 检查配置是否启用
SELECT 
  config_data->>'enabled' as enabled,
  is_active
FROM app_config
WHERE id = 'rfq_quotation_analysis';

-- 结果应该都是 true
```

### 2. API Key 问题

```bash
# 检查环境变量
echo $AI_API_KEY

# 测试 API 连接
curl -X POST https://api.deepseek.com/v1/chat/completions \
  -H "Authorization: Bearer $AI_API_KEY" \
  -d '{"model":"deepseek-chat","messages":[{"role":"user","content":"test"}]}'
```

### 3. 提示词变量未替换

```typescript
// 检查变量列表
const variables = config.variables; // ["rfq_number", "rfq_items"]

// 确保所有变量都有值
console.log({ rfq_number, rfq_items });
```

---

## 📚 参考示例

### Zela CRM 的实现（客户级配置）

```sql
-- 在业务表中直接存储 JSONB 配置
UPDATE customers
SET po_agent_config = jsonb_build_object(
  'enabled', true,
  'auto_parse', false,
  'custom_prompt', '你是 BIHR 客户的专属 PO 解析助手。
  
  输入的PO文档内容：{{TEXT}}
  可用产品参考列表：{{PRODUCT_LIST}}
  
  请严格按照规则解析并输出JSON格式...'
)
WHERE customer_code = 'BIHR';

-- 查询简单
SELECT po_agent_config 
FROM customers 
WHERE customer_code = 'BIHR';
```

### WedoCRM 的实现（全局配置）

```sql
-- 方法1: AI 服务配置（全局）
INSERT INTO app_config (
  config_key,
  config_name,
  config_value,
  config_type,
  config_group
) VALUES (
  'ai_service_config',
  'AI服务配置',
  '{
    "api_key": "sk-xxx",
    "base_url": "https://api.deepseek.com/v1",
    "model": "deepseek-chat",
    "temperature": 0.3
  }'::jsonb,
  'ai',
  'service'
);

-- 方法2: RFQ AI 分析配置（业务专用）
INSERT INTO app_config (
  config_key,
  config_name,
  config_value,
  config_type,
  config_group
) VALUES (
  'rfq_quotation_analysis',
  'RFQ报价分析AI配置',
  '{
    "enabled": true,
    "system_prompt": "你是专业的采购分析师...",
    "user_prompt_template": "分析RFQ {{rfq_number}}..."
  }'::jsonb,
  'ai',
  'prompt'
);
```

### 两种方案对比

| 特性 | Zela CRM（客户级） | WedoCRM（全局） |
|------|-------------------|----------------|
| 配置位置 | 业务表中 | 专用配置表 |
| 适用场景 | 每个客户不同配置 | 全局统一配置 |
| 查询方式 | 直接从业务表读 | 从 app_config 读 |
| 灵活性 | 极高（每条记录独立） | 中等（全局共享） |
| 维护性 | 分散 | 集中 |
| 推荐场景 | 需要个性化配置 | 统一业务逻辑 |

**结论：** 
- 如果需要每个客户/项目有不同配置 → 使用 Zela CRM 方式（业务表 JSONB）
- 如果全局统一配置 → 使用 WedoCRM 方式（app_config 表）

---

## ✅ 总结

**新的 AI 配置系统：**
- ✅ 简单：一个表 + JSONB 字段
- ✅ 灵活：随时修改配置
- ✅ 高效：无需多表关联
- ✅ 易用：SQL 直接操作

**参考 Zela CRM 的设计，我们实现了更简洁的 AI 配置方案！** 🎉
