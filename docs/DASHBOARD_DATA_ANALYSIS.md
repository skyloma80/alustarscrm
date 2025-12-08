# Dashboard 数据展示分析

## 基于当前项目数据库结构的Dashboard设计方案

根据项目的数据库表结构，以下是可以在Dashboard展示的数据：

## 📊 顶部统计卡片 (Top Stats Cards)

### 1. Active Projects（活跃项目数）
**数据来源**: `projects` 表
```sql
SELECT COUNT(*) FROM projects 
WHERE status IN ('in_progress', 'active', 'planning')
```

**可选指标**:
- 本月新增项目数
- 进行中的项目数
- 即将截止的项目数

### 2. New Customers（新客户数）
**数据来源**: `customers` 表
```sql
SELECT COUNT(*) FROM customers 
WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
```

**可选指标**:
- 最近30天新增客户
- 总客户数
- 活跃客户数（有订单的客户）

### 3. Pending Tasks（待处理任务）
**数据来源**: 多个表的组合

**建议指标**:
- 待批准的报价单：`quotations WHERE status = 'draft'`
- 待确认的订单：`orders WHERE status = 'confirmed'`
- 待发送的采购订单：`purchase_orders WHERE status = 'draft'`
- 待处理的RFQ：`rfqs WHERE status = 'pending'`

```sql
SELECT 
  (SELECT COUNT(*) FROM quotations WHERE status = 'draft') +
  (SELECT COUNT(*) FROM orders WHERE status = 'confirmed') +
  (SELECT COUNT(*) FROM purchase_orders WHERE status = 'draft') +
  (SELECT COUNT(*) FROM rfqs WHERE status = 'pending') AS total_pending_tasks
```

### 4. Revenue（收入/销售额）
**数据来源**: `orders` 表
```sql
SELECT SUM(total_amount) FROM orders 
WHERE status IN ('confirmed', 'shipped', 'delivered', 'completed')
AND created_at >= CURRENT_DATE - INTERVAL '30 days'
```

**可选指标**:
- 本月订单总额
- 本年累计销售额
- 待收款金额（从 `order_payments` 表）
- 利润总额（订单金额 - 采购成本）

## 📈 Revenue Overview（收入趋势图）

**数据来源**: `orders` 表
```sql
SELECT 
  DATE_TRUNC('month', created_at) AS month,
  SUM(total_amount) AS revenue
FROM orders
WHERE status IN ('confirmed', 'shipped', 'delivered', 'completed')
  AND created_at >= CURRENT_DATE - INTERVAL '12 months'
GROUP BY DATE_TRUNC('month', created_at)
ORDER BY month
```

**图表类型**: 面积图 (Area Chart)

**可选维度**:
- 按月统计（当前图表）
- 按季度统计
- 按产品分类统计
- 按客户分类统计
- 实际收入 vs 预期收入对比

## 🔔 Recent Activity（最近活动）

**数据来源**: 多个表的组合 + `audit_logs` 表

**活动类型**:
1. **新项目创建**
   ```sql
   SELECT 'New project created: ' || name AS activity,
          created_at
   FROM projects
   ORDER BY created_at DESC
   LIMIT 5
   ```

2. **报价单批准**
   ```sql
   SELECT 'Quotation #' || quotation_number || ' approved by ' || customer_name,
          updated_at
   FROM quotations
   WHERE status = 'approved'
   ORDER BY updated_at DESC
   ```

3. **采购订单发送**
   ```sql
   SELECT 'Purchase order #' || po_number || ' sent to supplier',
          updated_at
   FROM purchase_orders
   WHERE status = 'sent'
   ORDER BY updated_at DESC
   ```

4. **新客户添加**
   ```sql
   SELECT 'New lead: ' || company_name,
          created_at
   FROM leads
   ORDER BY created_at DESC
   ```

5. **合同签署**
   ```sql
   SELECT 'Contract signed for ' || project_name,
          signed_at
   FROM orders
   WHERE status = 'confirmed'
   ```

**统一查询**:
```sql
SELECT * FROM (
  SELECT 'project' AS type, 
         'New project created: ' || name AS message,
         created_at AS timestamp
  FROM projects
  
  UNION ALL
  
  SELECT 'quotation' AS type,
         'Quotation #' || quotation_number || ' approved' AS message,
         updated_at AS timestamp
  FROM quotations
  WHERE status = 'approved'
  
  UNION ALL
  
  SELECT 'purchase_order' AS type,
         'Purchase order #' || po_number || ' sent' AS message,
         updated_at AS timestamp
  FROM purchase_orders
  WHERE status = 'sent'
  
  UNION ALL
  
  SELECT 'lead' AS type,
         'New lead: ' || company_name AS message,
         created_at AS timestamp
  FROM leads
) activities
ORDER BY timestamp DESC
LIMIT 10
```

