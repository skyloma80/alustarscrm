# 订单管理系统完整开发计划

## 📋 项目概述

基于已讨论的订单文档流程、报关发货、财务管理和订单类型灵活配置，制定分阶段实施计划。

---

## 🔍 现有功能盘点（可复用）

### ✅ 已有的数据库表
- `orders` - 订单主表
- `order_items` - 订单产品明细
- `quotations` - 报价单
- `quotation_items` - 报价单明细
- `purchase_orders` - 采购订单
- `purchase_order_items` - 采购订单明细
- `customers` - 客户
- `suppliers` - 供应商
- `products` - 产品
- `projects` - 项目
- `files` - 文件管理

### ✅ 已有的 API
- `POST/GET /api/orders` - 订单 CRUD
- `GET /api/orders/[id]` - 订单详情
- `PUT /api/orders/[id]` - 更新订单
- `POST /api/quotations/[id]/convert-to-order` - 报价单转订单
- `POST/GET /api/purchase-orders` - 采购订单管理
- `POST /api/documents` - 文档上传
- `/api/customers`, `/api/suppliers`, `/api/products` - 基础数据

### ✅ 已有的 UI 组件
- `FileManager` - 文件管理器组件 ✅
- `CustomerSelectDialog` - 客户选择对话框
- `components/ui/*` - shadcn/ui 组件库（完整）
- `components/files/*` - 文件相关组件
- 订单列表页 (`/orders`)
- 订单详情页 (`/orders/[id]`)
- 订单编辑页 (`/orders/[id]/edit`)

### ✅ 已有的工具函数
- `generateOrderNumber()` - 订单号生成器
- `generateFilePathFromDB()` - 文件路径生成
- Supabase 客户端配置
- 邮件服务 (`email-service.ts`)

---

## 🎯 需要开发的功能（新增）

### 🆕 数据库表（新增）
- `shipments` - 发货批次 ⭐
- `customs_clearance` - 报关记录
- `order_payments` - 收付款记录
- `invoices` - 发票管理（PI/CI）
- `order_type_configs` - 订单类型配置
- `order_document_requirements` - 文档要求配置

### 🆕 API（新增）
- 发货批次管理
- 报关记录管理
- 收付款管理
- 发票生成和管理
- 订单状态推进（含文档验证）

### 🆕 UI 组件（新增）
- 订单详情页增强（多Tab设计）
- 发货批次管理 Tab
- 报关信息 Tab
- 物流信息 Tab
- 财务信息 Tab
- 文档管理 Tab（增强）
- 收款记录对话框
- 创建批次向导

---

## 📅 分阶段开发计划

---

## Phase 0: 准备工作（1天）

### 0.1 数据库迁移文件准备
**工作量**: 4小时

```sql
-- 创建迁移文件
supabase/migrations/50_order_management_system.sql
```

**内容**:
1. 扩展 `orders` 表（添加订单类型字段）
2. 创建 `order_payments` 表
3. 创建 `shipments` 表
4. 创建 `customs_clearance` 表
5. 创建 `invoices` 表
6. 创建 `order_type_configs` 表
7. 创建 `order_document_requirements` 表
8. 创建索引和外键
9. 插入默认配置数据

**复用**: 无（全新）

---

### 0.2 类型定义
**工作量**: 2小时

**文件**: `lib/types/order-management.ts`

```typescript
export type OrderType = 'manufacturing' | 'trading' | 'hybrid' | 'sample';
export type ShipmentStatus = 'preparing' | 'customs_clearing' | 'loaded' | 'in_transit' | 'arrived' | 'delivered';
export type PaymentType = 'deposit' | 'progress' | 'final' | 'full';
// ... 其他类型定义
```

**复用**: 
- 已有的 `Order`, `OrderItem` 类型可扩展
- 已有的 `FileItem` 类型可复用

---

## Phase 1: 订单类型和基础增强（3天）

### 1.1 订单类型配置（P0）
**工作量**: 1天

#### 数据库
- ✅ `orders` 表添加 `order_type` 字段（Migration）
- ✅ `order_type_configs` 表创建和数据初始化

#### API
**新建**: `app/api/order-types/route.ts`
```typescript
GET /api/order-types - 获取订单类型配置列表
GET /api/order-types/[type] - 获取特定类型配置
```

