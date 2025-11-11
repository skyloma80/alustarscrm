# 📋 ExportCRM 开发计划 TODO 清单

> **项目完成度**: ~45% | **更新日期**: 2024年

---

## 🎯 优先级说明

- 🔴 **P0 - 紧急**: 核心业务流程，必须完成
- 🟡 **P1 - 重要**: 重要功能，尽快完成
- 🟢 **P2 - 正常**: 辅助功能，按计划完成
- 🔵 **P3 - 低优**: 优化功能，有时间再做

---

## 🔴 P0 - 核心业务模块（必须完成）

### 1️⃣ 产品管理完善 (1周)
- [ ] 创建 `/app/products/page.tsx` - 产品列表页
- [ ] 创建 `/app/products/[id]/edit/page.tsx` - 产品编辑页
- [ ] 添加产品搜索、筛选、排序功能
- [ ] 产品库存状态显示

**参考文件**: `app/customers/page.tsx`, `components/templates/list-page-template.tsx`

---

### 2️⃣ 报价管理 (2周) 🔴
- [ ] 创建 `/app/quotations/page.tsx` - 报价列表页
- [ ] 创建 `/app/quotations/[id]/page.tsx` - 报价详情页
- [ ] 创建 `/app/quotations/new/page.tsx` - 新建报价
- [ ] 创建 `/app/quotations/[id]/edit/page.tsx` - 编辑报价
- [ ] 报价项目明细管理（产品选择、数量、单价）
- [ ] 报价状态流转：Draft → Sent → Approved/Rejected/Expired
- [ ] 报价版本控制
- [ ] 报价 PDF 导出功能

**数据库表**: `quotations`, `quotation_items`, `quotation_costs`

---

### 3️⃣ 销售订单管理 (2周) 🔴
- [ ] 重命名 `app/orders/page.tsx.example` → `page.tsx`
- [ ] 完善订单列表页（搜索、筛选、状态管理）
- [ ] 创建 `/app/orders/[id]/page.tsx` - 订单详情页
- [ ] 创建 `/app/orders/new/page.tsx` - 新建订单
- [ ] 从报价单生成订单功能
- [ ] 订单状态跟踪
- [ ] 订单履行进度显示
- [ ] 关联发货和发票

**数据库表**: `orders`, `order_items`

---

### 4️⃣ 采购订单管理 (1.5周) 🔴
- [ ] 创建 `/app/purchase-orders/page.tsx` - 采购订单列表
- [ ] 创建 `/app/purchase-orders/[id]/page.tsx` - 采购订单详情
- [ ] 创建 `/app/purchase-orders/new/page.tsx` - 新建采购订单
- [ ] 完善 `app/suppliers/[id]/_components/purchase-orders-tab.tsx`
- [ ] 采购订单审批流程
- [ ] 收货确认功能

**数据库表**: `purchase_orders`, `purchase_order_items`

---

### 5️⃣ 样品管理 (0.5周)
- [ ] 创建 `/app/samples/page.tsx` - 样品管理列表
- [ ] 创建 `/app/samples/[id]/page.tsx` - 样品详情
- [ ] 样品申请表单
- [ ] 样品状态跟踪
- [ ] 样品成本记录

**数据库表**: `samples`

---

## 🟡 P1 - 物流与单证（重要功能）

### 6️⃣ 物流订舱管理 (2周)
- [ ] 创建 `/app/logistics/page.tsx` - 物流管理主页
- [ ] 创建 `/app/logistics/bookings/page.tsx` - 订舱管理
- [ ] 创建 `/app/logistics/bookings/[id]/page.tsx` - 订舱详情
- [ ] 订舱申请表单
- [ ] 船公司信息管理

**需要新建数据库表** (Migration 011)

---

### 7️⃣ 单证管理 (1.5周)
- [ ] 创建 `/app/documents/page.tsx` - 单证管理
- [ ] 提单管理（Bill of Lading）
- [ ] 商业发票（Commercial Invoice）
- [ ] 装箱单（Packing List）
- [ ] 原产地证书
- [ ] 单证 PDF 生成

---

### 8️⃣ 物流跟踪 (0.5周)
- [ ] 创建 `/app/logistics/tracking/page.tsx`
- [ ] 货物位置跟踪
- [ ] 物流状态更新
- [ ] 物流时间轴展示

---

## 🟡 P1 - 财务管理（重要功能）

### 9️⃣ 发票管理 (1周)
- [ ] 创建 `/app/invoices/page.tsx` - 发票列表
- [ ] 创建 `/app/invoices/[id]/page.tsx` - 发票详情
- [ ] 创建 `/app/invoices/new/page.tsx` - 新建发票
- [ ] 发票类型管理
- [ ] 发票状态跟踪
- [ ] 发票 PDF 生成

**数据库表**: `invoices`

---

### 🔟 收付款管理 (1周)
- [ ] 创建 `/app/payments/page.tsx` - 收付款列表
- [ ] 创建 `/app/payments/new/page.tsx` - 新建收付款
- [ ] 付款申请流程
- [ ] 银行账户管理
- [ ] 付款凭证上传
- [ ] 账款对账功能