## 📋 Recent Projects（最近项目）

**数据来源**: `projects` 表 + 关联表
```sql
SELECT 
  p.project_number,
  p.name AS project,
  c.name AS customer,
  p.status,
  COALESCE(
    (SELECT SUM(total_amount) FROM orders WHERE project_id = p.id),
    (SELECT SUM(subtotal) FROM quotations WHERE project_id = p.id),
    0
  ) AS value,
  p.created_at
FROM projects p
LEFT JOIN customers c ON p.customer_id = c.id
ORDER BY p.created_at DESC
LIMIT 10
```

**表格列**:
- Project（项目编号 + 名称）
- Customer（客户名称）
- Status（状态：In Progress, Completed, Planning等）
- Value（项目价值/订单金额）

**状态颜色映射**:
- `In Progress` - 蓝色
- `Completed` - 绿色
- `Planning` - 黄色

## ✅ Upcoming Tasks（待办任务）

**数据来源**: 多个表的业务逻辑

**任务类型**:

1. **跟进发货状态**
   ```sql
   SELECT 
     'Follow up with ' || c.name || ' on shipment status' AS task,
     s.estimated_arrival_date AS due_date,
     'high' AS priority
   FROM shipments s
   JOIN orders o ON s.order_id = o.id
   JOIN customers c ON o.customer_id = c.id
   WHERE s.status = 'in_transit'
     AND s.estimated_arrival_date <= CURRENT_DATE + INTERVAL '3 days'
   ```

2. **发送报价单**
   ```sql
   SELECT 
     'Send quotation for ' || p.name AS task,
     q.valid_until AS due_date,
     'medium' AS priority
   FROM quotations q
   JOIN projects p ON q.project_id = p.id
   WHERE q.status = 'draft'
   ```

3. **项目评审会议**
   ```sql
   SELECT 
     'Project review meeting with ' || c.name AS task,
     p.estimated_completion_date - INTERVAL '7 days' AS due_date,
     'medium' AS priority
   FROM projects p
   JOIN customers c ON p.customer_id = c.id
   WHERE p.status = 'in_progress'
     AND p.estimated_completion_date <= CURRENT_DATE + INTERVAL '14 days'
   ```

## 🎯 额外建议的Dashboard模块

### 1. 销售漏斗 (Sales Funnel)
```
Leads (线索) → RFQs (询价) → Quotations (报价) → Orders (订单)
```

**数据查询**:
```sql
SELECT 
  'Leads' AS stage, 
  COUNT(*) AS count,
  1 AS sort_order
FROM leads
WHERE status = 'active'

UNION ALL

SELECT 'RFQs', COUNT(*), 2
FROM rfqs
WHERE status IN ('pending', 'quoted')

UNION ALL

SELECT 'Quotations', COUNT(*), 3
FROM quotations
WHERE status = 'draft'

UNION ALL

SELECT 'Orders', COUNT(*), 4
FROM orders
WHERE status IN ('confirmed', 'in_progress')

ORDER BY sort_order
```

### 2. 订单状态分布 (Order Status Distribution)
**饼图或甜甜圈图**

```sql
SELECT 
  status,
  COUNT(*) AS count,
  SUM(total_amount) AS total_value
FROM orders
WHERE created_at >= CURRENT_DATE - INTERVAL '90 days'
GROUP BY status
```

### 3. Top 5 客户 (Top 5 Customers)
```sql
SELECT 
  c.name,
  COUNT(o.id) AS order_count,
  SUM(o.total_amount) AS total_revenue
FROM customers c
LEFT JOIN orders o ON c.id = o.customer_id
WHERE o.created_at >= CURRENT_DATE - INTERVAL '12 months'
GROUP BY c.id, c.name
ORDER BY total_revenue DESC
LIMIT 5
```

### 4. 采购订单状态监控
```sql
SELECT 
  status,
  COUNT(*) AS count
FROM purchase_orders
WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY status
```

### 5. 产品销售排行 (Top Products)
```sql
SELECT 
  p.name,
  SUM(oi.quantity) AS total_quantity,
  SUM(oi.subtotal) AS total_revenue
FROM products p
JOIN order_items oi ON p.id = oi.product_id
JOIN orders o ON oi.order_id = o.id
WHERE o.created_at >= CURRENT_DATE - INTERVAL '90 days'
GROUP BY p.id, p.name
ORDER BY total_revenue DESC
LIMIT 10
```

