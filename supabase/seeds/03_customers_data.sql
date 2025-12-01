-- AluStartsCRM 客户数据种子文件
-- 简化版：2个客户，每个客户1个联系人

-- ==================== 客户数据 ====================
INSERT INTO public.customers (
    id, customer_number, name, name_cn, type, industry, country, city, address,
    website, tax_id, rating, credit_limit, payment_term, currency, email, phone,
    tags, source, notes, owner_id, created_by
) VALUES
(
    'cus-001',
    'CUS001',
    'American Import Solutions LLC',
    'American Import Solutions LLC',
    'Customer',
    'Import & Distribution',
    'United States',
    'Los Angeles',
    '1234 Business Ave, Suite 100, Los Angeles, CA 90028',
    'www.americanimport.com',
    '12-3456789',
    4,
    100000.00,
    'T/T_30',
    'USD',
    'info@americanimport.com',
    '+1-213-555-0123',
    '{"import", "distribution", "reliable"}',
    'Trade Fair',
    'Key customer with steady orders, good payment history',
    (SELECT id FROM auth.users LIMIT 1),
    (SELECT id FROM auth.users LIMIT 1)
),
(
    'cus-002',
    'CUS002',
    'European Electronics GmbH',
    'European Electronics GmbH',
    'Prospect',
    'Electronics Retail',
    'Germany',
    'Hamburg',
    'Hauptstraße 123, 20095 Hamburg',
    'www.euroelectronics.de',
    'DE123456789',
    3,
    50000.00,
    'L/C_SIGHT',
    'EUR',
    'contact@euroelectronics.de',
    '+49-40-123456',
    '{"electronics", "retail", "potential"}',
    'Website Inquiry',
    'New prospect, interested in electronics products',
    (SELECT id FROM auth.users LIMIT 1),
    (SELECT id FROM auth.users LIMIT 1)
)
ON CONFLICT (id) DO NOTHING;

-- ==================== 客户联系人数据 ====================
INSERT INTO public.customer_contacts (
    id, customer_id, name, position, department, email, phone, mobile,
    wechat, whatsapp, is_primary, notes
) VALUES
(
    'cc-001',
    'cus-001',
    'John Smith',
    'Purchasing Manager',
    'Procurement',
    'john.smith@americanimport.com',
    '+1-213-555-0123',
    '+1-213-555-0124',
    null,
    '+1-213-555-0124',
    true,
    'Primary purchasing contact, prefers email communication'
),
(
    'cc-002',
    'cus-002',
    'Hans Mueller',
    'Business Development Manager',
    'Sales',
    'hans.mueller@euroelectronics.de',
    '+49-40-123456',
    '+49-40-123457',
    null,
    '+49-40-123457',
    true,
    'New business contact, exploring partnership opportunities'
)
ON CONFLICT (id) DO NOTHING;
