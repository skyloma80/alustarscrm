-- ============================================
-- 种子数据模板
-- ============================================
--
-- 使用说明：
-- 1. 复制此文件到 supabase/seeds/ 目录
-- 2. 重命名为 XX_description_data.sql (XX为序号，如01)
-- 3. 根据需求修改测试数据
-- 4. 运行: npx supabase db seed
--
-- 注意事项：
-- - 种子数据用于开发和测试环境
-- - 不要在生产环境运行种子数据
-- - 注意数据依赖关系，按正确顺序执行
-- - 使用变量存储ID，便于引用
-- ============================================

-- ============================================
-- 1. 清理现有测试数据（可选）
-- ============================================

-- 谨慎使用！这会删除所有数据
-- DELETE FROM public.customers;
-- DELETE FROM public.user_customers;

-- 只删除测试数据（推荐）
DELETE FROM public.customers 
WHERE email LIKE '%@test.com' OR email LIKE '%@example.com';

-- ============================================
-- 2. 插入基础配置数据
-- ============================================

-- 角色数据
INSERT INTO public.roles (name, description) VALUES
  ('admin', '系统管理员'),
  ('manager', '经理'),
  ('user', '普通用户')
ON CONFLICT (name) DO NOTHING;

-- 分类数据
INSERT INTO public.categories (name, name_cn, description) VALUES
  ('technology', '科技', '科技类客户'),
  ('finance', '金融', '金融类客户'),
  ('education', '教育', '教育类客户'),
  ('retail', '零售', '零售类客户')
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- 3. 插入测试用户（如果需要）
-- ============================================

-- 注意：Supabase Auth用户需要通过API或Dashboard创建
-- 这里只插入用户配置信息

-- 假设已有测试用户，获取其ID
DO $$
DECLARE
  test_user_id UUID;
  admin_user_id UUID;
BEGIN
  -- 查找现有测试用户
  SELECT id INTO test_user_id
  FROM auth.users
  WHERE email = 'test@example.com'
  LIMIT 1;

  SELECT id INTO admin_user_id
  FROM auth.users
  WHERE email = 'admin@example.com'
  LIMIT 1;

  -- 如果找到用户，插入其配置
  IF test_user_id IS NOT NULL THEN
    INSERT INTO public.user_profiles (id, full_name, avatar_url)
    VALUES (test_user_id, '测试用户', NULL)
    ON CONFLICT (id) DO NOTHING;
  END IF;

  IF admin_user_id IS NOT NULL THEN
    INSERT INTO public.user_profiles (id, full_name, avatar_url)
    VALUES (admin_user_id, '管理员', NULL)
    ON CONFLICT (id) DO NOTHING;

    -- 分配管理员角色
    INSERT INTO public.user_roles (user_id, role_id)
    SELECT admin_user_id, id
    FROM public.roles
    WHERE name = 'admin'
    ON CONFLICT DO NOTHING;
  END IF;
END $$;

-- ============================================
-- 4. 插入主要业务数据
-- ============================================

-- 使用 DO 块存储ID变量
DO $$
DECLARE
  customer1_id UUID;
  customer2_id UUID;
  customer3_id UUID;
  test_user_id UUID;
