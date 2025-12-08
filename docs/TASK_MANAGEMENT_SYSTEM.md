# 任务管理系统使用指南

## 📋 功能概述

任务管理系统能够**根据订单、项目的关键节点自动生成待办任务**，帮助团队及时处理业务流程中的重要事项。

### 核心特性

✅ **智能任务生成** - 根据业务节点自动创建任务  
✅ **多维度筛选** - 按状态、优先级、到期日期筛选  
✅ **快速跳转** - 点击任务直接跳转到相关页面处理  
✅ **Dashboard集成** - 首页显示待办任务统计和列表  
✅ **逾期提醒** - 自动标记逾期任务并高亮显示  

---

## 📊 任务类型

系统支持以下10种任务类型：

| 类型 | 说明 | 触发场景 |
|------|------|---------|
| **order_follow_up** | 订单跟进 | 订单状态变化时 |
| **payment_reminder** | 付款提醒 | 付款到期前3天 |
| **procurement_arrange** | 采购安排 | 订单进入采购阶段 |
| **shipping_arrange** | 发货安排 | 订单准备发货时 |
| **logistics_tracking** | 物流追踪 | 订单已发货时 |
| **customer_confirm** | 客户确认 | 订单送达后 |
| **supplier_follow_up** | 供应商跟进 | 创建PO、交货临近时 |
| **project_follow_up** | 项目跟进 | 项目创建、长时间无活动时 |
| **document_prepare** | 文档准备 | 需要准备文档时 |
| **custom** | 自定义任务 | 手动创建 |

---

## 🚀 使用方式

### 1. 查看任务

#### Dashboard（首页）
- **待办任务统计** - 显示pending任务数量
- **最近3个任务** - 显示最紧急的待办任务
- **点击任务** - 直接跳转到相关页面
- **查看全部** - 点击"查看全部"按钮跳转到任务列表

#### 任务列表页（/tasks）
- **筛选** - 按状态、优先级筛选任务
- **排序** - 按到期日期和优先级排序
- **操作** - 标记完成、快速跳转

#### 项目详情页
- **项目任务Tab** - 显示该项目相关的所有任务
- **快速处理** - 点击任务跳转到对应功能页面

### 2. 任务状态

| 状态 | 说明 | 徽章颜色 |
|------|------|---------|
| **pending** | 待处理 | 黄色 |
| **in_progress** | 进行中 | 蓝色 |
| **completed** | 已完成 | 绿色 |
| **overdue** | 已逾期 | 红色 |
| **cancelled** | 已取消 | 灰色 |

### 3. 优先级

| 级别 | 说明 | 徽章颜色 | 使用场景 |
|------|------|---------|---------|
| **urgent** | 紧急 | 红色 | 今天必须处理 |
| **high** | 高 | 橙色 | 3天内处理 |
| **medium** | 中 | 蓝色 | 1周内处理 |
| **low** | 低 | 灰色 | 有空时处理 |

---

## ⚙️ 自动任务生成

### 触发规则

系统内置了10个任务模板，会在特定事件发生时自动创建任务：

#### 销售订单相关

```
confirmed → procurement
  ↓
自动创建任务："订单 ORD-2025-00001 需要安排采购"
- 优先级：high
- 到期：1天后
```

```
procurement → ready_to_ship
  ↓
自动创建任务："订单 ORD-2025-00001 需要安排发货"
- 优先级：high
- 到期：2天后
```

```
ready_to_ship → shipped
  ↓
自动创建任务："订单 ORD-2025-00001 物流追踪"
- 优先级：medium
- 到期：3天后
```

```
shipped → delivered
  ↓
自动创建任务："订单 ORD-2025-00001 等待客户签收确认"
- 优先级：medium
- 到期：1天后
```

#### 采购订单相关

```
创建 PO
  ↓
自动创建任务："发送采购订单 PO-2025-00001 给供应商"
- 优先级：high
- 到期：1天后
```

