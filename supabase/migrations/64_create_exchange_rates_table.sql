-- ==========================================
-- Migration: 63
-- Create exchange_rates table
-- 存储每日汇率历史记录
-- ==========================================

-- 创建汇率表
CREATE TABLE IF NOT EXISTS exchange_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 基准货币（固定为 CNY）
  base_currency TEXT NOT NULL DEFAULT 'CNY',
  
  -- 目标货币
  target_currency TEXT NOT NULL,
  
  -- 汇率值 (1 CNY = ? target_currency)
  rate NUMERIC(12, 6) NOT NULL,
  
  -- 日期（按天存储）
  rate_date DATE NOT NULL,
  
  -- 数据来源
  source TEXT DEFAULT 'exchangerate-api.com',
  
  -- 元数据
  raw_data JSONB,
  
  -- 时间戳
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- 唯一约束：同一天同一货币对只有一条记录
  CONSTRAINT unique_rate_per_day UNIQUE (base_currency, target_currency, rate_date)
);

-- 创建索引
CREATE INDEX idx_exchange_rates_date ON exchange_rates (rate_date DESC);
CREATE INDEX idx_exchange_rates_currency ON exchange_rates (target_currency);
CREATE INDEX idx_exchange_rates_date_currency ON exchange_rates (rate_date DESC, target_currency);

-- 添加注释
COMMENT ON TABLE exchange_rates IS '汇率历史记录表，存储每日汇率数据';
COMMENT ON COLUMN exchange_rates.base_currency IS '基准货币（固定为 CNY）';
COMMENT ON COLUMN exchange_rates.target_currency IS '目标货币（USD, EUR, GBP 等）';
COMMENT ON COLUMN exchange_rates.rate IS '汇率值（1 CNY = ? 目标货币）';
COMMENT ON COLUMN exchange_rates.rate_date IS '汇率日期（按天）';
COMMENT ON COLUMN exchange_rates.source IS '数据来源';
COMMENT ON COLUMN exchange_rates.raw_data IS '原始 API 响应数据（JSONB）';

-- 更新触发器
CREATE OR REPLACE FUNCTION update_exchange_rates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_exchange_rates_updated_at
  BEFORE UPDATE ON exchange_rates
  FOR EACH ROW
  EXECUTE FUNCTION update_exchange_rates_updated_at();

-- 插入初始数据（当前默认汇率）
INSERT INTO exchange_rates (base_currency, target_currency, rate, rate_date, source)
VALUES
  ('CNY', 'CNY', 1.0, CURRENT_DATE, 'default'),
  ('CNY', 'USD', 0.14, CURRENT_DATE, 'default'),
  ('CNY', 'EUR', 0.13, CURRENT_DATE, 'default'),
  ('CNY', 'GBP', 0.11, CURRENT_DATE, 'default'),
  ('CNY', 'JPY', 20.5, CURRENT_DATE, 'default'),
  ('CNY', 'HKD', 1.09, CURRENT_DATE, 'default')
ON CONFLICT (base_currency, target_currency, rate_date) DO NOTHING;

-- 验证数据
DO $$
DECLARE
  rate_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO rate_count FROM exchange_rates;
  RAISE NOTICE '✅ 汇率表创建成功，当前记录数: %', rate_count;
END $$;
