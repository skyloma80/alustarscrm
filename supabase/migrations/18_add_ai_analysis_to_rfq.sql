-- ==================== 为RFQ记录表添加AI分析结果字段 ====================
-- 生成时间：2025-11-17
-- 说明：添加ai_analysis字段用于保存AI智能采购分析结果

-- 添加AI分析结果字段
ALTER TABLE public.rfq_records 
ADD COLUMN IF NOT EXISTS ai_analysis JSONB;

-- 添加AI分析时间字段
ALTER TABLE public.rfq_records 
ADD COLUMN IF NOT EXISTS ai_analyzed_at TIMESTAMPTZ;

-- 添加索引以便查询有AI分析的RFQ
CREATE INDEX IF NOT EXISTS idx_rfq_records_ai_analyzed 
ON public.rfq_records(ai_analyzed_at DESC) 
WHERE ai_analysis IS NOT NULL;

-- 添加注释
COMMENT ON COLUMN public.rfq_records.ai_analysis IS 'AI智能采购分析结果，包含总体推荐、产品级推荐、成本分析和风险评估';
COMMENT ON COLUMN public.rfq_records.ai_analyzed_at IS 'AI分析执行时间，用于跟踪分析历史';

-- AI分析结果JSON结构示例：
/*
{
  "overall_recommendation": {
    "best_supplier_id": "sup-001",
    "best_supplier_name": "供应商A",
    "reason": "综合评估最优"
  },
  "item_recommendations": [
    {
      "item_name": "产品名称",
      "best_supplier_id": "sup-001",
      "best_supplier_name": "供应商A",
      "unit_price": 100.00,
      "reason": "价格最优",
      "alternatives": [
        {
          "supplier_id": "sup-002",
          "supplier_name": "供应商B",
          "unit_price": 105.00,
          "note": "交货期更短"
        }
      ]
    }
  ],
  "cost_analysis": {
    "recommended_plan_total": 85000.00,
    "single_supplier_min_total": 100000.00,
    "savings": 15000.00,
    "savings_percentage": 15.0
  },
  "risk_assessment": {
    "multi_supplier_complexity": "中等复杂度",
    "recommendation": "建议采用混合采购方案"
  },
  "analysis_metadata": {
    "model": "deepseek-chat",
    "temperature": 0.3,
    "analyzed_at": "2025-11-17T10:00:00Z",
    "version": "v1.0"
  }
}
*/
