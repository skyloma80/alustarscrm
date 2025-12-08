# 汇率数据库存储方案

## 架构设计

### 数据库表：exchange_rates

```sql
CREATE TABLE exchange_rates (
  id UUID PRIMARY KEY,
  base_currency TEXT NOT NULL DEFAULT 'CNY',  -- 基准货币
  target_currency TEXT NOT NULL,               -- 目标货币
  rate NUMERIC(12, 6) NOT NULL,                -- 汇率值
  rate_date DATE NOT NULL,                     -- 日期（按天）
  source TEXT,                                  -- 数据来源
  raw_data JSONB,                              -- 原始数据
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  
  UNIQUE (base_currency, target_currency, rate_date)  -- 每天每个货币对只有一条记录
);
```

### 工作流程

```
用户访问
  ↓
调用 /api/exchange-rates
  ↓
查询数据库（今日汇率）
  ├─ 存在 → 直接返回（快速）
  └─ 不存在 → 从 API 获取
      ↓
    保存到数据库
      ↓
    返回给用户
```

## 特性

### ✅ 1. 每天只更新一次
- 按日期存储（rate_date）
- 同一天的相同货币对只有一条记录
- UNIQUE 约束防止重复

### ✅ 2. 自动触发更新
- 第一个访问者触发当天汇率获取
- 后续访问者直接读取数据库
- 无需定时任务

### ✅ 3. 历史记录
- 保存每日汇率历史
- 可查询过去任意日期的汇率
- 支持历史报表和审计

### ✅ 4. 多层回退
```
1. 数据库今日汇率
   ↓ 失败
2. 从 API 获取并保存
   ↓ 失败
3. 数据库最近汇率
   ↓ 失败
4. 硬编码默认汇率
```

### ✅ 5. 强制刷新
```typescript
// 强制更新今日汇率
fetch('/api/exchange-rates?force=true')
```

## API 响应格式

### 从数据库返回
```json
{
  "base": "CNY",
  "rates": {
    "CNY": 1.0,
    "USD": 0.1398,
    "EUR": 0.1289,
    "GBP": 0.1103,
    "JPY": 20.847,
    "HKD": 1.0894
  },
  "rate_date": "2025-12-08",
  "updated_at": "2025-12-08T00:00:00Z",
  "source": "database",
  "from_db": true
}
```

### 从 API 获取后保存
```json
{
  "base": "CNY",
  "rates": { ... },
  "rate_date": "2025-12-08",
  "updated_at": "2025-12-08T00:15:00Z",
  "source": "exchangerate-api.com",
  "from_db": false,
  "saved_to_db": true
}
```

## 数据维护

### 查询今日汇率
```sql
SELECT * FROM exchange_rates
WHERE rate_date = CURRENT_DATE
  AND base_currency = 'CNY';
```

### 查询历史汇率
```sql
SELECT * FROM exchange_rates
WHERE target_currency = 'USD'
  AND rate_date >= '2025-12-01'
ORDER BY rate_date DESC;
```

### 清理旧数据（可选）
```sql
-- 保留最近 90 天的记录
DELETE FROM exchange_rates
WHERE rate_date < CURRENT_DATE - INTERVAL '90 days';
```

### 手动插入汇率（特殊情况）
```sql
INSERT INTO exchange_rates (
  base_currency, 
  target_currency, 
  rate, 
  rate_date, 
  source
) VALUES (
  'CNY', 
  'USD', 
  0.1400, 
  '2025-12-08', 
  'manual'
) ON CONFLICT (base_currency, target_currency, rate_date)
DO UPDATE SET 
  rate = EXCLUDED.rate,
  source = EXCLUDED.source,
  updated_at = NOW();
```

## 本地开发

### 运行 Migration
```bash
supabase db reset
```

### 测试 API
```bash
# 获取今日汇率（自动从数据库或 API）
curl http://localhost:3001/api/exchange-rates

# 强制刷新
curl http://localhost:3001/api/exchange-rates?force=true
```

### 查看数据库
```bash
# 打开 Supabase Studio
supabase studio

# 或直接查询
psql postgresql://postgres:postgres@localhost:54422/postgres

SELECT * FROM exchange_rates ORDER BY rate_date DESC LIMIT 10;
```

## Vercel Cron Jobs（可选）

### ⚠️ 限制
- **本地开发无法使用** Vercel Cron Jobs
- 只有部署到 Vercel 后才能工作
- 本地可以手动调用 API 端点测试

### 如果需要定时自动更新

#### 1. 创建 Cron API
```typescript
// app/api/cron/update-rates/route.ts
export async function GET(request: Request) {
  // 验证 Cron Secret
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // 强制更新汇率
  const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/exchange-rates?force=true`)
  return NextResponse.json({ success: true })
}
```

#### 2. 配置 vercel.json
```json
{
  "crons": [
    {
      "path": "/api/cron/update-rates",
      "schedule": "0 0 * * *"  // 每天 00:00 UTC
    }
  ]
}
```

#### 3. 设置环境变量
```bash
CRON_SECRET=your_random_secret
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

## 优势对比

| 方案 | 本地开发 | 历史记录 | 多实例 | 可靠性 |
|------|----------|----------|--------|--------|
| 内存缓存 | ✅ | ❌ | ❌ | ⭐⭐ |
| 数据库 | ✅ | ✅ | ✅ | ⭐⭐⭐⭐ |
| 前端定时器 | ✅ | ❌ | ❌ | ⭐⭐ |
| Vercel Cron | ❌ | ✅ | ✅ | ⭐⭐⭐⭐⭐ |

## 当前方案特点

### ✅ 优势
1. **自动更新**：第一个用户触发当天汇率获取
2. **历史记录**：保存所有历史汇率
3. **本地友好**：本地开发完全可用
4. **无需定时**：不依赖 Cron Jobs
5. **多层回退**：高可用性

### ⚠️ 注意
1. 第一个用户可能需要等待 API 请求（~500ms）
2. 后续用户享受数据库查询速度（<10ms）
3. 可选：部署到 Vercel 后添加 Cron 定时更新

## 监控

### 查看更新状态
```sql
-- 最近更新记录
SELECT 
  rate_date,
  target_currency,
  rate,
  source,
  updated_at
FROM exchange_rates
ORDER BY updated_at DESC
LIMIT 20;

-- 统计每天的记录数
SELECT 
  rate_date,
  COUNT(*) as currency_count
FROM exchange_rates
GROUP BY rate_date
ORDER BY rate_date DESC;
```

## 相关文件

- `supabase/migrations/63_create_exchange_rates_table.sql` - 数据库表
- `app/api/exchange-rates/route.ts` - API 路由
- `components/document/unified-document-editor.tsx` - 前端组件