**复用**: 
- Supabase 客户端配置
- 标准 API 响应格式

#### UI
**修改**: `app/orders/new/page.tsx` (新建)
- 创建订单页面
- 订单类型选择界面（4种类型卡片）
- 根据类型显示对应的流程说明

**复用**:
- `Card`, `Button`, `Badge` 等 UI 组件
- 客户/项目选择组件（已有）

**交付物**:
- ✅ 订单类型配置 API
- ✅ 创建订单选择类型界面
- ✅ 数据库 migration

---

### 1.2 订单状态流程优化（P0）
**工作量**: 1天

#### API
**修改**: `app/api/orders/[id]/status/route.ts` (新建)
```typescript
PUT /api/orders/[id]/status - 更新订单状态
GET /api/orders/[id]/next-status - 获取允许的下一状态
POST /api/orders/[id]/status/validate - 验证状态推进条件
```

**逻辑**:
- 根据 `order_type` 获取允许的状态流程
- 验证文档完整性（根据 `order_document_requirements`）
- 支持强制推进（含原因记录）

**复用**:
- 现有的订单查询 API
- 现有的权限验证逻辑

#### UI
**修改**: `app/orders/[id]/page.tsx`
- 在订单详情页顶部添加状态进度条
- 根据订单类型显示对应的状态流程
- "推进到下一阶段"按钮（含文档验证）

**复用**:
- 现有的订单详情页布局
- 现有的 `Badge`, `Button` 组件

**交付物**:
- ✅ 状态推进 API
- ✅ 状态进度条 UI
- ✅ 文档验证逻辑

---

### 1.3 文档要求配置（P0）
**工作量**: 1天

#### 数据库
- ✅ `order_document_requirements` 表（Migration）
- ✅ 插入默认文档配置（生产型/贸易型）

#### API
**新建**: `app/api/orders/[id]/documents/requirements/route.ts`
```typescript
GET /api/orders/[id]/documents/requirements - 获取当前阶段文档要求
POST /api/orders/[id]/documents - 上传文档
GET /api/orders/[id]/documents - 获取订单所有文档
```

**复用**:
- ✅ 现有的 `/api/documents` API（文件上传）
- ✅ 现有的文件路径生成逻辑

#### UI
**修改**: 在订单详情页添加 "文档管理" Tab

**复用**:
- ✅ 现有的 `FileManager` 组件
- ✅ 现有的文件上传逻辑

**交付物**:
- ✅ 文档要求 API
- ✅ 文档管理 Tab
- ✅ 文档上传功能

---

## Phase 2: 财务管理（2天）

### 2.1 收付款管理（P0）
**工作量**: 1.5天

#### 数据库
- ✅ `order_payments` 表（Migration）
- ✅ 触发器：自动更新 `orders.paid_amount`

#### API
**新建**: `app/api/orders/[id]/payments/route.ts`
```typescript
POST /api/orders/[id]/payments - 记录收款
GET /api/orders/[id]/payments - 获取收款记录列表
PUT /api/orders/[id]/payments/[payment_id] - 更新收款（审核）
DELETE /api/orders/[id]/payments/[payment_id] - 删除收款记录
```

**逻辑**:
- 记录收款时上传银行凭证
- 自动计算订单已收/待收金额
- 收款审核（pending → verified）
- 全款收齐时提示可完成订单

**复用**:
- 文件上传 API
- 订单查询 API

#### UI
**新建**: `components/orders/payment-dialog.tsx`
- 记录收款对话框
- 支持上传多个凭证文件
- 快速选择金额（30%, 70%, 全款）

**修改**: 在订单详情页添加 "财务信息" Tab
- 收款明细表格
- "记录新收款" 按钮
- 收款进度条
- 待收款提醒

**复用**:
- ✅ `Dialog`, `Input`, `Select` 等 UI 组件
- ✅ 文件上传组件

**交付物**:
- ✅ 收付款 API
- ✅ 记录收款对话框
- ✅ 财务信息 Tab
- ✅ 自动更新已收金额

---

### 2.2 发票管理（P1）
**工作量**: 0.5天

#### 数据库
- ✅ `invoices` 表（Migration）

#### API
**新建**: `app/api/invoices/route.ts`
```typescript
POST /api/invoices - 创建发票（PI/CI）
GET /api/invoices - 获取发票列表
GET /api/invoices/[id] - 获取发票详情
PUT /api/invoices/[id] - 更新发票
```

