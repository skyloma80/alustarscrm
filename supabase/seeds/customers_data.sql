-- 客户种子数据
-- 包含客户基本信息和联系人信息

-- ==================== 客户基本信息 ====================
INSERT INTO public.customers (
  id,
  customer_number,
  name,
  name_cn,
  type,
  industry,
  country,
  city,
  address,
  website,
  tax_id,
  rating,
  credit_limit,
  payment_term,
  currency,
  email,
  phone,
  source,
  tags,
  notes,
  owner_id,
  created_by
) VALUES
-- 1. American Retail Chain
(
  'cus-001',
  'CUS-20240101-0001',
  'American Retail Solutions Inc.',
  '美国零售解决方案公司',
  'Key Account',
  'Retail',
  'United States',
  'Los Angeles',
  '123 Commerce Street, Los Angeles, CA 90001',
  'https://www.amretail.com',
  'US123456789',
  5,
  500000,
  'Net 60',
  'USD',
  'procurement@amretail.com',
  '+1 213 555 0100',
  'Exhibition',
  ARRAY['VIP', 'Key Account', 'Long-term'],
  'Major retail chain with stores across the US. Stable and reliable partner.',
  (SELECT id FROM auth.users LIMIT 1),
  (SELECT id FROM auth.users LIMIT 1)
),

-- 2. European Import Company
(
  'cus-002',
  'CUS-20240102-0002',
  'Euro Import & Distribution GmbH',
  '欧洲进口与分销有限公司',
  'Customer',
  'Import/Export',
  'Germany',
  'Hamburg',
  'Hafen Strasse 45, 20459 Hamburg',
  'https://www.euroimport.de',
  'DE987654321',
  4,
  300000,
  'L/C',
  'EUR',
  'orders@euroimport.de',
  '+49 40 1234 5678',
  'Website',
  ARRAY['European Market', 'Reliable'],
  'Established importer with good payment history. Focus on quality products.',
  (SELECT id FROM auth.users LIMIT 1),
  (SELECT id FROM auth.users LIMIT 1)
),

-- 3. UK Online Retailer
(
  'cus-003',
  'CUS-20240103-0003',
  'British E-Commerce Ltd.',
  '英国电子商务有限公司',
  'Customer',
  'E-commerce',
  'United Kingdom',
  'London',
  '88 Oxford Street, London W1D 1BS',
  'https://www.brit-ecom.co.uk',
  'GB123456789',
  5,
  400000,
  'Net 30',
  'GBP',
  'purchasing@brit-ecom.co.uk',
  '+44 20 7946 0958',
  'Social Media',
  ARRAY['E-commerce', 'Fast Growing'],
  'Fast-growing online retailer. High order frequency with good margins.',
  (SELECT id FROM auth.users LIMIT 1),
  (SELECT id FROM auth.users LIMIT 1)
),

-- 4. Japanese Trading Company
(
  'cus-004',
  'CUS-20240104-0004',
  'Tokyo Trading Corporation',
  '东京贸易株式会社',
  'Key Account',
  'Trading',
  'Japan',
  'Tokyo',
  '1-2-3 Marunouchi, Chiyoda-ku, Tokyo 100-0005',
  'https://www.tokyo-trading.co.jp',
  'JP1234567890',
  5,
  600000,
  'L/C',
  'JPY',
  'business@tokyo-trading.co.jp',
  '+81 3 1234 5678',
  'Referral',
  ARRAY['VIP', 'Trusted', 'High Volume'],
  'Premium customer with large order volumes. Very detail-oriented.',
  (SELECT id FROM auth.users LIMIT 1),
  (SELECT id FROM auth.users LIMIT 1)
),

-- 5. Australian Distributor
(
  'cus-005',
  'CUS-20240105-0005',
  'Sydney Distribution Pty Ltd',
  '悉尼分销有限公司',
  'Customer',
  'Distribution',
  'Australia',
  'Sydney',
  '456 George Street, Sydney NSW 2000',
  'https://www.syddist.com.au',
  'AU987654321',
  4,
  250000,
  'Net 45',
  'AUD',
  'sales@syddist.com.au',
  '+61 2 9876 5432',
  'Exhibition',
  ARRAY['Australia', 'Distributor'],
  'Growing distributor in Australian market. Good potential.',
  (SELECT id FROM auth.users LIMIT 1),
  (SELECT id FROM auth.users LIMIT 1)
),

