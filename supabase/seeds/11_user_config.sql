-- ==========================================
-- 用户配置种子文件
-- ==========================================
-- 包含：邮箱配置、AI配置、邮件模板
-- 作用：db reset 后自动恢复配置
-- ==========================================

-- 为所有用户配置 SMTP
DO $$
DECLARE
  user_record RECORD;
  config_count INTEGER := 0;
BEGIN
  -- 遍历所有用户
  FOR user_record IN SELECT id, email FROM auth.users
  LOOP
    -- 为每个用户插入 SMTP 配置
    INSERT INTO public.user_settings (
      user_id,
      smtp_host,
      smtp_port,
      smtp_secure,
      smtp_user,
      smtp_pass,
      smtp_from,
      rfq_email_subject,
      rfq_email_company_name,
      rfq_email_greeting,
      rfq_email_intro,
      rfq_email_closing,
      rfq_email_signature,
      rfq_email_footer
    ) VALUES (
      user_record.id,
      -- SMTP 配置 (QQ邮箱)
      'smtp.qq.com',                    -- SMTP服务器
      465,                              -- 端口
      true,                             -- 使用TLS
      '271341794@qq.com',               -- 发件人邮箱
      'idbscmdwlmemcadf',               -- SMTP授权码
      '271341794@qq.com',               -- 发件人地址
      
      -- 邮件模板配置 (硬编码默认值)
      '报价邀请函: {rfq_number}',        -- 邮件主题模板
      'Alustars',                    -- 公司名称
      '尊敬的供应商，您好！',             -- 问候语
      '我们诚邀您为以下项目提供报价：',   -- 引言
      '请在截止日期前提供您的最优报价，如有疑问请随时联系我们。', -- 结束语
      '此致敬礼！',                      -- 签名
      '期待您的及时回复！如有任何疑问，欢迎随时联系我们。' -- 页脚
    )
    ON CONFLICT (user_id) DO UPDATE SET
      smtp_host = EXCLUDED.smtp_host,
      smtp_port = EXCLUDED.smtp_port,
      smtp_secure = EXCLUDED.smtp_secure,
      smtp_user = EXCLUDED.smtp_user,
      smtp_pass = EXCLUDED.smtp_pass,
      smtp_from = EXCLUDED.smtp_from,
      rfq_email_subject = EXCLUDED.rfq_email_subject,
      rfq_email_company_name = EXCLUDED.rfq_email_company_name,
      rfq_email_greeting = EXCLUDED.rfq_email_greeting,
      rfq_email_intro = EXCLUDED.rfq_email_intro,
      rfq_email_closing = EXCLUDED.rfq_email_closing,
      rfq_email_signature = EXCLUDED.rfq_email_signature,
      rfq_email_footer = EXCLUDED.rfq_email_footer,
      updated_at = NOW();
    
    config_count := config_count + 1;
    RAISE NOTICE '✅ 已为用户配置 SMTP: % (%)', user_record.email, user_record.id;
  END LOOP;

  RAISE NOTICE '✅ 共为 % 个用户配置了邮箱设置', config_count;

END $$;

-- ==================== 系统配置表 (app_config) ====================