**逻辑**:
- 形式发票（PI）关联到订单
- 商业发票（CI）关联到发货批次
- PDF 生成（Phase 3）

**复用**:
- 订单数据
- 产品明细

#### UI
**修改**: 在财务信息 Tab 添加发票管理区块
- 发票列表（PI/CI）
- "生成形式发票" 按钮
- 发票状态（草稿/已发送/已确认）

**复用**:
- ✅ `Table`, `Badge` 组件
- ✅ 现有的列表布局

**交付物**:
- ✅ 发票 API
- ✅ 发票管理 UI
- ⏳ PDF 生成（Phase 3）

---

## Phase 3: 报关与发货管理（4天）

### 3.1 发货批次管理（P0）
**工作量**: 2天

#### 数据库
- ✅ `shipments` 表（Migration）

#### API
**新建**: `app/api/orders/[id]/shipments/route.ts`
```typescript
POST /api/orders/[id]/shipments - 创建发货批次
GET /api/orders/[id]/shipments - 获取批次列表
GET /api/shipments/[id] - 获取批次详情
PUT /api/shipments/[id] - 更新批次信息
DELETE /api/shipments/[id] - 删除批次
```

**逻辑**:
- 从订单产品中选择部分发货
- 计算订单总发货进度
- 批次编号生成（SHP-YYYY-XXXXX-N）
- 批次完成后自动更新订单状态

**复用**:
- ✅ 订单产品明细
- ✅ 数字生成器逻辑（参考 `generateOrderNumber`）

#### UI
**新建**: `components/orders/shipment-wizard.tsx`
- 创建批次向导（步骤式）
  - 步骤1: 选择发货产品和数量
  - 步骤2: 填写运输信息
  - 步骤3: 确认创建

**新建**: 在订单详情页添加 "发货批次" Tab
- 批次总览（已发货数量/总数量）
- 批次列表（Tab 切换）
- 每个批次的详细信息
- "创建新批次" 按钮

**复用**:
- ✅ `Tabs`, `Card`, `Table` 组件
- ✅ 产品选择逻辑

**交付物**:
- ✅ 发货批次 API
- ✅ 批次创建向导
- ✅ 批次管理 Tab

---

### 3.2 报关记录管理（P0）
**工作量**: 1天

#### 数据库
- ✅ `customs_clearance` 表（Migration）

#### API
**新建**: `app/api/shipments/[id]/customs/route.ts`
```typescript
POST /api/shipments/[id]/customs - 创建报关记录
GET /api/shipments/[id]/customs - 获取报关记录
PUT /api/customs/[id] - 更新报关状态
```

**逻辑**:
- 关联到发货批次（不是订单）
- 上传报关文档（商业发票、装箱单、报关单）
- 报关状态追踪

**复用**:
- ✅ 文件上传 API
- ✅ 批次查询 API

#### UI
**修改**: 在发货批次详情中添加 "报关信息" 区块
- 报关状态
- 报关单号
- 报关文档列表
- 报关流程时间线

**复用**:
- ✅ `FileManager` 组件
- ✅ 状态徽章

**交付物**:
- ✅ 报关记录 API
- ✅ 报关信息 UI
- ✅ 报关文档上传

---

### 3.3 物流信息管理（P1）
**工作量**: 1天

#### API
**修改**: 扩展 `shipments` API
```typescript
PUT /api/shipments/[id]/tracking - 更新物流追踪信息
POST /api/shipments/[id]/loading-photos - 上传装柜照片
```

**逻辑**:
- 物流信息已整合在 `shipments` 表
- 提单信息管理
- 物流状态更新

**复用**:
- ✅ 批次查询 API
- ✅ 文件上传 API

#### UI
**修改**: 在发货批次详情中添加 "物流信息" 区块
- 集装箱信息（海运）
- 提单信息
- 物流追踪链接
- 装柜照片展示
- 物流状态时间线

**复用**:
- ✅ 图片预览组件
- ✅ 时间线组件（如果有）

**交付物**:
- ✅ 物流信息 API
- ✅ 物流信息 UI
- ✅ 装柜照片上传

---

## Phase 4: 采购订单增强（2天）