-- 6. Canadian Wholesaler
(
  'cus-006',
  'CUS-20240106-0006',
  'Canada Wholesale Group',
  '加拿大批发集团',
  'Customer',
  'Wholesale',
  'Canada',
  'Toronto',
  '789 Bay Street, Toronto, ON M5G 2R3',
  'https://www.canwholesale.ca',
  'CA123456789',
  4,
  200000,
  'T/T',
  'CAD',
  'orders@canwholesale.ca',
  '+1 416 555 0200',
  'Website',
  ARRAY['Wholesale', 'Retail'],
  'Serves both wholesale and retail markets in Canada.',
  (SELECT id FROM auth.users LIMIT 1),
  (SELECT id FROM auth.users LIMIT 1)
),

-- 7. Singapore Retailer
(
  'cus-007',
  'CUS-20240107-0007',
  'Singapore Lifestyle Stores Pte Ltd',
  '新加坡生活方式商店私人有限公司',
  'Customer',
  'Retail',
  'Singapore',
  'Singapore',
  '100 Orchard Road, #05-01 Singapore 238840',
  'https://www.sglifestyle.com.sg',
  'SG987654321',
  5,
  350000,
  'Net 30',
  'SGD',
  'procurement@sglifestyle.com.sg',
  '+65 6123 4567',
  'Referral',
  ARRAY['Premium', 'Singapore'],
  'High-end lifestyle stores. Focus on quality and branding.',
  (SELECT id FROM auth.users LIMIT 1),
  (SELECT id FROM auth.users LIMIT 1)
),

-- 8. Middle East Importer
(
  'cus-008',
  'CUS-20240108-0008',
  'Dubai Import & Export LLC',
  '迪拜进出口有限责任公司',
  'Customer',
  'Import/Export',
  'United Arab Emirates',
  'Dubai',
  'Office 1234, Business Bay, Dubai, UAE',
  'https://www.dubaiimex.ae',
  'AE123456789',
  3,
  300000,
  'L/C',
  'USD',
  'info@dubaiimex.ae',
  '+971 4 123 4567',
  'Exhibition',
  ARRAY['Middle East', 'New Market'],
  'New customer in Middle East market. Building relationship.',
  (SELECT id FROM auth.users LIMIT 1),
  (SELECT id FROM auth.users LIMIT 1)
),

-- 9. Korean Department Store
(
  'cus-009',
  'CUS-20240109-0009',
  'Seoul Department Store Co., Ltd.',
  '首尔百货商店有限公司',
  'Key Account',
  'Retail',
  'South Korea',
  'Seoul',
  '123 Gangnam-daero, Gangnam-gu, Seoul 06000',
  'https://www.seouldepart.co.kr',
  'KR123456789',
  5,
  550000,
  'Net 60',
  'KRW',
  'buying@seouldepart.co.kr',
  '+82 2 1234 5678',
  'Cold Call',
  ARRAY['VIP', 'Department Store', 'Premium'],
  'Prestigious department store chain. Requires high quality standards.',
  (SELECT id FROM auth.users LIMIT 1),
  (SELECT id FROM auth.users LIMIT 1)
),

-- 10. Mexican Distributor
(
  'cus-010',
  'CUS-20240110-0010',
  'Mexico Distribution Network S.A.',
  '墨西哥分销网络股份公司',
  'Prospect',
  'Distribution',
  'Mexico',
  'Mexico City',
  'Av. Insurgentes Sur 1234, CDMX 03900',
  'https://www.mexdist.com.mx',
  'MX987654321',
  0,
  0,
  'T/T',
  'USD',
  'contact@mexdist.com.mx',
  '+52 55 1234 5678',
  'Website',
  ARRAY['Prospect', 'Latin America'],
  'New prospect. Currently in negotiation phase.',
  (SELECT id FROM auth.users LIMIT 1),
  (SELECT id FROM auth.users LIMIT 1)
)
ON CONFLICT (id) DO NOTHING;

