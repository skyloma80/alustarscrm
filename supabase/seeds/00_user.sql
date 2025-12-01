-- =====================================================
-- AluStartsCRM 用户种子数据
-- =====================================================
-- 创建admin账号和测试用户
-- 执行顺序：最先执行（文件名以00开头）

-- pgcrypto 扩展已在 migrations 中创建（extensions schema）
-- 使用 extensions.gen_salt() 和 extensions.crypt() 调用函数

-- 删除可能存在的旧用户（避免ID冲突）
DELETE FROM auth.users WHERE email IN ('admin@alustars.com', 'test@alustars.com');

-- 创建admin账号
INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
) VALUES (
    '00000000-0000-0000-0000-000000000000',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'authenticated',
    'authenticated',
    'admin@alustars.com',
    extensions.crypt('admin123456', extensions.gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"Admin User","role":"admin"}',
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
);

-- 创建测试用户
INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    email_change,
    email_change_token_new,
    recovery_token
) VALUES (
    '00000000-0000-0000-0000-000000000000',
    'b1ffcd99-9c0b-4ef8-bb6d-6bb9bd380a22',
    'authenticated',
    'authenticated',
    'test@alustars.com',
    extensions.crypt('test123456', extensions.gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"name":"Test User","role":"user"}',
    NOW(),
    NOW(),
    '',
    '',
    '',
    ''
);

DO $$
BEGIN
    RAISE NOTICE '✅ Admin账号已创建';
    RAISE NOTICE '   邮箱: admin@alustars.com';
    RAISE NOTICE '   密码: admin123456';
    RAISE NOTICE '';
    RAISE NOTICE '✅ 测试用户已创建';
    RAISE NOTICE '   邮箱: test@alustars.com';
    RAISE NOTICE '   密码: test123456';
END $$;

-- 显示创建的用户
SELECT
    email,
    raw_user_meta_data->>'name' as name,
    raw_user_meta_data->>'role' as role,
    email_confirmed_at,
    created_at
FROM auth.users
WHERE email IN ('admin@alustars.com', 'test@alustars.com');