```
交货日期前5天
  ↓
自动创建任务："采购订单 PO-2025-00001 交货日期临近"
- 优先级：high
- 到期：当天
```

#### 付款提醒

```
付款到期前3天
  ↓
自动创建任务："订单 XXX 付款即将到期"
- 优先级：high
- 到期：当天
```

---

## 🔧 如何在代码中触发自动任务

### 方法一：调用自动生成API

在订单状态变化、创建PO等操作后调用任务生成API：

```typescript
// 示例：订单状态变更为procurement时自动生成任务
const generateTaskForOrder = async (orderId: string, orderNumber: string, customerName: string) => {
  const res = await fetch('/api/tasks/auto-generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      trigger_event: 'order_status_to_procurement',  // 触发事件
      ref_type: 'order',                             // 关联类型
      ref_id: orderId,                               // 关联ID
      ref_number: orderNumber,                       // 关联编号
      context: {                                     // 模板变量
        order_number: orderNumber,
        customer_name: customerName
      }
    })
  })
  
  const data = await res.json()
  console.log(`✅ 自动创建了 ${data.created} 个任务`)
}
```

### 方法二：在订单状态更新API中集成

**文件**: `app/api/orders/[id]/status/route.ts`

```typescript
export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const { id } = params
  const { status } = await request.json()
  
  // 1. 更新订单状态
  const { data: order, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', id)
    .select('*, customers(name)')
    .single()
  
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  
  // 2. 自动生成任务
  const triggerEventMap: { [key: string]: string } = {
    'procurement': 'order_status_to_procurement',
    'ready_to_ship': 'order_status_to_ready_to_ship',
    'shipped': 'order_status_to_shipped',
    'delivered': 'order_status_to_delivered'
  }
  
  const triggerEvent = triggerEventMap[status]
  
  if (triggerEvent) {
    // 调用任务生成API（可以在后台异步执行）
    fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/tasks/auto-generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        trigger_event: triggerEvent,
        ref_type: 'order',
        ref_id: order.id,
        ref_number: order.order_number,
        context: {
          order_number: order.order_number,
          customer_name: order.customers?.name || '客户'
        }
      })
    }).catch(err => console.error('⚠️ 任务生成失败:', err))
  }
  
  return NextResponse.json(order)
}
```

### 方法三：手动创建任务

```typescript
// 创建自定义任务
const createCustomTask = async () => {
  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: '跟进客户需求',
      description: '与客户确认最新需求变更',
      task_type: 'custom',
      priority: 'high',
      status: 'pending',
      ref_type: 'project',
      ref_id: 'project-id',
      ref_number: 'PRJ-2025-00001',
      action_url: '/projects/project-id',
      due_date: '2025-12-10',
      notes: '备注信息'
    })
  })
  
  const task = await res.json()
  console.log('✅ 任务创建成功:', task.id)
}
```

---

## 📝 数据库表结构

### tasks表

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | TEXT | 任务ID |
| `title` | TEXT | 任务标题 |
| `description` | TEXT | 任务描述 |
| `task_type` | TEXT | 任务类型 |
| `priority` | TEXT | 优先级 |
| `status` | TEXT | 状态 |
| `ref_type` | TEXT | 关联类型（order/purchase_order/project等） |
| `ref_id` | TEXT | 关联对象ID |
| `ref_number` | TEXT | 关联对象编号 |
| `action_url` | TEXT | 快速跳转URL |
| `due_date` | DATE | 到期日期 |
| `auto_generated` | BOOLEAN | 是否自动生成 |
| `generation_rule` | TEXT | 生成规则标识 |

### task_templates表

| 字段 | 说明 |
|------|------|
| `trigger_event` | 触发事件名称 |
| `title_template` | 标题模板（支持变量） |
| `description_template` | 描述模板 |
| `due_days` | 到期天数（相对于触发时间） |

