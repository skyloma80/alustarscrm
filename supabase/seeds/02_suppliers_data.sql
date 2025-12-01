-- AluStartsCRM 供应商数据种子文件
-- 简化版：2个供应商，每个供应商1个联系人

-- ==================== 供应商数据 ====================
INSERT INTO public.suppliers (
    id, supplier_number, name, name_cn, type, country, city, address,
    website, tax_id, rating, payment_term, currency, email, phone,
    tags, notes, is_active, business_registration_no, industry,
    billing_address, shipping_address
) VALUES
(
    'sup-001',
    'SUP001',
    'Shenzhen Electronics Co Ltd',
    'Shenzhen Electronics Co Ltd',
    'Manufacturer',
    'China',
    'Shenzhen',
    'No.123 Tech Road, Nanshan District',
    'www.szelectronics.com',
    '91440300123456789X',
    4,
    'T/T_30',
    'CNY',
    'info@szelectronics.com',
    '+86-755-12345678',
    '{"electronics", "manufacturer", "reliable"}',
    'Reliable electronics manufacturer with 15 years experience',
    true,
    '91440300123456789X',
    'Electronics Manufacturing',
    '{"address_line1": "No.123 Tech Road", "city": "Shenzhen", "country": "China", "postal_code": "518000"}',
    '{"address_line1": "No.123 Tech Road", "city": "Shenzhen", "country": "China", "postal_code": "518000"}'
),
(
    'sup-002',
    'SUP002',
    'Guangzhou Textile Trading Co Ltd',
    'Guangzhou Textile Trading Co Ltd',
    'Trading Company',
    'China',
    'Guangzhou',
    'Room 1001, Trade Building, Yuexiu District',
    'www.gztextile.com',
    '91440100987654321Y',
    3,
    'L/C_SIGHT',
    'USD',
    'sales@gztextile.com',
    '+86-20-87654321',
    '{"textile", "trading", "export"}',
    'Professional textile trading company serving global markets',
    true,
    '91440100987654321Y',
    'Textile Trading',
    '{"address_line1": "Room 1001, Trade Building", "city": "Guangzhou", "country": "China", "postal_code": "510000"}',
    '{"address_line1": "Room 1001, Trade Building", "city": "Guangzhou", "country": "China", "postal_code": "510000"}'
)
ON CONFLICT (id) DO NOTHING;

-- ==================== 供应商联系人数据 ====================
INSERT INTO public.supplier_contacts (
    id, supplier_id, name, position, department, email, phone, mobile,
    wechat, whatsapp, is_primary, notes
) VALUES
(
    'sc-001',
    'sup-001',
    'Zhang Wei',
    'Sales Manager',
    'Sales Department',
    'zhang.wei@szelectronics.com',
    '+86-755-12345678',
    '+86-13800138001',
    'zhangwei_sz',
    '+86-13800138001',
    true,
    'Primary contact for electronics products'
),
(
    'sc-002',
    'sup-002',
    'Li Ming',
    'Export Manager',
    'International Trade',
    'li.ming@gztextile.com',
    '+86-20-87654321',
    '+86-13900139002',
    'liming_gz',
    '+86-13900139002',
    true,
    'Primary contact for textile exports'
)
ON CONFLICT (id) DO NOTHING;

-- ==================== 供应商银行账户数据 ====================
INSERT INTO public.supplier_bank_accounts (
    id, supplier_id, bank_name, account_number, account_holder_name, swift_code,
    iban, currency, is_primary, notes
) VALUES
(
    'sba-001',
    'sup-001',
    'Bank of China',
    '1234567890123456',
    'Shenzhen Electronics Co Ltd',
    'BKCHCNBJ',
    null,
    'CNY',
    true,
    'Primary CNY account for domestic transactions'
),
(
    'sba-002',
    'sup-002',
    'Industrial and Commercial Bank of China',
    '9876543210987654',
    'Guangzhou Textile Trading Co Ltd',
    'ICBKCNBJ',
    null,
    'USD',
    true,
    'Primary USD account for international trade'
)
ON CONFLICT (id) DO NOTHING;