BEGIN
  -- 获取测试用户ID
  SELECT id INTO test_user_id
  FROM auth.users
  WHERE email = 'test@example.com'
  LIMIT 1;

  -- 如果没有测试用户，使用随机UUID（仅用于演示）
  IF test_user_id IS NULL THEN
    test_user_id := gen_random_uuid();
  END IF;

  -- 插入客户数据
  INSERT INTO public.customers (
    id, name, name_cn, email, phone, category, status, 
    metadata, created_by, created_at
  ) VALUES
  (
    gen_random_uuid(),
    'ABC Technology Ltd',
    'ABC科技有限公司',
    'contact@abctech.example.com',
    '13800138001',
    'technology',
    'active',
    jsonb_build_object(
      'website', 'https://abctech.example.com',
      'employees', 500,
      'is_verified', true,
      'tags', jsonb_build_array('VIP', 'Enterprise')
    ),
    test_user_id,
    NOW() - INTERVAL '30 days'
  ),
  (
    gen_random_uuid(),
    'XYZ Finance Corp',
    'XYZ金融公司',
    'info@xyzfinance.example.com',
    '13800138002',
    'finance',
    'active',
    jsonb_build_object(
      'website', 'https://xyzfinance.example.com',
      'employees', 200,
      'is_verified', true,
      'tags', jsonb_build_array('Partner')
    ),
    test_user_id,
    NOW() - INTERVAL '15 days'
  ),
  (
    gen_random_uuid(),
    'Learning Center Inc',
    '学习中心',
    'hello@learning.example.com',
    '13800138003',
    'education',
    'pending',
    jsonb_build_object(
      'website', 'https://learning.example.com',
      'employees', 50,
      'is_verified', false,
      'tags', jsonb_build_array('New')
    ),
    test_user_id,
    NOW() - INTERVAL '3 days'
  )
  RETURNING id INTO customer1_id;

  -- 插入更多测试数据（批量）
  INSERT INTO public.customers (name, email, phone, category, status, created_by)
  SELECT
    'Customer ' || i,
    'customer' || i || '@test.com',
    '1380013' || LPAD(i::TEXT, 4, '0'),
    CASE (i % 4)
      WHEN 0 THEN 'technology'
      WHEN 1 THEN 'finance'
      WHEN 2 THEN 'education'
      ELSE 'retail'
    END,
    CASE (i % 3)
      WHEN 0 THEN 'active'
      WHEN 1 THEN 'inactive'
      ELSE 'pending'
    END,
    test_user_id
  FROM generate_series(1, 20) AS i;

END $$;

-- ============================================
-- 5. 插入关联数据
-- ============================================

-- 用户-客户关联
DO $$
DECLARE
  test_user_id UUID;
  customer_record RECORD;
BEGIN
  SELECT id INTO test_user_id
  FROM auth.users
  WHERE email = 'test@example.com'
  LIMIT 1;

  IF test_user_id IS NOT NULL THEN
    -- 为测试用户关联前5个客户
    FOR customer_record IN
      SELECT id FROM public.customers
      ORDER BY created_at DESC
      LIMIT 5
    LOOP
      INSERT INTO public.user_customers (user_id, customer_id, role)
      VALUES (test_user_id, customer_record.id, 'owner')
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;
END $$;

-- ============================================
-- 6. 插入时间序列数据
-- ============================================

-- 示例：插入过去30天的每日统计数据
DO $$
DECLARE
  day_offset INT;
  random_count INT;
BEGIN
  FOR day_offset IN 0..30 LOOP
    random_count := floor(random() * 50 + 10)::INT;
    
    INSERT INTO public.daily_stats (
      date,
      customer_count,
      active_count,
      created_at
    ) VALUES (
      CURRENT_DATE - day_offset,
      random_count,
      floor(random() * random_count)::INT,
      NOW()
    )
    ON CONFLICT (date) DO UPDATE
    SET customer_count = EXCLUDED.customer_count,
        active_count = EXCLUDED.active_count;
  END LOOP;
END $$;

-- ============================================
-- 7. 插入层级数据（树形结构）
-- ============================================

-- 示例：组织架构
DO $$
DECLARE
  root_id UUID;
  dept1_id UUID;
  dept2_id UUID;
BEGIN
  -- 插入根部门
  INSERT INTO public.departments (name, parent_id, level)
  VALUES ('总公司', NULL, 0)
  RETURNING id INTO root_id;

  -- 插入子部门
  INSERT INTO public.departments (name, parent_id, level)
  VALUES ('技术部', root_id, 1)
  RETURNING id INTO dept1_id;

  INSERT INTO public.departments (name, parent_id, level)
  VALUES ('销售部', root_id, 1)
  RETURNING id INTO dept2_id;

  -- 插入三级部门
  INSERT INTO public.departments (name, parent_id, level) VALUES
    ('前端组', dept1_id, 2),
    ('后端组', dept1_id, 2),
    ('华东区', dept2_id, 2),
    ('华南区', dept2_id, 2);
