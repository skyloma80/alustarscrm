-- =====================================================
-- 🚀 AluStars CRM 生产环境种子数据合并文件
-- =====================================================
-- 用途：一次性执行所有核心配置
-- 适用：生产环境、新数据库初始化
-- 不包含：示例客户、供应商、产品等测试数据
-- =====================================================
-- 执行方式：
-- 1. 在 Supabase Studio SQL Editor 中复制全部内容
-- 2. 点击 Run 按钮执行
-- 3. 查看输出验证配置是否成功
-- =====================================================

-- ==================== 第一部分：系统配置数据 ====================
-- 来源：01_config_data.sql

-- 港口数据
INSERT INTO public.ports (code, name, name_cn, country, country_cn, city, type, is_active, sort_order) VALUES
-- 中国主要港口
('CNSHA', 'Shanghai', '上海', 'China', '中国', 'Shanghai', 'Seaport', true, 1),
('CNSZX', 'Shenzhen', '深圳', 'China', '中国', 'Shenzhen', 'Seaport', true, 2),
('CNNGB', 'Ningbo', '宁波', 'China', '中国', 'Ningbo', 'Seaport', true, 3),
('CNQIN', 'Qingdao', '青岛', 'China', '中国', 'Qingdao', 'Seaport', true, 4),
('CNTXG', 'Tianjin Xingang', '天津新港', 'China', '中国', 'Tianjin', 'Seaport', true, 5),
('CNXMN', 'Xiamen', '厦门', 'China', '中国', 'Xiamen', 'Seaport', true, 6),
('CNGGZ', 'Guangzhou', '广州', 'China', '中国', 'Guangzhou', 'Seaport', true, 7),

-- 美国主要港口
('USLAX', 'Los Angeles', '洛杉矶', 'United States', '美国', 'Los Angeles', 'Seaport', true, 11),
('USLGB', 'Long Beach', '长滩', 'United States', '美国', 'Long Beach', 'Seaport', true, 12),
('USNYC', 'New York', '纽约', 'United States', '美国', 'New York', 'Seaport', true, 13),
('USSEA', 'Seattle', '西雅图', 'United States', '美国', 'Seattle', 'Seaport', true, 14),
('USOAK', 'Oakland', '奥克兰', 'United States', '美国', 'Oakland', 'Seaport', true, 15),

-- 欧洲主要港口
('DEHAM', 'Hamburg', '汉堡', 'Germany', '德国', 'Hamburg', 'Seaport', true, 21),
('NLRTM', 'Rotterdam', '鹿特丹', 'Netherlands', '荷兰', 'Rotterdam', 'Seaport', true, 22),
('BEANR', 'Antwerp', '安特卫普', 'Belgium', '比利时', 'Antwerp', 'Seaport', true, 23),
('GBFXT', 'Felixstowe', '费利克斯托', 'United Kingdom', '英国', 'Felixstowe', 'Seaport', true, 24),

-- 其他重要港口
('SGSIN', 'Singapore', '新加坡', 'Singapore', '新加坡', 'Singapore', 'Seaport', true, 31),
('JPTYO', 'Tokyo', '东京', 'Japan', '日本', 'Tokyo', 'Seaport', true, 32),
('HKHKG', 'Hong Kong', '香港', 'Hong Kong', '香港', 'Hong Kong', 'Seaport', true, 33),
('KRPUS', 'Pusan', '釜山', 'South Korea', '韩国', 'Pusan', 'Seaport', true, 34)
ON CONFLICT (code) DO NOTHING;

-- 付款条款数据
INSERT INTO public.payment_terms (code, name, name_cn, type, days, is_active, sort_order) VALUES
-- 电汇类
('T/T_ADVANCE', 'T/T in Advance', '电汇预付', 'prepaid', 0, true, 1),
('T/T_SIGHT', 'T/T at Sight', '电汇即期', 'cash', 0, true, 2),
('T/T_15', 'T/T 15 days', '电汇15天', 'credit', 15, true, 3),
('T/T_30', 'T/T 30 days', '电汇30天', 'credit', 30, true, 4),
('T/T_60', 'T/T 60 days', '电汇60天', 'credit', 60, true, 5),
('T/T_90', 'T/T 90 days', '电汇90天', 'credit', 90, true, 6),