### 6. 付款状态概览
```sql
SELECT 
  CASE 
    WHEN payment_status = 'paid' THEN '已付款'
    WHEN payment_status = 'partial' THEN '部分付款'
    WHEN payment_status = 'pending' THEN '待付款'
    ELSE '其他'
  END AS status,
  COUNT(*) AS order_count,
  SUM(total_amount) AS total_amount
FROM orders
WHERE created_at >= CURRENT_DATE - INTERVAL '90 days'
GROUP BY payment_status
```

### 7. 项目交付时间线
```sql
SELECT 
  p.name,
  p.start_date,
  p.estimated_completion_date,
  p.status,
  CASE 
    WHEN p.estimated_completion_date < CURRENT_DATE AND p.status != 'completed' 
    THEN 'overdue'
    ELSE 'on_time'
  END AS delivery_status
FROM projects p
WHERE p.status IN ('in_progress', 'planning')
ORDER BY p.estimated_completion_date ASC
LIMIT 10
```

## 📱 实现建议

### API Endpoints需求

1. **GET /api/dashboard/stats**
   - 返回顶部4个统计卡片数据

2. **GET /api/dashboard/revenue-overview**
   - 返回收入趋势图数据（过去12个月）

3. **GET /api/dashboard/recent-activity**
   - 返回最近活动列表（最近10条）

4. **GET /api/dashboard/recent-projects**
   - 返回最近项目列表（最近10个）

5. **GET /api/dashboard/upcoming-tasks**
   - 返回待办任务列表（按优先级和截止日期排序）

### 前端组件结构

```
/app/dashboard/page.tsx
├── StatsCards (统计卡片)
│   ├── ActiveProjectsCard
│   ├── NewCustomersCard
│   ├── PendingTasksCard
│   └── RevenueCard
├── RevenueChart (收入趋势图)
├── RecentActivity (最近活动)
├── RecentProjects (最近项目表格)
└── UpcomingTasks (待办任务)
```

### 数据刷新策略

- **实时数据**: Recent Activity（使用Supabase Realtime订阅）
- **每分钟刷新**: Pending Tasks
- **每小时刷新**: Revenue Overview, Recent Projects
- **每日刷新**: Stats Cards（除非有用户操作）

## 🔐 权限控制

不同角色看到的数据：

- **管理员**: 所有数据
- **销售人员**: 自己负责的客户和项目数据
- **采购人员**: 采购订单相关数据
- **财务人员**: 收入、付款相关数据

### RLS策略示例

```sql
-- 销售人员只能看到自己负责的项目
CREATE POLICY "sales_view_own_projects" ON projects
FOR SELECT
USING (
  auth.uid() IN (
    SELECT user_id FROM project_members WHERE project_id = id
  )
);
```

## 📊 性能优化建议

1. **创建物化视图**用于Dashboard统计
   ```sql
   CREATE MATERIALIZED VIEW dashboard_stats AS
   SELECT 
     (SELECT COUNT(*) FROM projects WHERE status = 'in_progress') AS active_projects,
     (SELECT COUNT(*) FROM customers WHERE created_at >= CURRENT_DATE - INTERVAL '30 days') AS new_customers,
     -- ... 其他统计
   ```

2. **添加索引**
   ```sql
   CREATE INDEX idx_orders_status_created ON orders(status, created_at);
   CREATE INDEX idx_projects_status ON projects(status);
   CREATE INDEX idx_customers_created ON customers(created_at);
   ```

3. **使用缓存**
   - Redis缓存Dashboard统计数据
   - 缓存时效：5-15分钟

## 🎨 UI组件库推荐

- **图表**: Recharts 或 Chart.js
- **表格**: TanStack Table (React Table)
- **图标**: Lucide React
- **卡片**: shadcn/ui Card组件
- **骨架屏**: shadcn/ui Skeleton（加载状态）

## 📝 下一步实现计划

1. ✅ 分析数据需求（当前文档）
2. ⏭️ 创建Dashboard API路由
3. ⏭️ 实现统计查询函数
4. ⏭️ 开发前端Dashboard页面
5. ⏭️ 集成图表组件
6. ⏭️ 添加实时数据更新
7. ⏭️ 性能优化和缓存
8. ⏭️ 权限控制和RLS策略