END $$;

-- ============================================
-- 8. 插入多语言数据
-- ============================================

-- 示例：产品信息
INSERT INTO public.products (sku, name_en, name_cn, name_jp, price, currency) VALUES
  ('PROD-001', 'Wireless Mouse', '无线鼠标', 'ワイヤレスマウス', 99.00, 'CNY'),
  ('PROD-002', 'Mechanical Keyboard', '机械键盘', 'メカニカルキーボード', 299.00, 'CNY'),
  ('PROD-003', 'HD Monitor', '高清显示器', 'HDモニター', 999.00, 'CNY')
ON CONFLICT (sku) DO NOTHING;

-- ============================================
-- 9. 插入状态机数据
-- ============================================

-- 示例：订单状态变更记录
DO $$
DECLARE
  order_id UUID := gen_random_uuid();
BEGIN
  -- 创建订单
  INSERT INTO public.orders (id, order_no, customer_id, status, total_amount)
  SELECT 
    order_id,
    'ORD-2025-001',
    id,
    'pending',
    1500.00
  FROM public.customers
  LIMIT 1;

  -- 记录状态变更
  INSERT INTO public.order_status_history (order_id, from_status, to_status, changed_at) VALUES
    (order_id, NULL, 'pending', NOW() - INTERVAL '2 hours'),
    (order_id, 'pending', 'confirmed', NOW() - INTERVAL '1 hour'),
    (order_id, 'confirmed', 'processing', NOW() - INTERVAL '30 minutes');
END $$;

-- ============================================
-- 10. 数据验证
-- ============================================

-- 验证插入的数据
DO $$
DECLARE
  customer_count INT;
  user_customer_count INT;
BEGIN
  SELECT COUNT(*) INTO customer_count FROM public.customers;
  SELECT COUNT(*) INTO user_customer_count FROM public.user_customers;

  RAISE NOTICE '已插入 % 条客户记录', customer_count;
  RAISE NOTICE '已创建 % 条用户-客户关联', user_customer_count;

  -- 验证数据完整性
  IF customer_count < 3 THEN
    RAISE WARNING '客户数据可能未完全插入';
  END IF;
END $$;

-- ============================================
-- 11. 性能测试数据（大量数据）
-- ============================================

-- 生成大量测试数据用于性能测试
-- 注意：这会生成大量数据，仅在需要时取消注释

/*
DO $$
DECLARE
  test_user_id UUID;
BEGIN
  SELECT id INTO test_user_id
  FROM auth.users
  WHERE email = 'test@example.com'
  LIMIT 1;

  IF test_user_id IS NULL THEN
    test_user_id := gen_random_uuid();
  END IF;

  -- 生成10000条记录
  INSERT INTO public.customers (name, email, category, status, created_by)
  SELECT
    'Customer ' || i,
    'customer' || i || '@test.com',
    CASE (i % 4)
      WHEN 0 THEN 'technology'
      WHEN 1 THEN 'finance'
      WHEN 2 THEN 'education'
      ELSE 'retail'
    END,
    CASE (i % 3)
      WHEN 0 THEN 'active'
      WHEN 1 THEN 'inactive'
      ELSE 'pending'
    END,
    test_user_id
  FROM generate_series(1, 10000) AS i;

  RAISE NOTICE '已生成10000条性能测试数据';
END $$;
*/

-- ============================================
-- 12. 刷新物化视图（如果有）
-- ============================================

-- REFRESH MATERIALIZED VIEW public.customer_statistics;

-- ============================================
-- 完成
-- ============================================

-- 显示数据统计
SELECT 
  'customers' AS table_name,
  COUNT(*) AS row_count,
  COUNT(DISTINCT status) AS status_types,
  COUNT(DISTINCT category) AS category_types
FROM public.customers

UNION ALL

SELECT 
  'user_customers' AS table_name,
  COUNT(*) AS row_count,
  COUNT(DISTINCT user_id) AS users,
  COUNT(DISTINCT customer_id) AS customers
FROM public.user_customers;