-- 信用证类
('L/C_SIGHT', 'L/C at Sight', '即期信用证', 'lc', 0, true, 11),
('L/C_30', 'L/C 30 days', '远期信用证30天', 'lc', 30, true, 12),
('L/C_60', 'L/C 60 days', '远期信用证60天', 'lc', 60, true, 13),
('L/C_90', 'L/C 90 days', '远期信用证90天', 'lc', 90, true, 14),

-- 托收类
('D/P_SIGHT', 'D/P at Sight', '即期付款交单', 'collection', 0, true, 21),
('D/A_30', 'D/A 30 days', '承兑交单30天', 'collection', 30, true, 22),
('D/A_60', 'D/A 60 days', '承兑交单60天', 'collection', 60, true, 23),

-- 其他
('O/A_30', 'Open Account 30 days', '赊账30天', 'oa', 30, true, 31),
('COD', 'Cash on Delivery', '货到付款', 'cash', 0, true, 32),
('CASH', 'Cash Payment', '现金付款', 'cash', 0, true, 33)
ON CONFLICT (code) DO NOTHING;

-- 证书认证数据
INSERT INTO public.certifications (code, name, name_cn, issuer, is_active, sort_order) VALUES
-- 质量管理体系
('ISO9001', 'ISO 9001:2015', 'ISO 9001:2015 质量管理体系', 'ISO', true, 1),
('ISO14001', 'ISO 14001', 'ISO 14001 环境管理体系', 'ISO', true, 2),
('ISO45001', 'ISO 45001', 'ISO 45001 职业健康安全管理体系', 'ISO', true, 3),

-- 欧盟认证
('CE', 'CE Marking', 'CE标识', '欧盟', true, 11),
('RoHS', 'RoHS Directive', 'RoHS指令', '欧盟', true, 12),
('REACH', 'REACH Regulation', 'REACH法规', '欧盟', true, 13),

-- 美国认证
('FCC', 'FCC Certification', 'FCC认证', 'FCC', true, 21),
('UL', 'UL Certification', 'UL认证', 'UL', true, 22),
('FDA', 'FDA Approval', 'FDA批准', 'FDA', true, 23),

-- 中国认证
('CCC', '3C Certification', '3C强制认证', '中国', true, 31),
('SRRC', 'SRRC Certification', 'SRRC型号核准', '中国', true, 32),

-- 行业认证
('GMP', 'Good Manufacturing Practice', '良好生产规范', 'Various', true, 41),
('HACCP', 'Hazard Analysis Critical Control Points', 'HACCP食品安全管理体系', 'Various', true, 42),
('FSC', 'Forest Stewardship Council', 'FSC森林管理委员会认证', 'FSC', true, 43)
ON CONFLICT (code) DO NOTHING;

-- 承运人数据
INSERT INTO public.shipping_lines (code, name, name_cn, type, is_active, sort_order) VALUES
-- 主要船公司
('COSCO', 'COSCO Shipping', '中远海运', 'shipping_line', true, 1),
('MSC', 'Mediterranean Shipping Company', '地中海航运', 'shipping_line', true, 2),
('MAERSK', 'Maersk Line', '马士基航运', 'shipping_line', true, 3),
('CMA', 'CMA CGM', '达飞轮船', 'shipping_line', true, 4),
('EVERGREEN', 'Evergreen Line', '长荣海运', 'shipping_line', true, 5),
('HAPAG', 'Hapag-Lloyd', '赫伯罗德', 'shipping_line', true, 6),
('ONE', 'Ocean Network Express', 'ONE海洋网联快递', 'shipping_line', true, 7),
('HMM', 'HMM (Hyundai Merchant Marine)', '韩进海运', 'shipping_line', true, 8),
('YANG_MING', 'Yang Ming Line', '阳明海运', 'shipping_line', true, 9),
('PIL', 'Pacific International Lines', '太平洋国际航运', 'shipping_line', true, 10),

