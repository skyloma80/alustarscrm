# 数据库字段分析报告 - Dashboard Recent Activity

**生成时间**: 2025-12-08  
**分析目标**: 检查所有表是否具备 `created_at` 和 `created_by` 字段

---

## 📊 统计概览

| 指标 | 数量 | 百分比 |
|------|------|--------|
| **总表数** | 48 | 100% |
| ✅ **两个字段都有** | 18 | 37.5% |
| ⚠️ **只有 created_at** | 28 | 58.3% |
| ⚠️ **只有 created_by** | 0 | 0% |
| ❌ **两个字段都没有** | 2 | 4.2% |
| **需要修复的表** | 30 | 62.5% |

---

## ✅ 符合要求的表（18个）

这些表已经具备 `created_at` 和 `created_by` 字段，可以直接用于 Dashboard Recent Activity：

1. `004_customers` - 客户
2. `005_customs_brokers` - 报关行
3. `006_files` - 文件
4. `007_freight_forwarders` - 货代
5. `009_inspection_agencies` - 验货机构
6. `010_insurance_companies` - 保险公司
7. `011_logistics_providers` - 物流供应商
8. `023_projects` - 项目 ⭐
9. `029_rfqs` - RFQ ⭐
10. `031_orders` - 销售订单 ⭐
11. `041_order_payments` - 订单付款
12. `042_purchase_orders` - 采购订单 ⭐
13. `046_shipments` - 发货批次
14. `047_customs_clearance` - 报关记录
15. `048_invoices` - 发票/PI ⭐
16. `049_product_cost_history` - 产品成本历史
17. `052_purchase_order_payments` - 采购订单付款
18. `054_tasks` - 任务 ⭐

**⭐ 标记的表特别适合在 Recent Activity 中展示**

---

## ⚠️ 缺少 created_by 字段的表（28个）

这些表有 `created_at` 但缺少 `created_by`，需要添加字段：

### 核心业务表（需优先修复）

**⚠️ 重要发现**：
- **`028_quotations`** 使用 `prepared_by` 字段（准备人 = 创建人）✅ 无需添加
- **`022_leads`** 使用 `owner_id` 字段（拥有者 = 创建人）✅ 无需添加

**真正需要添加的**：
1. **`018_suppliers`** - 供应商 ❌ 需添加
2. **`027_products`** - 产品 ❌ 需添加

**明细表（不需要修复）**：
3. **`037_rfq_quotations`** - RFQ供应商报价
4. **`034_quotation_items`** - 报价单明细
5. **`036_rfq_items`** - RFQ明细
6. **`040_order_items`** - 订单明细
7. **`051_purchase_order_items`** - 采购订单明细

### 配置表

10. **`001_app_config`** - 系统配置
11. **`003_certifications`** - 认证
12. **`008_incoterm_cost_templates`** - Incoterm成本模板
13. **`012_order_document_requirements`** - 订单文档要求
14. **`013_payment_terms`** - 付款条款
15. **`014_ports`** - 港口
16. **`015_product_categories`** - 产品分类
17. **`017_shipping_lines`** - 船公司
18. **`055_task_templates`** - 任务模板

### 关联表

19. **`020_user_settings`** - 用户设置
20. **`021_customer_contacts`** - 客户联系人
21. **`024_supplier_bank_accounts`** - 供应商银行账户
22. **`025_supplier_contacts`** - 供应商联系人
23. **`026_document_processing_jobs`** - 文档处理任务
24. **`030_extracted_records`** - 提取记录
25. **`038_rfq_suppliers`** - RFQ供应商关联
26. **`039_order_cost_allocations`** - 订单成本分配
27. **`043_quotation_cost_allocations`** - 报价单成本分配
28. **`045_rfq_quotation_items`** - RFQ供应商报价明细

---

## ❌ 两个字段都缺少的表（2个）

这些表是关联表或中间表，可能不需要这两个字段：

1. **`050_products_projects`** - 产品-项目关联表
2. **`053_rfq_product_selections`** - RFQ产品选择

