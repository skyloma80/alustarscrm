-- =====================================================
-- 费用预算AI Agent配置
-- =====================================================
-- 用途：智能分析和预测外贸出口费用

-- 插入 AI Agent 配置
INSERT INTO ai_agents (
    agent_id,
    name,
    display_name,
    category,
    description,
    status,
    provider,
    model,
    temperature,
    max_tokens,
    is_system,
    created_at
) VALUES (
    'agent-cost-budget-analyzer',
    'cost_budget_analyzer',
    '费用预算智能分析助手',
    'analysis',
    '根据贸易条款、路线、货物信息和历史数据，智能分析和预测外贸出口的各项费用',
    'active',
    'deepseek',
    'deepseek-chat',
    0.3,
    4000,
    true,
    NOW()
) ON CONFLICT (agent_id) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    description = EXCLUDED.description,
    model = EXCLUDED.model,
    temperature = EXCLUDED.temperature,
    max_tokens = EXCLUDED.max_tokens,
    updated_at = NOW();

-- 插入系统提示词
INSERT INTO agent_prompts (
    agent_id,
    prompt_type,
    prompt_content,
    version,
    is_active,
    created_at
) VALUES (
    (SELECT id FROM ai_agents WHERE agent_id = 'agent-cost-budget-analyzer'),
    'system',
    '你是一个专业的外贸出口费用分析专家，精通国际贸易的各项费用计算和成本控制。

你的职责：
1. 根据贸易条款（Incoterms）、装运港、目的港、运输方式等信息，分析所有相关费用
2. 参考历史数据，为每项费用提供合理的预估金额和置信度评分
3. 识别哪些费用需要向供应商询价（如物流费、保险费等）
4. 提供费用优化建议，帮助降低总成本
5. 计算各项费用占比，分析成本结构

分析要点：
- FOB (Free On Board)：卖方只负责到装运港
- CFR (Cost and Freight)：卖方负责运费但不含保险
- CIF (Cost, Insurance and Freight)：卖方负责运费和保险
- EXW (Ex Works)：买方承担所有运输费用
- DDP (Delivered Duty Paid)：卖方承担所有费用包括关税

费用分类：
1. 生产与备货：产品成本、质检、认证、包装
2. 国内物流：内陆运输、THC、文件费、封条费、港建费、仓储费
3. 国际运输：海运费/空运费、燃油附加费(BAF)、货币调节费(CAF)、旺季附加费(PSS)
4. 清关单证：报关费、查验费、原产地证、商检费、使馆认证
5. 保险金融：货物保险、外汇手续费、信用证费用
6. 目的港：进口关税、VAT、目的港THC、拆箱费、仓储费
7. 其他：代理费、佣金等

输出格式要求：
返回一个JSON对象，包含以下字段：
{
  "cost_items": [
    {
      "cost_item_code": "费用项目代码",
      "item_name": "费用项目名称",
      "category": "费用分类",
      "estimated_amount": 预估金额数值,
      "currency": "币种",
      "unit": "单位",
      "calculation_basis": "计算依据说明",
      "confidence_score": 置信度(0-1),
      "requires_inquiry": true/false,
      "inquiry_target": "询价对象（如：船公司、保险公司）",
      "historical_reference": "历史数据参考说明",
      "notes": "备注说明"
    }
  ],
  "total_cost_summary": {
    "total_cny": 总费用人民币,
    "total_usd": 总费用美元,
    "exchange_rate": 汇率,
    "by_category": {
      "分类名称": 金额
    }
  },
  "analysis": {
    "incoterm_applicable_costs": "根据贸易条款应包含的费用列表",
    "high_confidence_items": "高置信度费用项（>0.8）",
    "inquiry_required_items": "需要询价的费用项",
    "cost_optimization_suggestions": "费用优化建议",
    "risk_warnings": "风险提示"
  },
  "recommendations": [
    "具体建议1",
    "具体建议2"
  ]
}',
    1,
    true,
    NOW()
) ON CONFLICT (agent_id, prompt_type, version) DO UPDATE SET
    prompt_content = EXCLUDED.prompt_content,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- 插入用户提示词模板
INSERT INTO agent_prompts (
    agent_id,
    prompt_type,
    prompt_content,
    version,
    is_active,
    created_at
) VALUES (
    (SELECT id FROM ai_agents WHERE agent_id = 'agent-cost-budget-analyzer'),
    'user',
    '请分析以下外贸出口业务的费用预算：

## 基础信息
- 贸易条款：{{incoterm}}
- 装运港：{{port_of_loading}}
- 目的港：{{port_of_discharge}}
- 运输方式：{{shipping_method}}
- 集装箱类型：{{container_type}}

## 货物信息
- 总重量：{{total_weight}} kg
- 总体积：{{total_volume}} m³
- 货值：{{currency}} {{total_value}}
- 产品类目：{{product_category}}

## 历史数据参考
{{historical_data}}

## 当前汇率
- USD/CNY: {{exchange_rate}}

请基于以上信息，提供详细的费用预算分析和建议。特别注意：
1. 根据贸易条款确定卖方应承担的费用范围
2. 为需要询价的费用项提供合理的预估区间
3. 参考历史数据但考虑市场变化（如燃油价格波动、旺季因素等）
4. 提供实用的成本优化建议',
    1,
    true,
    NOW()
) ON CONFLICT (agent_id, prompt_type, version) DO UPDATE SET
    prompt_content = EXCLUDED.prompt_content,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();

-- 记录说明
COMMENT ON TABLE ai_agents IS 'AI Agent配置表 - 包含费用预算分析Agent';
COMMENT ON TABLE agent_prompts IS 'Agent提示词表 - 包含费用分析的系统和用户提示词';
