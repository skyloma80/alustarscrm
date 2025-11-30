# 清理旧 AI Agents 系统

> 旧的 AI Agents 系统已废弃，改用新的 RFQ Agent 设计（存储在 `rfqs.agent_config` 字段）

---

## 🎯 清理原因

1. **设计改进**：新设计将 Agent 配置存储在业务表中（`rfqs.agent_config`），更灵活、更易维护
2. **功能重复**：旧系统与新的 `app_config` 表功能重叠
3. **简化架构**：减少表数量，降低系统复杂度

---

## 🗑️ 需要清理的内容

### 1. **数据库表** (在 `01_complete_schema.sql`)

| 表名 | 用途 | 状态 |
|------|------|------|
| `ai_agents` | AI Agent 配置表 | ⏳ 待删除 |
| `agent_prompts` | Agent 提示词表 | ⏳ 待删除 |
| `agent_executions` | Agent 执行记录表 | ⏳ 待删除 |
| `agent_use_cases` | Agent 用例表 | ⏳ 待删除 |

**相关内容**:
- 表定义 (CREATE TABLE)
- 主键和唯一约束
- 索引 (idx_agent_*)
- 外键约束
- RLS 策略
- 权限授予
- 表注释

### 2. **API 路由** (需要删除整个目录)

```
app/api/ai/
├── agents/                    ⏳ 删除
│   ├── route.ts              (Agent 列表 API)
│   └── [id]/
│       ├── route.ts          (Agent 详情 API)
│       └── prompts/
│           └── route.ts      (Agent 提示词 API)
├── agent/                     ⏳ 删除
│   └── execute/
│       └── route.ts          (Agent 执行 API)
└── test/                      ⏳ 删除
    └── product-analysis/
        └── route.ts          (测试 API)
```

### 3. **前端页面** (需要删除整个目录)

```
app/
└── ai-agents/                 ⏳ 删除
    └── page.tsx              (AI Agents 管理页面)
```

### 4. **导航链接** (需要更新)

```
components/layout/
└── main-layout.tsx            ⚠️ 移除 AI Agents 导航项
```

### 5. **Seed 数据** (如果有)

```
supabase/seeds/
└── 05_ai_agents_data.sql     ⏳ 删除或清空
```

---

## ✅ 清理步骤

### Step 1: 数据库清理

**已创建**: `supabase/migrations/03_cleanup_old_ai_agents.sql`

```bash
# 如果是新数据库，直接运行迁移
supabase db reset

# 如果是已有数据库，手动执行清理脚本
supabase db execute -f supabase/migrations/03_cleanup_old_ai_agents.sql
```

或者手动清理 `01_complete_schema.sql`：

删除以下表的所有相关内容：
- `agent_executions` - 约 130 行代码
- `agent_prompts` - 约 120 行代码
- `agent_use_cases` - 约 100 行代码
- `ai_agents` - 约 110 行代码

**包括**:
- 表定义
- 约束和索引
- RLS 策略
- 权限授予

### Step 2: 删除 API 路由

```bash
# 删除整个 api/ai 目录（如果没有其他需要的 AI API）
rm -rf app/api/ai/agents
rm -rf app/api/ai/agent
rm -rf app/api/ai/test
```

或者保留 `app/api/ai` 目录结构，只删除旧的 Agent 相关路由。

### Step 3: 删除前端页面

```bash
# 删除 AI Agents 管理页面
rm -rf app/ai-agents
```

### Step 4: 更新导航

修改 `components/layout/main-layout.tsx`，移除 AI Agents 导航项：

```typescript
// 删除或注释掉这部分
{
  name: "AI Agents",
  href: "/ai-agents",
  icon: Bot,
  current: pathname === "/ai-agents",
},
```

### Step 5: 清理 Seed 数据

检查并清理 `supabase/seeds/05_ai_agents_data.sql`：

```bash
# 如果文件只包含 AI Agent 数据，直接删除
rm supabase/seeds/05_ai_agents_data.sql

# 或者清空文件内容
echo "-- AI Agents seed data removed" > supabase/seeds/05_ai_agents_data.sql
```

---

## 🔄 新的 AI Agent 设计

### 存储位置

**RFQ Agent 配置** → `rfqs.agent_config` (JSONB 字段)