---

## 🔄 完整业务流程示例

### 场景：销售订单从创建到完成

```
1. 创建订单（draft）
   ↓
2. 客户确认（confirmed）
   ↓
   ✅ 自动创建任务："安排供应商采购"
   - 优先级：高
   - 到期：明天
   ↓
3. 用户处理任务 → 进入采购阶段（procurement）
   ↓
   ✅ 自动创建任务："安排发货物流"
   - 优先级：高
   - 到期：2天后
   ↓
4. 货物到齐（ready_to_ship）
   ↓
   ✅ 自动创建任务："物流追踪"
   - 优先级：中
   - 到期：3天后
   ↓
5. 已发货（shipped）
   ↓
   ✅ 自动创建任务："客户签收确认"
   - 优先级：中
   - 到期：1天后
   ↓
6. 已交付（delivered）
   ↓
   用户标记任务完成
   ↓
7. 订单完成（completed）
```

---

## 🎯 最佳实践

### 1. 及时处理高优先级任务
- 每天查看Dashboard的待办任务统计
- 优先处理标记为"urgent"和"high"的任务
- 对逾期任务立即采取行动

### 2. 合理设置到期日期
- 根据实际业务周期设置合理的到期日期
- 给自己留出缓冲时间
- 考虑周末和节假日

### 3. 定期检查和清理
- 每周检查一次所有pending任务
- 将不再需要的任务标记为cancelled
- 及时标记已完成的任务为completed

### 4. 善用快速跳转
- 点击任务直接跳转到对应页面处理
- 避免在多个页面之间来回切换
- 提高处理效率

### 5. 自定义任务模板
- 根据团队实际需求添加新的任务模板
- 在`task_templates`表中插入新规则
- 调整现有模板的到期天数和优先级

---

## 🔧 维护和优化

### 定期清理逾期任务

每天自动运行一次逾期检查（建议配置Cron Job）：

```bash
# 调用检查逾期任务的API
curl -X POST https://your-domain.com/api/tasks/check-overdue
```

或在代码中定期调用：

```typescript
// 在后台定时任务中执行
setInterval(async () => {
  const res = await fetch('/api/tasks/check-overdue', { method: 'POST' })
  const data = await res.json()
  console.log(`✅ 标记了 ${data.count} 个逾期任务`)
}, 24 * 60 * 60 * 1000) // 每24小时执行一次
```

### 监控任务统计

```typescript
// 获取任务统计信息
const getTaskStats = async () => {
  const res = await fetch('/api/tasks/stats')
  const stats = await res.json()
  
  console.log('任务统计:', {
    总数: stats.total,
    待处理: stats.byStatus.pending,
    进行中: stats.byStatus.in_progress,
    已逾期: stats.byStatus.overdue,
    今日到期: stats.byDueDate.due_today
  })
}
```

---

## 📚 API参考

### GET /api/tasks
获取任务列表

**查询参数**:
- `status` - 状态筛选
- `priority` - 优先级筛选
- `ref_type` - 关联类型筛选
- `limit` - 返回数量（默认50）
- `offset` - 分页偏移

### POST /api/tasks
创建任务

### GET /api/tasks/[id]
获取单个任务

### PATCH /api/tasks/[id]
更新任务

### DELETE /api/tasks/[id]
删除任务

### POST /api/tasks/auto-generate
自动生成任务

### GET /api/tasks/stats
获取任务统计

### POST /api/tasks/check-overdue
检查并标记逾期任务

---

## ✅ 总结

任务管理系统通过**自动化任务生成**，确保关键业务节点不被遗漏。结合Dashboard的待办提醒和快速跳转功能，大幅提升团队的工作效率和响应速度。

### 下一步
1. 运行数据库迁移：`supabase db reset`
2. 访问 `/tasks` 查看任务列表
3. 在订单状态变化时观察任务自动生成
4. 根据实际需求调整任务模板配置
