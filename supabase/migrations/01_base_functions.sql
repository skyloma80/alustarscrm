-- ==================== WedoCRM 基础函数和配置 ====================
-- 生成时间：2025-11-13
-- 包含：基础函数、触发器、扩展
-- 无ALTER操作，纯净建表SQL

-- ==================== 第一部分：基础函数 ====================

-- 创建 handle_updated_at 函数（用于自动更新 updated_at 字段）
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 创建 update_updated_at_column 函数（备用触发器函数）
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==================== 完成 ====================
-- 基础函数创建完成
-- 注意：业务相关函数已移动到对应的表文件中，避免表依赖问题
