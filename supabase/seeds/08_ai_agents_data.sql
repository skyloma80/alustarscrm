-- ==================== AI Agents 初始数据 ====================
-- 创建RFQ报价分析Agent

-- 插入RFQ报价分析Agent
INSERT INTO public.ai_agents (
    id,
    name,
    display_name,
    description,
    category,
    ai_provider,
    ai_model,
    ai_temperature,
    ai_max_tokens,
    status,
    version,
    usage_count,
    created_by,
    created_at,
    updated_at
) VALUES (
    'agent-rfq-quotation-analysis',
    'rfq_quotation_analysis',
    'RFQ报价分析助手',
    '分析多个供应商的报价，提供最优采购建议，支持跨供应商最优价格识别和混合采购方案',
    'analysis',
    'deepseek',
    'deepseek-chat',
    0.3,
    4000,
    'active',
    'v1.0',
    0,
    (SELECT id FROM auth.users LIMIT 1),
    NOW(),
    NOW()
) ON CONFLICT (id) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    description = EXCLUDED.description,
    ai_model = EXCLUDED.ai_model,
    ai_temperature = EXCLUDED.ai_temperature,
    ai_max_tokens = EXCLUDED.ai_max_tokens,
    updated_at = NOW();

-- 插入默认提示词模板（与代码中的提示词一致）
INSERT INTO public.agent_prompts (
    id,
    agent_id,
    system_prompt,
    user_prompt_template,
    prompt_variables,
    version,
    is_active,
    created_at
) VALUES (
    'prompt-rfq-quotation-analysis-default',
    'agent-rfq-quotation-analysis',
    '你是一个专业的采购分析专家。你的任务是分析多个供应商的报价，并提供最优的采购建议。

分析时请考虑以下因素：
1. 价格优势：单价、总价
2. 交货时间：lead time
3. 付款条件：payment terms
4. 运输条款：shipping terms
5. 供应商综合评价

对于每个产品，请推荐最优供应商，并说明理由。
如果不同产品有不同的最优供应商（比如A供应商的产品1价格更低，B供应商的产品2价格更低），请分别指出。

请以JSON格式返回分析结果，结构如下：
{
  "overall_recommendation": {
    "best_supplier_id": "供应商ID",
    "best_supplier_name": "供应商名称",
    "reason": "选择理由"
  },
  "item_recommendations": [
    {
      "item_name": "产品名称",
      "best_supplier_id": "供应商ID",
      "best_supplier_name": "供应商名称",
      "unit_price": 单价,
      "reason": "选择理由",
      "alternatives": [
        {
          "supplier_id": "其他供应商ID",
          "supplier_name": "其他供应商名称",
          "unit_price": 单价,
          "note": "说明"
        }
      ]
    }
  ],
  "cost_analysis": {
    "recommended_plan_total": 推荐方案总价,
    "single_supplier_min_total": 单一供应商最低总价,
    "savings": 节省金额,
    "savings_percentage": 节省百分比
  },
  "risk_assessment": {
    "multi_supplier_complexity": "多供应商管理复杂度评估",
    "recommendation": "综合建议"
  }
}',
    '请分析以下RFQ的供应商报价：

RFQ编号: {{rfq_number}}

需求产品：
{{rfq_items}}

供应商报价：
{{quotations}}

请提供详细的分析和建议。',
    '[
        {"name": "rfq_number", "description": "RFQ编号", "required": true},
        {"name": "rfq_items", "description": "RFQ产品列表", "required": true},
        {"name": "quotations", "description": "供应商报价数据", "required": true}
    ]'::jsonb,
    'v1.0',
    true,
    NOW()
) ON CONFLICT (id) DO UPDATE SET
    system_prompt = EXCLUDED.system_prompt,
    user_prompt_template = EXCLUDED.user_prompt_template,
    prompt_variables = EXCLUDED.prompt_variables,
    is_active = EXCLUDED.is_active;