```sql
-- RFQ 表中的 agent_config 字段
ALTER TABLE rfqs ADD COLUMN agent_config JSONB;

-- 示例数据
UPDATE rfqs SET agent_config = '{
  "enabled": true,
  "model": "deepseek-chat",
  "temperature": 0.3,
  "system_prompt": "你是专业的采购分析师...",
  "user_prompt_template": "请分析RFQ {{rfq_number}}..."
}'::jsonb WHERE id = 'rfq-001';
```

### 使用方式

```typescript
// 读取配置
const { data: rfq } = await supabase
  .from('rfqs')
  .select('agent_config')
  .eq('id', rfqId)
  .single();

const config = rfq.agent_config || DEFAULT_CONFIG;

// 保存配置
await supabase
  .from('rfqs')
  .update({ agent_config: newConfig })
  .eq('id', rfqId);
```

### 配置界面

- 📄 **组件**: `components/rfq/rfq-agent-config.tsx`
- 📄 **页面**: RFQ 详情页的 "AI Agent" Tab
- 📖 **文档**: `docs/RFQ_AGENT_CONFIG_GUIDE.md`

---

## 📊 清理对比

### 旧设计 (复杂) ❌

```
表：4 个（ai_agents, agent_prompts, agent_executions, agent_use_cases）
API：3+ 个路由
页面：1 个管理页面
代码量：~2000+ 行
维护成本：高
```

### 新设计 (简洁) ✅

```
表：0 个（使用业务表的 JSONB 字段）
API：集成在 RFQ API 中
页面：集成在 RFQ 详情页
代码量：~300 行
维护成本：低
```

**优势**:
- ✅ 配置与业务数据一起存储，查询更高效
- ✅ 不需要额外的关联查询
- ✅ 配置灵活，可以随时调整
- ✅ 代码更简洁，易于维护

---

## ⚠️ 注意事项

### 1. 数据备份

清理前请备份数据（如果有重要的执行记录）：

```sql
-- 备份 agent_executions 表
CREATE TABLE agent_executions_backup AS SELECT * FROM agent_executions;

-- 导出为 CSV
COPY agent_executions TO '/tmp/agent_executions_backup.csv' CSV HEADER;
```

### 2. 检查依赖

确认没有其他代码依赖这些表：

```bash
# 搜索代码中的引用
grep -r "ai_agents" app/
grep -r "agent_prompts" app/
grep -r "agent_executions" app/
```

### 3. 渐进式清理

如果不确定，可以分步清理：

1. ✅ 先删除前端页面和 API
2. ✅ 测试系统是否正常
3. ✅ 最后删除数据库表

---

## 📋 清理检查清单

### 数据库

- [ ] 运行 `03_cleanup_old_ai_agents.sql` 迁移
- [ ] 或手动从 `01_complete_schema.sql` 删除以下表：
  - [ ] `agent_executions` 表及相关内容
  - [ ] `agent_prompts` 表及相关内容
  - [ ] `agent_use_cases` 表及相关内容
  - [ ] `ai_agents` 表及相关内容

### API 路由

- [ ] 删除 `app/api/ai/agents/` 目录
- [ ] 删除 `app/api/ai/agent/` 目录
- [ ] 删除 `app/api/ai/test/` 目录

### 前端页面

- [ ] 删除 `app/ai-agents/` 目录
- [ ] 更新 `components/layout/main-layout.tsx` 移除导航项

### Seed 数据

- [ ] 清理或删除 `supabase/seeds/05_ai_agents_data.sql`

### 测试

- [ ] 确认 RFQ 功能正常
- [ ] 确认新的 RFQ Agent 配置功能正常
- [ ] 确认导航菜单正常

---

## 🎉 清理后的系统

**更简洁**:
- 数据库表减少 4 个
- API 路由减少 3+ 个
- 代码减少 ~2000 行

**更高效**:
- 查询速度更快（不需要关联查询）
- 配置更新更简单

**更易维护**:
- 配置与业务逻辑集成
- 代码更易理解

---

## 📖 相关文档

- [RFQ Agent 配置指南](./RFQ_AGENT_CONFIG_GUIDE.md)
- [RFQ Agent 快速开始](./RFQ_AGENT_QUICK_START.md)
- [AI 配置使用指南](./AI_CONFIG_GUIDE.md)
- [系统清理记录](./CLEANUP_LEGACY_SYSTEM.md)

---

## 📝 清理日期

**日期**: 2025-01-28  
**操作人**: AI Assistant  
**原因**: 简化系统架构，改用新的 RFQ Agent 设计

---

**准备好清理了吗？** 🚀

建议先备份数据，然后按照上面的步骤逐步清理。如有问题随时咨询！
