-- ==========================================
-- 修复 rfq_quotations 表的重复外键问题
-- ==========================================

-- 步骤1: 查看当前的外键约束
SELECT
  tc.constraint_name,
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'rfq_quotations'
  AND tc.constraint_type = 'FOREIGN KEY';

-- ==========================================
-- 如果看到 rfq_quotations_rfq_new_id_fkey 这个旧外键
-- 执行下面的删除命令
-- ==========================================

-- 步骤2: 删除旧的外键（如果存在）
ALTER TABLE rfq_quotations
DROP CONSTRAINT IF EXISTS rfq_quotations_rfq_new_id_fkey;

-- 步骤3: 验证只剩下一个正确的外键
SELECT
  constraint_name,
  column_name
FROM information_schema.key_column_usage
WHERE table_name = 'rfq_quotations'
  AND constraint_name LIKE '%rfq%'
  AND constraint_name LIKE '%fkey%';

-- 应该只看到：rfq_quotations_rfq_id_fkey

-- ==========================================
-- 完成后，重启应用
-- ==========================================