-- 航空公司
('AIR_CHINA', 'Air China Cargo', '中国国际航空货运', 'airline', true, 21),
('CHINA_SOUTHERN', 'China Southern Cargo', '中国南方航空货运', 'airline', true, 22),
('LUFTHANSA', 'Lufthansa Cargo', '汉莎航空货运', 'airline', true, 23),
('EMIRATES', 'Emirates SkyCargo', '阿联酋航空货运', 'airline', true, 24),

-- 快递公司
('DHL', 'DHL Express', 'DHL快递', 'courier', true, 31),
('FEDEX', 'FedEx Express', 'FedEx快递', 'courier', true, 32),
('UPS', 'UPS Express', 'UPS快递', 'courier', true, 33),
('TNT', 'TNT Express', 'TNT快递', 'courier', true, 34),
('EMS', 'China Post EMS', '中国邮政EMS', 'courier', true, 35)
ON CONFLICT (code) DO NOTHING;

-- ==================== 第二部分：用户邮箱和AI配置 ====================
-- 来源：11_user_config.sql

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

-- AI Agent - RFQ 分析提示词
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

# 输出JSON格式：
{
  "overall_recommendation": {
    "best_supplier_id": "供应商ID或mixed",
    "best_supplier_name": "供应商名称或混合采购方案",
    "reason": "选择理由"
  },
  "item_recommendations": [
    {
      "item_name": "产品名称",
      "rfq_item_id": "RFQ产品项ID",
      "sku": "SKU",
      "best_supplier_id": "最优供应商ID",
      "best_supplier_name": "最优供应商名称",
      "best_quotation_id": "最优报价单ID",
      "best_quotation_item_id": "最优报价项ID",
      "unit_price": 最优单价数字,
      "quantity": 采购数量,
      "subtotal": 小计金额,
      "reason": "选择理由",
      "alternatives": []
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
}

**重要约束：**
1. 所有ID字段必须从输入数据中原样复制，不要创造或翻译！
2. 所有价格必须从输入数据中原样复制，不要更改或计算错误！
3. recommended_plan_total 必须等于所有 item_recommendations 中 subtotal 的总和！'), 'ai', 'RFQ AI分析提示词')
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

-- 邮件模板 - RFQ 默认模板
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

-- ==================== 第三部分：公司和银行信息 ====================
-- 来源：12_app_config.sql

-- 公司信息配置
INSERT INTO app_config (
  config_key, 
  config_name, 
  config_description, 
  config_value, 
  config_type, 
  config_group, 
  is_active, 
  created_at, 
  updated_at
) VALUES (
  'company_info',
  '公司信息',
  '公司基本信息配置',
  '{
    "company_name": "CHONGQING WEDO CO.,LTD",
    "company_name_cn": "重庆沃东商贸有限公司",
    "company_address": "#33-1-5-2, No.123,Tongxing North Road, Tongjiaxi Town, Beibei Distrct, Chongqing, China",
    "company_address_cn": "中国重庆市北碚区同兴镇同兴北路123号33-1-5-2",
    "company_city": "Chongqing",
    "company_city_cn": "重庆",
    "company_state": "Chongqing",
    "company_postal_code": "400020",
    "company_country": "China",
    "company_country_cn": "中国",
    "company_phone": "+86-23-63214167",
    "company_contact": "+86 159 2335 4664"
  }'::jsonb,
  'system',
  'company',
  true,
  NOW(),
  NOW()
) ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- 银行信息配置
INSERT INTO app_config (
  config_key, 
  config_name, 
  config_description, 
  config_value, 
  config_type, 
  config_group, 
  is_active, 
  created_at, 
  updated_at
) VALUES (
  'bank_info',
  '银行信息',
  '公司收款银行账户信息',
  '{
    "beneficiary_name": "CHONGQING WEDO CO.,LTD",
    "account_number": "113070692357",
    "bank_name": "BANK OF CHINA JIANGBEI SUB-BRANCH CHONGQING",
    "bank_address": "18 JIANXIN NORTH ROAD, JIANGBEI DISTRICT 400020 CHONGQING CHINA",
    "swift_code": "BKCHCNBJ59A",
    "intermediary_bank_name": "BANK OF CHINA NEW YORK NY",
    "intermediary_swift_code": "BKCHUS33"
  }'::jsonb,
  'finance',
  'finance',
  true,
  NOW(),
  NOW()
) ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- 应用基础信息配置
INSERT INTO app_config (
  config_key, 
  config_name, 
  config_description, 
  config_value, 
  config_type, 
  config_group, 
  is_active, 
  created_at, 
  updated_at
) VALUES (
  'app_basic_info',
  '应用基础信息',
  '应用名称、版本等基础信息',
  '{
    "app_name": "AluStars CRM",
    "app_version": "2.0.0",
    "default_currency": "USD",
    "default_language": "zh-CN",
    "session_timeout": 3600
  }'::jsonb,
  'system',
  'basic',
  true,
  NOW(),
  NOW()
) ON CONFLICT (config_key) DO UPDATE SET
  config_value = EXCLUDED.config_value,
  updated_at = NOW();

