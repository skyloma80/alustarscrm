-- WedoCRM 系统设置数据种子文件
-- 包含公司信息等系统级配置

-- ==================== 公司信息设置 ====================
INSERT INTO public.system_settings (key, value, category, description) VALUES
-- 公司名称
('company_name', 'WedoCRM Trading Co., Ltd.', 'Company', '公司英文名称'),
('company_name_cn', 'WedoCRM 贸易有限公司', 'Company', '公司中文名称'),

-- 公司地址
('company_address', '123 Business Street, Suite 100', 'Company', '公司英文地址'),
('company_address_cn', '商业街123号100室', 'Company', '公司中文地址'),

-- 公司城市
('company_city', 'Shanghai', 'Company', '公司所在城市（英文）'),
('company_city_cn', '上海', 'Company', '公司所在城市（中文）'),

-- 公司省份/州
('company_state', 'Shanghai', 'Company', '公司所在省份/州'),

-- 公司邮编
('company_postal_code', '200000', 'Company', '公司邮政编码'),

-- 公司国家
('company_country', 'China', 'Company', '公司所在国家（英文）'),
('company_country_cn', '中国', 'Company', '公司所在国家（中文）'),

-- 公司联系方式
('company_phone', '+86-21-12345678', 'Company', '公司电话'),
('company_contact', '采购部', 'Company', '公司联系人/部门')

ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    description = EXCLUDED.description,
    updated_at = NOW();