### 4.1 采购订单关联优化（P0）
**工作量**: 1天

#### 数据库
**修改**: `purchase_orders` 表
```sql
ALTER TABLE purchase_orders ADD COLUMN purpose TEXT;
-- 'raw_materials' (原材料), 'finished_goods' (成品)

ALTER TABLE purchase_orders ADD COLUMN order_type TEXT;
-- 关联的订单类型
```

#### API
**修改**: `app/api/purchase-orders/route.ts`
- 创建采购订单时，根据订单类型设置用途
- 贸易型订单：采购成品
- 生产型订单：采购原材料

**复用**:
- ✅ 现有的采购订单 API
- ✅ 只需添加字段逻辑

#### UI
**修改**: `app/purchase-orders/new/page.tsx`
- 创建采购订单时显示用途选择
- 根据关联订单自动设置用途

**修改**: 在订单详情页显示关联的采购订单
- 生产型：显示原材料采购订单
- 贸易型：显示供应商成品采购订单

**复用**:
- ✅ 现有的采购订单列表组件

**交付物**:
- ✅ 采购订单用途字段
- ✅ 采购订单关联显示

---

### 4.2 供应商验货管理（P1）
**工作量**: 1天

#### 数据库
**新建**: `supplier_inspections` 表（可选）
或使用文档系统记录

#### API
**新建**: `app/api/purchase-orders/[id]/inspection/route.ts`
```typescript
POST /api/purchase-orders/[id]/inspection - 记录验货结果
```

**逻辑**:
- 验货报告上传
- 验货状态（通过/不通过）
- 质量问题记录

**复用**:
- ✅ 文件上传 API

#### UI
**修改**: 在采购订单详情页添加 "验货记录" 区块
- 验货报告上传
- 验货状态
- 质量问题描述

**复用**:
- ✅ `FileManager` 组件

**交付物**:
- ✅ 验货记录 API
- ✅ 验货记录 UI

---

## Phase 5: 文档流程增强（2天）

### 5.1 文档上传和管理优化（P0）
**工作量**: 1天

#### API
**修改**: `app/api/documents/route.ts`
- 支持批量上传
- 自动分类到对应目录
- 文档版本管理

**逻辑**:
- 根据 `scope` 和 `ref_id` 自动生成路径
- 订单文档：`客户/项目/orders/ORD-XXX/阶段/`
- 批次文档：`客户/项目/orders/ORD-XXX/shipments/SHP-XXX/`
- 收款凭证：`客户/项目/orders/ORD-XXX/payments/`

**复用**:
- ✅ 现有的文件上传 API
- ✅ 现有的路径生成逻辑

#### UI
**修改**: `components/files/file-manager.tsx`
- 支持拖拽上传
- 批量选择和下载
- 文件预览（PDF/图片）

**复用**:
- ✅ 现有的 FileManager 组件（增强）

**交付物**:
- ✅ 文档上传优化
- ✅ 文件管理器增强

---

### 5.2 文档检查和提醒（P1）
**工作量**: 1天

#### API
**新建**: `app/api/orders/[id]/documents/check/route.ts`
```typescript
GET /api/orders/[id]/documents/check - 检查文档完整性
```

**逻辑**:
- 根据当前状态和订单类型
- 检查必需文档是否已上传
- 返回缺失文档列表

**复用**:
- ✅ 文档要求配置
- ✅ 订单文档列表

#### UI
**修改**: 在订单详情页添加文档缺失提醒
- 顶部警告条（缺少必需文档时）
- 点击跳转到文档管理 Tab
- 推进状态时自动检查

**复用**:
- ✅ `Alert` 组件

**交付物**:
- ✅ 文档检查 API
- ✅ 文档缺失提醒

---

## Phase 6: 报表和统计（2天）

### 6.1 财务报表（P1）
**工作量**: 1天

#### API
**新建**: `app/api/reports/financial/route.ts`
```typescript
GET /api/reports/financial/orders - 订单财务汇总
GET /api/reports/financial/payments - 收付款统计
```

**逻辑**:
- 按时间范围统计
- 订单金额、已收款、应收款
- 利润分析（如果有成本数据）

**复用**:
- ✅ 订单和收款数据

#### UI
**新建**: `app/reports/financial/page.tsx`
- 财务报表页面
- 图表展示（使用 recharts）
- 可导出 Excel

