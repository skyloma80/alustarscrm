# RFQ Agent 快速开始

> 参考 Zela CRM 设计，为每个 RFQ 配置专属的 AI 分析策略

---

## 🚀 快速开始

### 1. 访问 Agent 配置

1. 进入任意 RFQ 详情页面
2. 点击 **"AI Agent"** Tab
3. 看到精美的配置界面

### 2. 配置步骤

#### Step 1: 启用 AI 分析
- 打开右上角的开关
- 页面会展开配置选项

#### Step 2: 选择 AI 模型（可选）
点击快捷按钮选择：
- **deepseek-chat** - 快速响应（2-5秒）推荐 ⭐
- **deepseek-reasoner** - 深度推理（50-100秒）
- **gpt-4** - OpenAI 高级模型
- **gpt-3.5-turbo** - OpenAI 快速模型

或手动输入模型名称

#### Step 3: 调整高级参数（可选）
点击 **"高级配置"** 展开：
- **Temperature**: 0-2，推荐 0.2-0.3
- **Max Tokens**: 推荐 4000-8000

#### Step 4: 自定义提示词（可选）
- **系统提示词**: 定义 AI 的角色和行为
- **用户提示词模板**: 自定义分析指令

#### Step 5: 保存配置
点击右下角 **"保存配置"** 按钮

---

## 📸 界面预览

```
┌─────────────────────────────────────────────┐
│ AI Agent 配置                    [智能助手]  │
│ 为 Electronics RFQ (RFQ-2025-001) 配置...  │
└─────────────────────────────────────────────┘

┌─────────────────────────────────────────────┐
│ 🤖 RFQ 比价分析 Agent         [已启用] [⚪]│
│ 智能分析供应商报价，推荐最优采购方案          │
├─────────────────────────────────────────────┤
│                                             │
│ AI 模型                                     │
│ ┌─────────────────────────────────────┐   │
│ │ deepseek-chat                       │   │
│ └─────────────────────────────────────┘   │
│                                             │
│ 常用模型示例：                               │
│ ┌──────────────────┐ ┌──────────────────┐│
│ │ deepseek-chat    │ │ deepseek-reasoner││
│ │ 快速响应(2-5秒)·推荐│ │ 深度推理(50-100秒)││
│ └──────────────────┘ └──────────────────┘│
│                                             │
│ [高级配置 ▸]                                │
│                                             │
│ 系统提示词                                   │
│ ┌─────────────────────────────────────┐   │
│ │ 你是专业的采购分析师...              │   │
│ └─────────────────────────────────────┘   │
│                                             │
│ 用户提示词模板                               │
│ ┌─────────────────────────────────────┐   │
│ │ 请分析RFQ {{rfq_number}}...         │   │
│ └─────────────────────────────────────┘   │
│                                             │
│ ✅ 已启用  ⚡ 模型: deepseek-chat          │
└─────────────────────────────────────────────┘

                              [保存配置]
```

---

## 💡 使用场景

### 场景 1: 电子元件采购
```sql
UPDATE rfqs SET agent_config = '{
  "enabled": true,
  "model": "deepseek-chat",
  "system_prompt": "你是电子元件采购专家，重点关注：\n1. 产品规格和认证\n2. 最小起订量(MOQ)\n3. 交货周期\n4. 价格竞争力"
}'::jsonb WHERE id = 'rfq-electronics-001';
```

### 场景 2: 工业设备采购
```sql
UPDATE rfqs SET agent_config = '{
  "enabled": true,
  "model": "deepseek-reasoner",
  "temperature": 0.1,
  "system_prompt": "你是工业设备采购专家，优先考虑：\n1. 质量和耐用性\n2. 售后服务和保修\n3. 交货时间\n4. 总拥有成本(TCO)"
}'::jsonb WHERE id = 'rfq-machinery-001';
```

### 场景 3: 批量原材料采购
```sql
UPDATE rfqs SET agent_config = '{
  "enabled": true,
  "system_prompt": "你是原材料采购专家，重点分析：\n1. 单价和总价\n2. 批量折扣\n3. 供应稳定性\n4. 物流成本"
}'::jsonb WHERE id = 'rfq-materials-001';
```

---

## 🔄 完整工作流程

### 1. 创建 RFQ
```
创建 RFQ → 添加产品 → 选择供应商
```

### 2. 配置 AI Agent
```
详情页 → AI Agent Tab → 配置提示词 → 保存
```