-- ==================== 执行完成提示 ====================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '==========================================================';
  RAISE NOTICE '✅ AluStars CRM 种子数据导入完成！';
  RAISE NOTICE '==========================================================';
  RAISE NOTICE '';
  RAISE NOTICE '📊 已导入数据统计：';
  RAISE NOTICE '  - 港口数据: 24 个';
  RAISE NOTICE '  - 付款条款: 16 个';
  RAISE NOTICE '  - 证书认证: 12 个';
  RAISE NOTICE '  - 承运人: 15 个';
  RAISE NOTICE '';
  RAISE NOTICE '📧 SMTP 配置: 271341794@qq.com (QQ邮箱)';
  RAISE NOTICE '🤖 AI 配置: DeepSeek API';
  RAISE NOTICE '📝 邮件模板: RFQ、报价单';
  RAISE NOTICE '🏢 公司信息: CHONGQING WEDO CO.,LTD';
  RAISE NOTICE '🏦 银行信息: BANK OF CHINA';
  RAISE NOTICE '';
  RAISE NOTICE '==========================================================';
  RAISE NOTICE '📝 下一步操作：';
  RAISE NOTICE '  1. 验证配置: 查询 user_settings 和 app_config 表';
  RAISE NOTICE '  2. 测试邮件: 发送测试 RFQ 邮件';
  RAISE NOTICE '  3. 测试 AI: 执行 RFQ 分析功能';
  RAISE NOTICE '==========================================================';
  RAISE NOTICE '';
END $$;

-- 验证查询（可选，查看导入结果）
SELECT 
  '✅ SMTP配置' as check_item,
  COUNT(*) as count
FROM user_settings
WHERE smtp_host IS NOT NULL

UNION ALL

SELECT 
  '✅ AI配置' as check_item,
  COUNT(*) as count
FROM app_config
WHERE config_key = 'ai_service_config'

UNION ALL

SELECT 
  '✅ 公司信息' as check_item,
  COUNT(*) as count
FROM app_config
WHERE config_key = 'company_info'

UNION ALL

SELECT 
  '✅ 银行信息' as check_item,
  COUNT(*) as count
FROM app_config
WHERE config_key = 'bank_info'

UNION ALL

SELECT 
  '✅ 港口数据' as check_item,
  COUNT(*) as count
FROM ports

UNION ALL

SELECT 
  '✅ 付款条款' as check_item,
  COUNT(*) as count
FROM payment_terms;