**复用**:
- ✅ `Card`, `Table` 组件
- ✅ 日期选择器

**交付物**:
- ✅ 财务报表 API
- ✅ 财务报表页面

---

### 6.2 订单统计（P1）
**工作量**: 1天

#### API
**新建**: `app/api/reports/orders/route.ts`
```typescript
GET /api/reports/orders/status - 订单状态统计
GET /api/reports/orders/by-type - 按类型统计
```

**逻辑**:
- 各状态订单数量
- 订单类型分布
- 按客户/项目统计

**复用**:
- ✅ 订单查询 API

#### UI
**新建**: `app/reports/orders/page.tsx`
- 订单统计页面
- 饼图、柱状图
- 数据表格

**复用**:
- ✅ 现有的图表组件（如果有）

**交付物**:
- ✅ 订单统计 API
- ✅ 订单统计页面

---

## Phase 7: 高级功能（2天）

### 7.1 邮件通知（P1）
**工作量**: 1天

#### API
**修改**: 扩展现有的 `email-service.ts`
- 订单状态变更通知
- 到港通知
- 收款确认通知

**逻辑**:
- 监听订单状态变更
- 监听批次到港
- 监听收款记录

**复用**:
- ✅ 现有的邮件服务

#### UI
**修改**: 在订单详情页添加 "发送通知" 按钮
- 手动发送通知给客户
- 选择通知模板

**复用**:
- ✅ `Dialog`, `Select` 组件

**交付物**:
- ✅ 邮件通知功能
- ✅ 手动发送通知

---

### 7.2 PDF 生成（P2）
**工作量**: 1天

#### API
**新建**: `app/api/orders/[id]/pdf/route.ts`
```typescript
GET /api/orders/[id]/pdf/pi - 生成形式发票 PDF
GET /api/orders/[id]/pdf/ci - 生成商业发票 PDF
GET /api/shipments/[id]/pdf/packing-list - 生成装箱单 PDF
```

**技术方案**:
- 使用 `react-pdf` 或 `puppeteer`
- 基于 HTML 模板生成

**复用**:
- ✅ 订单数据
- ✅ 产品明细

#### UI
**修改**: 在发票管理区块添加 "生成 PDF" 按钮
- 点击生成并下载

**复用**:
- ✅ 现有的下载逻辑

**交付物**:
- ✅ PDF 生成 API
- ✅ PDF 下载功能

---

## 📊 总体时间估算

| Phase | 功能模块 | 工作量 | 优先级 |
|-------|---------|-------|--------|
| Phase 0 | 准备工作 | 1天 | P0 |
| Phase 1 | 订单类型和基础增强 | 3天 | P0 |
| Phase 2 | 财务管理 | 2天 | P0 |
| Phase 3 | 报关与发货管理 | 4天 | P0 |
| Phase 4 | 采购订单增强 | 2天 | P0-P1 |
| Phase 5 | 文档流程增强 | 2天 | P0-P1 |
| Phase 6 | 报表和统计 | 2天 | P1 |
| Phase 7 | 高级功能 | 2天 | P1-P2 |
| **总计** | | **18天** | |

**说明**:
- P0（核心功能）：约 12 天
- P1（重要功能）：约 4 天
- P2（增强功能）：约 2 天

---

## 🎯 里程碑

### Milestone 1: MVP（最小可用产品） - 8天
- ✅ 订单类型配置
- ✅ 状态流程优化
- ✅ 文档管理基础
- ✅ 收付款管理
- ✅ 发货批次管理
- ✅ 报关记录管理

**可交付**：
- 支持生产型和贸易型订单
- 基础的文档流程管理
- 收付款记录和追踪
- 分批次发货和报关

---

### Milestone 2: 完整功能 - 14天
- 在 Milestone 1 基础上
- ✅ 物流信息管理
- ✅ 采购订单增强
- ✅ 文档检查和提醒
- ✅ 发票管理

**可交付**：
- 完整的订单生命周期管理
- 端到端的文档流程
- 采购订单与订单类型关联
- 完整的财务管理

---

### Milestone 3: 生产就绪 - 18天
- 在 Milestone 2 基础上
- ✅ 财务和订单报表
- ✅ 邮件通知
- ✅ PDF 生成