**建议**: 这两个表是纯关联表，可以考虑不添加这些字段。

---

## 🎯 Dashboard Recent Activity 推荐数据源

基于当前字段情况，以下表可以立即用于 Recent Activity：

### 优先级 1 - 核心业务活动（已就绪）

```sql
-- 项目创建
SELECT 
  'project' as type,
  name as title,
  created_by,
  created_at
FROM projects
ORDER BY created_at DESC
LIMIT 10;

-- 销售订单
SELECT 
  'order' as type,
  order_number as title,
  created_by,
  created_at
FROM orders
ORDER BY created_at DESC
LIMIT 10;

-- 采购订单
SELECT 
  'purchase_order' as type,
  po_number as title,
  created_by,
  created_at
FROM purchase_orders
ORDER BY created_at DESC
LIMIT 10;

-- RFQ
SELECT 
  'rfq' as type,
  rfq_number as title,
  created_by,
  created_at
FROM rfqs
ORDER BY created_at DESC
LIMIT 10;

-- 形式发票
SELECT 
  'invoice' as type,
  invoice_number as title,
  created_by,
  created_at
FROM invoices
ORDER BY created_at DESC
LIMIT 10;

-- 任务
SELECT 
  'task' as type,
  title,
  created_by,
  created_at
FROM tasks
ORDER BY created_at DESC
LIMIT 10;
```

### 优先级 2 - 需要添加 created_by 后可用

```sql
-- 报价单（需添加 created_by）
SELECT 
  'quotation' as type,
  quotation_number as title,
  created_by,  -- ⚠️ 需要添加
  created_at
FROM quotations
ORDER BY created_at DESC
LIMIT 10;

-- 客户线索（需添加 created_by）
SELECT 
  'lead' as type,
  company_name as title,
  created_by,  -- ⚠️ 需要添加
  created_at
FROM leads
ORDER BY created_at DESC
LIMIT 10;

-- 供应商（需添加 created_by）
SELECT 
  'supplier' as type,
  name as title,
  created_by,  -- ⚠️ 需要添加
  created_at
FROM suppliers
ORDER BY created_at DESC
LIMIT 10;
```

---

## 🔧 修复建议

### 方案 A: 最小化修复（推荐✅）

**只为真正缺少创建人字段的表添加 `created_by`**

已创建 Migration: `supabase/migrations/66_add_created_by_to_core_tables.sql`

```sql
-- 只修复这两个表
ALTER TABLE suppliers ADD COLUMN created_by UUID REFERENCES users(id);
ALTER TABLE products ADD COLUMN created_by UUID REFERENCES users(id);

-- quotations 使用 prepared_by（无需添加）
-- leads 使用 owner_id（无需添加）

-- 创建索引
CREATE INDEX idx_suppliers_created_by ON suppliers(created_by);
CREATE INDEX idx_products_created_by ON products(created_by);
```

**Dashboard 查询时的字段映射**：
```sql
-- 报价单 - 使用 prepared_by
SELECT 'quotation', quotation_number, prepared_by as created_by, created_at
FROM quotations;

-- 线索 - 使用 owner_id  
SELECT 'lead', company_name, owner_id as created_by, created_at
FROM leads;

-- 供应商 - 使用新添加的 created_by
SELECT 'supplier', name, created_by, created_at
FROM suppliers;

-- 产品 - 使用新添加的 created_by
SELECT 'product', name, created_by, created_at
FROM products;
```

### 为什么只修复 2 个表？

1. **quotations** 已有 `prepared_by` - 语义等同于创建人 ✅
2. **leads** 已有 `owner_id` - 语义等同于创建人 ✅
3. **suppliers** 无创建人字段 - 需要添加 ❌
4. **products** 无创建人字段 - 需要添加 ❌

**明细表不需要修复**：
- 明细表记录的是产品行项目，不需要记录创建人
- Dashboard 不会显示明细表的活动
- 保持数据库结构简洁

---

## 📝 实现 Recent Activity 的代码示例