### 3. 发送询价
```
发送给供应商 → 等待报价
```

### 4. AI 分析
```
收到报价 → 比价页面 → 点击"AI智能分析"
```

### 5. 查看结果
```
总体推荐 → 产品级推荐 → 成本分析 → 风险评估
```

### 6. 生成订单
```
点击"生成采购订单" → 自动创建 PO
```

---

## 📊 配置优先级

1. **RFQ 级配置** (最高优先级)
   - 存储在 `rfqs.agent_config`
   - 每个 RFQ 独立配置

2. **默认配置** (后备)
   - 代码中的 `DEFAULT_CONFIG`
   - 当 RFQ 未配置时使用

3. **全局 AI 服务配置**
   - 存储在 `app_config` 表
   - API Key、Base URL 等

---

## 🎯 可用变量

在用户提示词模板中可使用：

| 变量 | 说明 | 示例 |
|------|------|------|
| `{{rfq_number}}` | RFQ 编号 | RFQ-2025-001 |
| `{{rfq_title}}` | RFQ 标题 | Electronics Components |
| `{{rfq_items}}` | 产品清单 JSON | [{...}, {...}] |
| `{{quotations}}` | 报价列表 JSON | [{...}, {...}] |

---

## ⚙️ 配置示例

### 基础配置
```json
{
  "enabled": true,
  "model": "deepseek-chat",
  "temperature": 0.3,
  "max_tokens": 4000
}
```

### 完整配置
```json
{
  "enabled": true,
  "model": "deepseek-chat",
  "temperature": 0.2,
  "max_tokens": 8000,
  "system_prompt": "你是专业的采购分析师...",
  "user_prompt_template": "请分析RFQ {{rfq_number}}...",
  "variables": ["rfq_number", "rfq_title", "rfq_items", "quotations"]
}
```

---

## 🔧 API 调用

### 更新配置
```typescript
// PATCH /api/rfqs_v2/[id]
await fetch(`/api/rfqs_v2/${rfqId}`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    agent_config: {
      enabled: true,
      model: 'deepseek-chat',
      system_prompt: '自定义提示词...'
    }
  })
});
```

### 触发 AI 分析
```typescript
// POST /api/rfqs_v2/[id]/analyze
await fetch(`/api/rfqs_v2/${rfqId}/analyze`, {
  method: 'POST'
});
```

---

## 📋 常见问题

### Q: 配置后立即生效吗？
A: 是的，保存后下次 AI 分析会使用新配置。

### Q: 可以为不同 RFQ 设置不同模型吗？
A: 可以！每个 RFQ 的配置完全独立。

### Q: 如果不配置会怎样？
A: 会使用代码中的默认配置。

### Q: 能否在 RFQ 发送后修改配置？
A: 可以！`agent_config` 在任何状态下都能修改。

### Q: 如何重置为默认配置？
A: 在 UI 中点击"重置为默认"按钮，或删除 `agent_config` 字段。

---

## 🎓 最佳实践

### 1. 根据业务类型定制
- 电子元件：关注规格和认证
- 工业设备：关注质量和服务
- 原材料：关注价格和稳定性

### 2. 选择合适的模型
- 日常采购：deepseek-chat（快速）
- 重要采购：deepseek-reasoner（深度）
- 复杂分析：gpt-4（高级）

### 3. 调整参数
- 精确分析：temperature = 0.1-0.2
- 创新建议：temperature = 0.3-0.5

### 4. 测试优化
- 使用历史 RFQ 测试不同配置
- 对比 AI 建议和实际决策
- 持续优化提示词

---

## 🔗 相关文档

- [RFQ Agent 配置指南](./RFQ_AGENT_CONFIG_GUIDE.md)
- [AI 配置使用指南](./AI_CONFIG_GUIDE.md)
- [RFQ 数据库架构](./database/RFQ_DATABASE_SCHEMA.md)

---

## ✅ 快速检查清单

开始使用前，确保：

- [ ] 已配置 `AI_API_KEY` 环境变量
- [ ] 已运行数据库迁移（包含 `agent_config` 字段）
- [ ] 已创建至少一个 RFQ
- [ ] RFQ 已收到至少 2 份报价
- [ ] 进入 RFQ 详情页 → AI Agent Tab

---

## 🎉 开始使用

1. 打开任意 RFQ 详情页
2. 点击 **"AI Agent"** Tab
3. 配置您的专属 AI 分析策略
4. 保存并开始智能比价！

**Enjoy! 🚀**