**可交付**：
- 生产环境可用的完整系统
- 自动化通知
- PDF 文档生成
- 数据统计和分析

---

## 🔧 技术栈确认

### 前端
- ✅ Next.js 15+ (App Router) - 已有
- ✅ TypeScript 5+ - 已有
- ✅ shadcn/ui + Radix UI - 已有
- ✅ Tailwind CSS - 已有
- ✅ Lucide React - 已有
- 🆕 recharts - 图表（需安装）
- 🆕 react-pdf 或 puppeteer - PDF 生成（需选择）

### 后端
- ✅ Supabase (PostgreSQL) - 已有
- ✅ Supabase Auth - 已有
- ✅ Next.js API Routes - 已有
- ✅ Supabase Realtime - 已有（可用于状态更新通知）

### 存储
- ✅ Supabase Storage - 已有（文件存储）
- ✅ 共享网盘结构 - 已设计

---

## 📝 开发规范

### 命名规范
- API 路由：`/api/资源/[id]/子资源`
- 组件：PascalCase（`PaymentDialog.tsx`）
- 工具函数：camelCase（`generateShipmentNumber`）
- 数据库表：snake_case（`order_payments`）

### 代码复用原则
1. **优先使用现有组件**：先检查 `components/ui/` 和 `components/`
2. **扩展而非重写**：现有 API 可满足需求时，扩展而非新建
3. **统一的数据流**：使用 Supabase 客户端统一查询
4. **类型共享**：所有类型定义放在 `lib/types/`

### Git 工作流
- 每个 Phase 独立分支：`feature/phase-1-order-types`
- 每个功能点独立 commit
- PR 合并前 code review
- 保持 main 分支可运行状态

---

## 🧪 测试策略

### 单元测试（Phase 完成后）
- API 端点测试
- 工具函数测试
- 业务逻辑验证

### 集成测试
- 订单创建到完成的完整流程
- 报价单转订单流程
- 分批发货流程
- 收付款流程

### E2E 测试（可选）
- 使用 Playwright
- 覆盖核心用户流程

---

## 📦 交付清单

### 代码
- ✅ 数据库迁移文件（8+个）
- ✅ API 路由（20+个）
- ✅ React 组件（30+个）
- ✅ 类型定义（完整）

### 文档
- ✅ 数据库 Schema 文档
- ✅ API 文档（含请求/响应示例）
- ✅ 用户操作手册
- ✅ 系统架构文档

### 测试
- ✅ 测试用例文档
- ✅ 测试数据脚本

---

## 🚀 部署建议

### 开发环境
- 本地 Supabase：`supabase start`
- 本地 Next.js：`npm run dev`

### 测试环境
- Supabase 测试项目
- Vercel 预览部署

### 生产环境
- Supabase 生产项目
- Vercel 生产部署
- 环境变量配置
- 备份策略

---

## 💡 风险和缓解

### 风险1：数据库迁移复杂度
**缓解**：
- 分阶段迁移，每个 Phase 独立
- 充分测试后再合并
- 保留回滚脚本

### 风险2：现有订单数据兼容性
**缓解**：
- 添加默认值（如 `order_type = 'manufacturing'`）
- 数据迁移脚本处理历史数据
- 灰度发布

### 风险3：性能问题（大量文档）
**缓解**：
- 文档分页加载
- 缩略图预览
- 懒加载

### 风险4：用户学习成本
**缓解**：
- 提供操作向导
- 内置帮助文档
- 逐步引导

---

## 📈 后续优化方向

### Phase 8+（未来）
- 移动端适配（响应式增强）
- 订单模板（快速创建）
- 批量操作（批量更新状态）
- 高级搜索和筛选
- 数据导出（Excel/CSV）
- 权限细粒度控制
- 审批工作流
- 与 ERP 系统集成
- 海关/船公司 API 对接
- 智能推荐（供应商、物流）

---

## ✅ 总结

这个开发计划：
- ✅ **充分复用**现有功能（订单 API、文件管理、UI 组件）
- ✅ **分阶段实施**，每个 Phase 可独立交付
- ✅ **优先级清晰**，P0 功能优先，P1/P2 可后续迭代
- ✅ **避免重复**，只开发新增功能
- ✅ **可扩展**，为未来功能留有空间

**预计 18 个工作日完成全部功能，MVP 可在 8 天内交付！** 🎉