-- AI 服务配置 (DeepSeek)
INSERT INTO public.app_config (config_key, config_name, config_value, config_type, config_description) VALUES
('ai_service_config', 'AI服务配置', '{
  "api_key": "sk-021b3319148b4aee8ef542fb0d2402b8",
  "api_base_url": "https://api.deepseek.com/v1",
  "default_model": "deepseek-chat",
  "default_temperature": 0.3,
  "default_max_tokens": 8192
}'::jsonb, 'ai', 'AI服务配置 (DeepSeek)')
ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- AI Agent - RFQ 分析提示词 (详细版本 - 从 global-rfq-agent.tsx 提取)
INSERT INTO public.app_config (config_key, config_name, config_value, config_type, config_description) VALUES
('rfq_analysis_prompt', 'RFQ分析提示词', jsonb_build_object('prompt', 
'你是一个专业的采购分析师，擅长比较供应商报价并提供最优采购建议。

# 分析以下RFQ报价：

RFQ编号：{{rfq_number}}
RFQ标题：{{rfq_title}}

## 产品清单：
{{rfq_items}}

## 供应商报价：
{{quotations}}

# 分析要求：
1. 为每个产品推荐最优供应商（综合考虑价格、交期、质量）
2. 如果不同产品的最优供应商不同，推荐混合采购方案
3. **计算推荐方案的总成本**：将每个产品的（推荐单价 × 数量）相加得到总价
4. 计算单一供应商方案的最低总价，并计算节省金额
5. 评估多供应商采购的风险

# 成本计算示例：
假设有2个产品：
- 产品A：100件，供应商1报价10元/件，供应商2报价8元/件 → 推荐供应商2，小计=8×100=800
- 产品B：50件，供应商1报价20元/件，供应商2报价25元/件 → 推荐供应商1，小计=20×50=1000
- **推荐方案总价** = 800 + 1000 = 1800
- 单一供应商最低总价 = min(供应商1总价, 供应商2总价)
- 节省金额 = 单一供应商最低总价 - 推荐方案总价

# 输出JSON格式：
{
  "overall_recommendation": {
    "best_supplier_id": "供应商ID或mixed（从输入中获取）",
    "best_supplier_name": "供应商名称或混合采购方案",
    "reason": "选择理由"
  },
  "item_recommendations": [
    {
      "item_name": "产品名称",
      "rfq_item_id": "RFQ产品项ID（从输入中获取）",
      "sku": "SKU（从输入中获取）",
      "best_supplier_id": "最优供应商ID（从输入中获取）",
      "best_supplier_name": "最优供应商名称",
      "best_quotation_id": "最优报价单ID（从输入中获取）",
      "best_quotation_item_id": "最优报价项ID（从输入中获取）",
      "unit_price": 最优单价数字,
      "quantity": 采购数量,
      "subtotal": 小计金额（单价×数量）,
      "reason": "选择理由",
      "alternatives": []
    }
  ],
  "cost_analysis": {
    "recommended_plan_total": 推荐方案总价（所有产品小计之和）,
    "single_supplier_min_total": 单一供应商最低总价,
    "savings": 节省金额,
    "savings_percentage": 节省百分比
  },
  "risk_assessment": {
    "multi_supplier_complexity": "多供应商管理复杂度评估",
    "recommendation": "综合建议"
  }
}

**重要约束：**
1. 所有ID字段（supplier_id, rfq_item_id, quotation_id等）必须从输入数据中原样复制，不要创造或翻译！
2. 所有价格必须从输入数据中原样复制，不要更改或计算错误！
3. recommended_plan_total 必须等于所有 item_recommendations 中 subtotal 的总和！'), 'ai', 'RFQ AI分析提示词 - 详细版')
ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- AI Agent - 产品提取提示词
INSERT INTO public.app_config (config_key, config_name, config_value, config_type, config_description) VALUES
('product_extraction_prompt', '产品提取提示词', '{
  "system_prompt": "你是一个专业的产品信息提取助手。从文档中提取产品名称、规格、数量等信息，输出 JSON 格式。",
  "user_prompt_template": "请从以下文档中提取产品信息：\n\n{document_content}\n\n要求：\n1. 提取产品名称、型号、规格、数量、单位\n2. 输出 JSON 数组格式\n3. 确保数据准确完整"
}'::jsonb, 'ai', '产品信息提取AI提示词')
ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- 邮件模板 - RFQ 默认模板 (从代码硬编码提取)
INSERT INTO public.app_config (config_key, config_name, config_value, config_type, config_description) VALUES
('email_template_rfq', 'RFQ邮件模板', '{
  "subject": "报价邀请函: {rfq_number}",
  "greeting": "尊敬的供应商，您好！",
  "intro": "我们诚邀您为以下项目提供报价：",
  "closing": "请在截止日期前提供您的最优报价，如有疑问请随时联系我们。",
  "signature": "此致敬礼！",
  "companyName": "AlustarsCRM",
  "footer": "期待您的及时回复！如有任何疑问，欢迎随时联系我们。"
}'::jsonb, 'email', 'RFQ邮件模板默认配置')
ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- 邮件模板 - 报价单默认模板
INSERT INTO public.app_config (config_key, config_name, config_value, config_type, config_description) VALUES
('email_template_quotation', '报价单邮件模板', '{
  "subject": "报价单: {quotation_number}",
  "greeting": "尊敬的客户，您好！",
  "intro": "感谢您的询价，我们很高兴为您提供以下报价：",
  "closing": "如有任何疑问，请随时与我们联系。期待与您的合作！",
  "signature": "此致敬礼！",
  "companyName": "AlustarsCRM",
  "footer": "本报价单有效期30天。"
}'::jsonb, 'email', '报价单邮件模板默认配置')
ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- 系统通知配置
INSERT INTO public.app_config (config_key, config_name, config_value, config_type, config_description) VALUES
('notification_enabled', '系统通知开关', 'true'::jsonb, 'system', '是否启用系统通知'),
('email_notification_enabled', '邮件通知开关', 'true'::jsonb, 'system', '是否启用邮件通知')
ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- ==================== 结束 ====================

-- 显示配置结果
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '============================================';
  RAISE NOTICE '✅ 用户配置导入完成';
  RAISE NOTICE '============================================';
  RAISE NOTICE '📧 SMTP配置: 271341794@qq.com (QQ邮箱)';
  RAISE NOTICE '🤖 AI配置: DeepSeek API';
  RAISE NOTICE '📝 邮件模板: 已导入默认模板';
  RAISE NOTICE '🎯 AI Agent: 已配置提示词';
  RAISE NOTICE '============================================';
  RAISE NOTICE '';
END $$;
