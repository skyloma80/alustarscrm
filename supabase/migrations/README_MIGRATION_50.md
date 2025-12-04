# Migration 50: 订单管理系统 - 贸易型订单

## 迁移说明

这个迁移文件为贸易型订单管理系统创建了完整的数据库结构。

## 创建的表

### 1. order_payments - 收付款记录
- 记录每笔收款（定金、进度款、尾款）
- 支持收款审核（pending → verified）
- 自动触发器更新订单已收款金额

### 2. shipments - 发货批次
- 支持一个订单分多次发货
- 记录海运/空运详细信息
- 管理集装箱、提单、装柜照片等

### 3. customs_clearance - 报关记录
- 每个发货批次对应一次报关
- 报关状态追踪（准备中 → 已放行）
- 管理报关文档

### 4. invoices - 发票管理
- 形式发票（PI）：关联到订单
- 商业发票（CI）：关联到发货批次
- 发票状态管理

### 5. order_document_requirements - 文档要求配置
- 定义每个订单状态需要的文档
- 区分必需文档和可选文档
- 已预置贸易型订单的所有文档配置

## 扩展的表

### orders 表
- 添加 `business_model` 字段（固定为 'trading'）
- 更新状态约束为6个状态

### purchase_orders 表
- 添加 `purpose` 字段（固定为 'finished_goods'）

## 如何运行迁移

### 方法1: 通过 Supabase CLI（推荐）

```bash
# 确保 Supabase 已启动
supabase start

# 运行迁移
supabase db reset

# 迁移会自动应用
```

### 方法2: 通过 Supabase Studio

1. 访问 http://localhost:54323
2. 进入 SQL Editor
3. 复制 `50_order_management_trading.sql` 内容
4. 点击 Run

## 验证迁移

运行以下 SQL 验证表是否创建成功：

```sql
-- 检查表是否存在
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'order_payments',
    'shipments', 
    'customs_clearance',
    'invoices',
    'order_document_requirements'
  )
ORDER BY table_name;

-- 检查文档配置是否插入
SELECT order_status, COUNT(*) as doc_count
FROM order_document_requirements
GROUP BY order_status
ORDER BY order_status;

-- 应该返回：
-- confirmed: 5条
-- procurement: 3条
-- ready_to_ship: 3条
-- shipped: 8条
-- delivered: 4条
-- completed: 1条
```

## 注意事项

1. **已有订单数据**：迁移会为已有订单添加默认值 `business_model = 'trading'`
2. **触发器**：自动更新 `updated_at` 和 `paid_amount` 字段
3. **RLS 策略**：所有表都启用了行级安全策略
4. **索引**：已为常用查询字段创建索引

## 回滚

如果需要回滚此迁移：

```sql
-- 删除表
DROP TABLE IF EXISTS order_payments CASCADE;
DROP TABLE IF EXISTS shipments CASCADE;
DROP TABLE IF EXISTS customs_clearance CASCADE;
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS order_document_requirements CASCADE;

-- 移除扩展字段
ALTER TABLE orders DROP COLUMN IF EXISTS business_model;
ALTER TABLE purchase_orders DROP COLUMN IF EXISTS purpose;

-- 恢复订单状态约束
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders 
ADD CONSTRAINT orders_status_check 
CHECK (status IN ('draft', 'confirmed', 'in_production', 'ready_to_ship', 'shipped', 'delivered', 'completed'));
```

## 下一步

迁移完成后，可以开始：
1. 创建 API 路由（Phase 1）
2. 开发 UI 组件（Phase 1）
3. 测试数据导入（可选）
