-- 供应商种子数据
-- 包含供应商基本信息和联系人信息

-- ==================== 供应商基本信息 ====================
INSERT INTO public.suppliers (
  id,
  supplier_number,
  name,
  name_cn,
  type,
  country,
  city,
  address,
  website,
  tax_id,
  rating,
  payment_term,
  currency,
  email,
  phone,
  tags,
  notes,
  is_active
) VALUES
-- 1. 东莞精密制造有限公司
(
  'sup-001',
  'SUP-20240101-0001',
  'Dongguan Precision Manufacturing Co., Ltd.',
  '东莞精密制造有限公司',
  'Manufacturer',
  'China',
  'Dongguan',
  'No. 88, Industrial Park, Nancheng District, Dongguan, Guangdong',
  'https://www.dgprecision.com',
  '91441900MA5XXXXX01',
  5,
  'T/T',
  'CNY',
  'sales@dgprecision.com',
  '+86 769 2288 8888',
  ARRAY['Verified', 'ISO9001', 'Top Supplier'],
  'Long-term strategic partner. Excellent quality control and on-time delivery.',
  true
),

-- 2. 深圳科技电子有限公司
(
  'sup-002',
  'SUP-20240102-0002',
  'Shenzhen Tech Electronics Co., Ltd.',
  '深圳科技电子有限公司',
  'Manufacturer',
  'China',
  'Shenzhen',
  'Building A, High-Tech Park, Nanshan District, Shenzhen, Guangdong',
  'https://www.sztech.com',
  '91440300MA5XXXXX02',
  4,
  'T/T',
  'CNY',
  'export@sztech.com',
  '+86 755 8888 9999',
  ARRAY['Electronics', 'R&D Capable'],
  'Specialized in electronic components and PCB assembly.',
  true
),

-- 3. 宁波国际贸易公司
(
  'sup-003',
  'SUP-20240103-0003',
  'Ningbo International Trading Co., Ltd.',
  '宁波国际贸易有限公司',
  'Trading Company',
  'China',
  'Ningbo',
  'Floor 15, International Trade Building, Yinzhou District, Ningbo, Zhejiang',
  'https://www.nbitc.com',
  '91330200MA5XXXXX03',
  4,
  'L/C',
  'USD',
  'business@nbitc.com',
  '+86 574 8765 4321',
  ARRAY['Trading', 'Import/Export'],
  'Experienced trading company with strong logistics network.',
  true
),

-- 4. Global Packaging Solutions Ltd. (越南)
(
  'sup-004',
  'SUP-20240104-0004',
  'Global Packaging Solutions Ltd.',
  '环球包装解决方案有限公司',
  'Manufacturer',
  'Vietnam',
  'Ho Chi Minh City',
  'Tan Thuan Export Processing Zone, District 7, Ho Chi Minh City',
  'https://www.globalpack.vn',
  'VN1234567890',
  3,
  'T/T',
  'USD',
  'info@globalpack.vn',
  '+84 28 3788 9999',
  ARRAY['Packaging', 'New Supplier'],
  'New supplier for packaging materials. Currently in trial phase.',
  true
),

-- 5. 义乌小商品批发中心
(
  'sup-005',
  'SUP-20240105-0005',
  'Yiwu Commodity Wholesale Center',
  '义乌小商品批发中心',
  'Wholesaler',
  'China',
  'Yiwu',
  'Market Zone 3, International Trade City, Yiwu, Zhejiang',
  'https://www.yiwuwholesale.com',
  '91330782MA5XXXXX05',
  4,
  'T/T',
  'CNY',
  'wholesale@yiwuwholesale.com',
  '+86 579 8555 6666',
  ARRAY['Wholesale', 'Small Commodities'],
  'Large variety of small commodities and promotional items.',
  true
),

-- 6. 广州服装制造有限公司
(
  'sup-006',
  'SUP-20240106-0006',
  'Guangzhou Garment Manufacturing Co., Ltd.',
  '广州服装制造有限公司',
  'Manufacturer',
  'China',
  'Guangzhou',
  'No. 168, Textile Industrial Park, Haizhu District, Guangzhou, Guangdong',
  'https://www.gzgarment.com',
  '91440100MA5XXXXX06',
  4,
  'T/T',
  'CNY',
  'orders@gzgarment.com',
  '+86 20 8888 7777',
  ARRAY['Apparel', 'OEM'],
  'Specialized in OEM garment manufacturing with competitive pricing.',
  true
),

-- 7. Taiwan Precision Components Inc. (台湾)
(
  'sup-007',
  'SUP-20240107-0007',
  'Taiwan Precision Components Inc.',
  '台湾精密零件股份有限公司',
  'Manufacturer',
  'Taiwan',
  'Taichung',
  '123 Industry Road, Taichung Industrial Park, Taiwan',
  'https://www.twprecision.com.tw',
  'TW12345678',
  5,
  'T/T',
  'USD',
  'sales@twprecision.com.tw',
  '+886 4 2358 9999',
  ARRAY['High Precision', 'Trusted', 'ISO Certified'],
  'Premium supplier for high-precision components. Excellent quality.',
  true
),

-- 8. 上海化工原料供应商
(
  'sup-008',
  'SUP-20240108-0008',
  'Shanghai Chemical Materials Supplier',
  '上海化工原料供应商',
  'Agent',
  'China',
  'Shanghai',
  'Room 1208, Chemical Building, Pudong New Area, Shanghai',
  'https://www.shchemical.com',
  '91310000MA5XXXXX08',
  3,
  'T/T',
  'CNY',
  'service@shchemical.com',
  '+86 21 6888 5555',
  ARRAY['Chemical', 'Agent'],
  'Agent for various chemical raw materials. Requires careful handling.',
  true
),

