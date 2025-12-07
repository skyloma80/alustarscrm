-- =====================================================
-- 配置表迁移到常量
-- 将7个标准配置表迁移到代码常量，优化性能
-- =====================================================

-- ==================== 删除已迁移的表 ====================

-- 1. Incoterms（贸易术语）
DROP TABLE IF EXISTS "public"."incoterms" CASCADE;

-- 2. Container Types（集装箱类型）
DROP TABLE IF EXISTS "public"."container_types" CASCADE;

-- 3. Units of Measurement（计量单位）
DROP TABLE IF EXISTS "public"."units_of_measurement" CASCADE;

-- 4. Packing Types（包装类型）
DROP TABLE IF EXISTS "public"."packing_types" CASCADE;

-- 5. Insurance Types（保险类型）
DROP TABLE IF EXISTS "public"."insurance_types" CASCADE;

-- 6. Shipping Methods（运输方式）
DROP TABLE IF EXISTS "public"."shipping_methods" CASCADE;

-- 7. Trade Types（贸易类型）
DROP TABLE IF EXISTS "public"."trade_types" CASCADE;

-- 8. Customs Documents（报关文件 - 已在之前的迁移中删除）
-- DROP TABLE IF EXISTS "public"."customs_documents" CASCADE; -- 已删除

-- ==================== 保留的配置表 ====================
-- 以下表继续保留使用：
-- - ports（港口数据 - 数据量大，需要搜索）
-- - payment_terms（付款条款 - 参与计算，有days字段）
-- - shipping_lines（船公司 - 业务使用中）
-- - certifications（证书认证 - 业务使用中）

-- ==================== 迁移说明 ====================
-- 迁移的7个表已改为使用代码常量：
-- 文件位置: lib/constants/trade-standards.ts
-- Hooks: hooks/use-trade-constants.ts
-- 组件: components/settings/*-config-new.tsx

-- 优势:
-- 1. 性能提升 - 无需查询数据库，毫秒级响应
-- 2. 简化架构 - 减少7个数据库表
-- 3. 版本控制 - 配置变更可追溯
-- 4. 开发便捷 - TypeScript 类型提示

COMMENT ON DATABASE postgres IS '已迁移7个标准配置表到代码常量 (2024-12-07)';