-- ==================== 客户联系人信息 ====================
INSERT INTO public.customer_contacts (
  customer_id,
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
-- 客户 1 的联系人
('cus-001', 'John Smith', 'Procurement Director', 'Purchasing', 'john.smith@amretail.com', '+1 213 555 0100', '+1 213 555 0101', NULL, '+1 213 555 0101', true, 'Main decision maker for all purchases'),
('cus-001', 'Sarah Johnson', 'Buyer', 'Purchasing', 'sarah.j@amretail.com', '+1 213 555 0102', '+1 213 555 0103', NULL, '+1 213 555 0103', false, 'Day-to-day purchase orders'),

-- 客户 2 的联系人
('cus-002', 'Hans Mueller', 'Managing Director', 'Management', 'hans.mueller@euroimport.de', '+49 40 1234 5678', '+49 172 123 4567', NULL, '+49 172 123 4567', true, 'Final approval authority'),
('cus-002', 'Anna Schmidt', 'Import Manager', 'Operations', 'anna.schmidt@euroimport.de', '+49 40 1234 5679', '+49 173 234 5678', NULL, NULL, false, 'Handles import documentation'),

-- 客户 3 的联系人
('cus-003', 'David Brown', 'Head of Procurement', 'Buying', 'david.brown@brit-ecom.co.uk', '+44 20 7946 0958', '+44 7700 900 123', NULL, '+44 7700 900 123', true, 'Very responsive, prefers email'),
('cus-003', 'Emma Wilson', 'Category Manager', 'Product', 'emma.wilson@brit-ecom.co.uk', '+44 20 7946 0959', '+44 7700 900 124', NULL, NULL, false, 'Handles product selection'),

-- 客户 4 的联系人
('cus-004', 'Tanaka Hiroshi', 'General Manager', 'Business Development', 'h.tanaka@tokyo-trading.co.jp', '+81 3 1234 5678', '+81 90 1234 5678', NULL, NULL, true, 'Speaks English and Japanese. Very professional'),
('cus-004', 'Sato Yuki', 'Purchasing Officer', 'Purchasing', 'y.sato@tokyo-trading.co.jp', '+81 3 1234 5679', '+81 90 2345 6789', NULL, NULL, false, 'Handles daily orders and follow-ups'),

-- 客户 5 的联系人
('cus-005', 'Michael Anderson', 'Operations Manager', 'Operations', 'm.anderson@syddist.com.au', '+61 2 9876 5432', '+61 412 345 678', NULL, '+61 412 345 678', true, 'Available during Australian business hours'),

-- 客户 6 的联系人
('cus-006', 'Robert Martin', 'Buyer', 'Purchasing', 'r.martin@canwholesale.ca', '+1 416 555 0200', '+1 416 555 0201', NULL, '+1 416 555 0201', true, 'Prefers detailed product specifications'),
('cus-006', 'Jennifer Lee', 'Quality Controller', 'QC', 'j.lee@canwholesale.ca', '+1 416 555 0202', '+1 416 555 0203', NULL, NULL, false, 'Very strict on quality standards'),

-- 客户 7 的联系人
('cus-007', 'Tan Wei Ming', 'Merchandise Manager', 'Merchandising', 'wm.tan@sglifestyle.com.sg', '+65 6123 4567', '+65 9123 4567', NULL, '+65 9123 4567', true, 'Focus on trendy and premium products'),
('cus-007', 'Linda Ng', 'Store Manager', 'Retail Operations', 'linda.ng@sglifestyle.com.sg', '+65 6123 4568', '+65 9234 5678', NULL, '+65 9234 5678', false, 'Feedback from stores'),

-- 客户 8 的联系人
('cus-008', 'Ahmed Al Maktoum', 'CEO', 'Management', 'ahmed@dubaiimex.ae', '+971 4 123 4567', '+971 50 123 4567', NULL, '+971 50 123 4567', true, 'Key decision maker'),

-- 客户 9 的联系人
('cus-009', 'Kim Min-Jung', 'Buyer', 'Buying Department', 'mj.kim@seouldepart.co.kr', '+82 2 1234 5678', '+82 10 1234 5678', NULL, NULL, true, 'Speaks Korean and English'),
('cus-009', 'Park Ji-Hoon', 'Quality Manager', 'Quality Assurance', 'jh.park@seouldepart.co.kr', '+82 2 1234 5679', '+82 10 2345 6789', NULL, NULL, false, 'Conducts quality inspections'),

-- 客户 10 的联系人
('cus-010', 'Carlos Rodriguez', 'Business Development Manager', 'BD', 'carlos@mexdist.com.mx', '+52 55 1234 5678', '+52 55 9876 5432', NULL, '+52 55 9876 5432', true, 'Exploring partnership opportunities');