```typescript
// app/api/dashboard/recent-activity/route.ts

export async function GET() {
  const supabase = createClient()
  
  // 混合查询多个表的最近活动
  const activities = []
  
  // 1. 项目
  const { data: projects } = await supabase
    .from('projects')
    .select('id, name, created_by, created_at')
    .order('created_at', { ascending: false })
    .limit(5)
  
  activities.push(...(projects || []).map(p => ({
    type: 'project',
    title: `新项目: ${p.name}`,
    created_by: p.created_by,
    created_at: p.created_at,
    url: `/projects/${p.id}`
  })))
  
  // 2. 销售订单
  const { data: orders } = await supabase
    .from('orders')
    .select('id, order_number, created_by, created_at')
    .order('created_at', { ascending: false })
    .limit(5)
  
  activities.push(...(orders || []).map(o => ({
    type: 'order',
    title: `订单 ${o.order_number}`,
    created_by: o.created_by,
    created_at: o.created_at,
    url: `/orders/${o.id}`
  })))
  
  // 3. RFQ
  const { data: rfqs } = await supabase
    .from('rfqs')
    .select('id, rfq_number, created_by, created_at')
    .order('created_at', { ascending: false })
    .limit(5)
  
  activities.push(...(rfqs || []).map(r => ({
    type: 'rfq',
    title: `询价单 ${r.rfq_number}`,
    created_by: r.created_by,
    created_at: r.created_at,
    url: `/rfqs/${r.id}`
  })))
  
  // 4. 采购订单
  const { data: pos } = await supabase
    .from('purchase_orders')
    .select('id, po_number, created_by, created_at')
    .order('created_at', { ascending: false })
    .limit(5)
  
  activities.push(...(pos || []).map(p => ({
    type: 'purchase_order',
    title: `采购订单 ${p.po_number}`,
    created_by: p.created_by,
    created_at: p.created_at,
    url: `/purchase-orders/${p.id}`
  })))
  
  // 5. 任务
  const { data: tasks } = await supabase
    .from('tasks')
    .select('id, title, created_by, created_at')
    .order('created_at', { ascending: false })
    .limit(5)
  
  activities.push(...(tasks || []).map(t => ({
    type: 'task',
    title: t.title,
    created_by: t.created_by,
    created_at: t.created_at,
    url: `/tasks/${t.id}`
  })))
  
  // 按时间排序，取最近10条
  const sorted = activities
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 10)
  
  return NextResponse.json({ activities: sorted })
}
```

---

## 🎨 前端组件示例

```tsx
// components/dashboard/recent-activity.tsx

export function RecentActivity() {
  const [activities, setActivities] = useState([])
  
  useEffect(() => {
    fetch('/api/dashboard/recent-activity')
      .then(res => res.json())
      .then(data => setActivities(data.activities))
  }, [])
  
  const getIcon = (type: string) => {
    switch(type) {
      case 'project': return <FolderIcon />
      case 'order': return <ShoppingCartIcon />
      case 'rfq': return <FileTextIcon />
      case 'purchase_order': return <PackageIcon />
      case 'task': return <CheckSquareIcon />
      default: return <CircleIcon />
    }
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="mt-1">{getIcon(activity.type)}</div>
              <div className="flex-1">
                <Link href={activity.url} className="font-medium hover:underline">
                  {activity.title}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {formatDistanceToNow(new Date(activity.created_at))} ago
                </p>
              </div>
            </div>
          ))}
        </div>
        <Button variant="link" className="mt-4">
          View All Activity →
        </Button>
      </CardContent>
    </Card>
  )
}
```

---

## 总结

**当前状态**:
- ✅ **18个表**已就绪，可立即用于 Dashboard
- ⚠️ **30个表**需要添加字段

**推荐行动**:
1. 立即使用已就绪的18个表实现基础版 Recent Activity
2. 创建 migration 为核心业务表添加 `created_by` 字段
3. 逐步扩展 Recent Activity 功能

**优先级**:
- 🔴 高优先级：quotations, leads, suppliers, products
- 🟡 中优先级：明细表
- 🟢 低优先级：配置表