-- 9. Logistics Services International (香港)
(
  'sup-009',
  'SUP-20240109-0009',
  'Logistics Services International Ltd.',
  '国际物流服务有限公司',
  'Service Provider',
  'Hong Kong',
  'Hong Kong',
  'Unit 2808, International Commerce Centre, Kowloon, Hong Kong',
  'https://www.lsi-hk.com',
  'HK1234567',
  5,
  'Net 30',
  'USD',
  'cs@lsi-hk.com',
  '+852 2888 9999',
  ARRAY['Logistics', 'Trusted Partner'],
  'Our primary logistics partner. Excellent service and competitive rates.',
  true
),

-- 10. 青岛家具制造厂
(
  'sup-010',
  'SUP-20240110-0010',
  'Qingdao Furniture Manufacturing Factory',
  '青岛家具制造厂',
  'Manufacturer',
  'China',
  'Qingdao',
  'No. 56, Furniture Industrial Zone, Jiaozhou, Qingdao, Shandong',
  'https://www.qdfurniture.com',
  '91370200MA5XXXXX10',
  3,
  'T/T',
  'CNY',
  'export@qdfurniture.com',
  '+86 532 8666 7777',
  ARRAY['Furniture', 'New'],
  'New furniture supplier. Quality needs further evaluation.',
  true
)
ON CONFLICT (id) DO NOTHING;

-- ==================== 供应商联系人信息 ====================
INSERT INTO public.supplier_contacts (
  supplier_id,
  name,
  position,
  department,
  email,
  phone,
  mobile,
  wechat,
  whatsapp,
  is_primary,
  notes
) VALUES
-- 供应商 1 的联系人
('sup-001', 'Zhang Wei', 'Sales Manager', 'International Sales', 'zhang.wei@dgprecision.com', '+86 769 2288 8888', '+86 138 0000 1111', 'zhangwei_dg', NULL, true, 'Primary contact for all orders'),
('sup-001', 'Li Ming', 'Quality Manager', 'QC Department', 'li.ming@dgprecision.com', '+86 769 2288 8889', '+86 139 0000 2222', 'liming_qc', NULL, false, 'Contact for quality issues'),

-- 供应商 2 的联系人
('sup-002', 'Wang Fang', 'Export Manager', 'Export Department', 'wang.fang@sztech.com', '+86 755 8888 9999', '+86 138 1111 3333', 'wangfang_sz', '+86 138 1111 3333', true, 'Main point of contact'),
('sup-002', 'Chen Jian', 'Technical Director', 'R&D', 'chen.jian@sztech.com', '+86 755 8888 9998', '+86 139 2222 4444', NULL, NULL, false, 'Technical support and customization'),

-- 供应商 3 的联系人
('sup-003', 'Liu Yang', 'Business Manager', 'Trading Department', 'liu.yang@nbitc.com', '+86 574 8765 4321', '+86 138 3333 5555', 'liuyang_nb', NULL, true, 'Handles all trading matters'),
('sup-003', 'Zhou Min', 'Documentation Officer', 'Documentation', 'zhou.min@nbitc.com', '+86 574 8765 4322', '+86 139 4444 6666', NULL, NULL, false, 'Shipping documents and certificates'),

-- 供应商 4 的联系人
('sup-004', 'Nguyen Van A', 'Sales Director', 'Sales', 'nguyen@globalpack.vn', '+84 28 3788 9999', '+84 90 123 4567', NULL, '+84 90 123 4567', true, 'English and Vietnamese speaker'),

-- 供应商 5 的联系人
('sup-005', 'Huang Hai', 'Wholesale Manager', 'Sales', 'huang@yiwuwholesale.com', '+86 579 8555 6666', '+86 138 5555 7777', 'huanghai_yw', NULL, true, 'Knows the market very well'),

-- 供应商 6 的联系人
('sup-006', 'Zhao Qiang', 'Production Manager', 'Production', 'zhao@gzgarment.com', '+86 20 8888 7777', '+86 138 6666 8888', 'zhaoqiang_gz', NULL, true, 'Oversees all production'),
('sup-006', 'Wu Lan', 'Sample Coordinator', 'Sample Room', 'wu@gzgarment.com', '+86 20 8888 7778', '+86 139 7777 9999', 'wulan_samples', NULL, false, 'Contact for samples and mock-ups'),

-- 供应商 7 的联系人
('sup-007', 'Lin Mei-Ling', 'Sales Director', 'International Sales', 'lin@twprecision.com.tw', '+886 4 2358 9999', '+886 912 345 678', NULL, '+886 912 345 678', true, 'Fluent in English and Mandarin'),

-- 供应商 8 的联系人
('sup-008', 'Xu Peng', 'Sales Representative', 'Sales', 'xu@shchemical.com', '+86 21 6888 5555', '+86 138 8888 1111', 'xupeng_chem', NULL, true, 'Specialized in chemical products'),

-- 供应商 9 的联系人
('sup-009', 'David Chan', 'Account Manager', 'Client Services', 'david.chan@lsi-hk.com', '+852 2888 9999', '+852 9123 4567', NULL, '+852 9123 4567', true, 'Our dedicated account manager'),
('sup-009', 'Emily Wong', 'Operations Manager', 'Operations', 'emily.wong@lsi-hk.com', '+852 2888 9998', '+852 9234 5678', NULL, '+852 9234 5678', false, 'Handles operational issues'),

-- 供应商 10 的联系人
('sup-010', 'Ma Jun', 'Sales Manager', 'Export Sales', 'ma@qdfurniture.com', '+86 532 8666 7777', '+86 138 9999 2222', 'majun_furniture', NULL, true, 'New contact, building relationship');