**数据库表**: `payments`

---

### 1️⃣1️⃣ 汇率管理 (0.5周)
- [ ] 创建 `/app/finance/exchange-rates/page.tsx`
- [ ] 汇率历史记录
- [ ] 汇率自动更新
- [ ] 多币种转换

---

### 1️⃣2️⃣ 财务报表 (0.5周)
- [ ] 利润分析报表
- [ ] 应收应付报表
- [ ] 现金流报表
- [ ] 完善项目详情页的 Financials Tab

---

## 🟢 P2 - 辅助功能（按计划完成）

### 1️⃣3️⃣ 线索管理 (1周)
- [ ] 创建 `/app/leads/page.tsx` - 线索列表
- [ ] 创建 `/app/leads/[id]/page.tsx` - 线索详情
- [ ] 创建 `/app/leads/new/page.tsx` - 新建线索
- [ ] 线索转换为客户
- [ ] 线索评分系统
- [ ] 线索分配规则

**数据库表**: `leads`

---

### 1️⃣4️⃣ 审批流程 (1周)
- [ ] 创建 `/app/approvals/page.tsx` - 审批中心
- [ ] 我的审批任务
- [ ] 审批历史记录
- [ ] 审批流程配置
- [ ] 集成到报价、采购等模块

**数据库表**: `approval_flows`, `approvals`

---

### 1️⃣5️⃣ 通知系统 (0.5周)
- [ ] 完善 Header 中的通知中心
- [ ] 创建 `/app/notifications/page.tsx`
- [ ] 通知偏好设置
- [ ] 实时通知推送
- [ ] 邮件通知集成

**数据库表**: `notifications`

---

### 1️⃣6️⃣ 报表与分析 (0.5周)
- [ ] 创建 `/app/reports/page.tsx` - 报表中心
- [ ] 销售报表
- [ ] 采购报表
- [ ] 客户分析
- [ ] 供应商分析
- [ ] 数据导出功能

---

## 🔵 P3 - 风险合规与优化（低优先级）

### 1️⃣7️⃣ 风险管理 (1周)
- [ ] 创建 `/app/risk/dashboard/page.tsx`
- [ ] 客户信用评估
- [ ] 风险预警规则
- [ ] 风险等级划分
- [ ] 风险事件记录

---

### 1️⃣8️⃣ 合规管理 (1周)
- [ ] 创建 `/app/compliance/page.tsx`
- [ ] 合规检查清单
- [ ] 合规文档管理
- [ ] 出口管制检查
- [ ] 合规报告生成

---

## 🔧 技术债务与优化

### 代码优化
- [ ] 仪表板数据改为真实数据源
- [ ] 优化数据库查询性能
- [ ] 实现数据缓存策略
- [ ] 代码重构：提取公共组件
- [ ] TypeScript 类型完善

### 性能优化
- [ ] 图片懒加载和优化
- [ ] 实现虚拟滚动
- [ ] 代码分割和懒加载
- [ ] 优化首屏加载时间

### 安全性
- [ ] 完善 RLS 策略
- [ ] API 路由权限验证
- [ ] XSS 和 CSRF 防护
- [ ] 敏感数据加密

### 测试
- [ ] 单元测试
- [ ] 集成测试
- [ ] E2E 测试
- [ ] 性能测试

---

## 📊 开发进度追踪

| 阶段 | 模块 | 预计时间 | 状态 | 完成度 |
|------|------|---------|------|--------|
| Phase 1 | 产品管理 | 1周 | ⏳ 待开始 | 0% |
| Phase 1 | 报价管理 | 2周 | ⏳ 待开始 | 0% |
| Phase 1 | 订单管理 | 2周 | ⏳ 待开始 | 0% |
| Phase 1 | 采购管理 | 1.5周 | ⏳ 待开始 | 0% |
| Phase 1 | 样品管理 | 0.5周 | ⏳ 待开始 | 0% |
| Phase 2 | 物流管理 | 2周 | ⏳ 待开始 | 0% |
| Phase 2 | 单证管理 | 1.5周 | ⏳ 待开始 | 0% |
| Phase 2 | 物流跟踪 | 0.5周 | ⏳ 待开始 | 0% |
| Phase 3 | 发票管理 | 1周 | ⏳ 待开始 | 0% |
| Phase 3 | 收付款管理 | 1周 | ⏳ 待开始 | 0% |
| Phase 3 | 汇率管理 | 0.5周 | ⏳ 待开始 | 0% |
| Phase 3 | 财务报表 | 0.5周 | ⏳ 待开始 | 0% |

---

## 🚀 快速开始

### 推荐开发顺序

1. **产品列表页** - 完善产品管理基础
2. **报价管理** - 核心销售功能
3. **订单管理** - 完成销售闭环
4. **采购订单** - 完成采购闭环
5. **物流订舱** - 物流管理起点
6. **发票管理** - 财务基础
7. **线索管理** - 销售漏斗
8. **审批流程** - 业务流程控制

---

**最后更新**: 2024年
