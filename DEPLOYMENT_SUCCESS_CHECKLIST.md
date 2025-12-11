# ✅ 部署成功检查清单

项目ID: `bqdihfhjqjfvmzbhkvub`
部署时间: 2025-12-11

---

## 📊 数据库表验证

访问: https://supabase.com/dashboard/project/bqdihfhjqjfvmzbhkvub/editor

### 核心业务表
- [ ] `customers` - 客户管理
- [ ] `projects` - 项目管理
- [ ] `products` - 产品管理
- [ ] `quotations` - 报价单
- [ ] `quotation_items` - 报价明细
- [ ] `rfqs` - 询价单
- [ ] `rfq_items` - 询价明细
- [ ] `rfq_quotations` - 供应商报价
- [ ] `rfq_quotation_items` - 供应商报价明细
- [ ] `purchase_orders` - 采购订单
- [ ] `purchase_order_items` - 采购订单明细
- [ ] `orders` - 销售订单
- [ ] `order_items` - 销售订单明细
- [ ] `invoices` - 形式发票

### 文件管理
- [ ] `files` - 文件记录
- [ ] Storage buckets: `documents`, `products`

### 系统配置
- [ ] `app_config` - 应用配置
- [ ] `profiles` - 用户资料
- [ ] `product_cost_history` - 成本历史
- [ ] `exchange_rates` - 汇率表

### 订单管理（Phase 1-7）
- [ ] `order_payments` - 收付款记录
- [ ] `shipments` - 发货批次
- [ ] `order_document_requirements` - 文档清单配置
- [ ] `tasks` - 任务管理
- [ ] `task_assignments` - 任务分配

### 采购管理
- [ ] `purchase_order_payments` - 采购付款
- [ ] `purchase_order_payment_items` - 付款明细

### 报关管理（如果修复成功）
- [ ] `customs_declarations` - 报关记录
- [ ] `customs_declaration_items` - 报关明细
- [ ] `customs_fees` - 报关费用

---

## 🔑 环境变量配置

### 文件: `.env.production`

```env
# 已配置
NEXT_PUBLIC_SUPABASE_URL=https://bqdihfhjqjfvmzbhkvub.supabase.co

# 需要从 Dashboard 获取
NEXT_PUBLIC_SUPABASE_ANON_KEY=从 Settings → API 复制
SUPABASE_SERVICE_ROLE_KEY=从 Settings → API 复制
```

获取 API Keys:
```
https://supabase.com/dashboard/project/bqdihfhjqjfvmzbhkvub/settings/api
```

---

## 🧪 功能测试

### 1. 数据库连接测试

访问应用（本地测试）:
```bash
# 修改 .env.local 为生产环境
NEXT_PUBLIC_SUPABASE_URL=https://bqdihfhjqjfvmzbhkvub.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# 重启开发服务器
npm run dev
```

### 2. 创建测试数据

- [ ] 创建客户
- [ ] 创建项目
- [ ] 创建产品
- [ ] 创建报价单
- [ ] 文件上传测试

---

## 🚀 部署到生产环境

### 选项1: 腾讯云 Webify

1. 访问: https://console.cloud.tencent.com/webify
2. 创建应用 → 连接 Git → 选择 `production` 分支
3. 配置环境变量（复制 .env.production 的值）
4. 部署

### 选项2: Cloudflare Pages

1. 访问: https://dash.cloudflare.com/
2. Workers & Pages → Create → 连接 Git
3. 修改 `middleware.ts` 为 `runtime: 'edge'`
4. 配置环境变量
5. 部署

### 选项3: Vercel

1. 访问: https://vercel.com/new
2. Import Git repository → 选择 `production` 分支
3. 配置环境变量
4. 部署
5. ⚠️ 配置自定义域名 + CDN（国内访问）

---

## 📝 手动修复的文件

### 失败的迁移
- `78_customs_management.sql` - 需手动执行
- `79_add_customs_fields_to_order_items.sql` - 需手动执行

### 修复步骤
1. 启用扩展:
   ```sql
   CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";
   ```

2. 在 SQL Editor 中执行上述两个文件

---

## ✅ 完成标记

- [ ] 数据库表验证完成
- [ ] UUID 扩展已启用
- [ ] 报关管理表已创建
- [ ] API Keys 已获取
- [ ] .env.production 已配置
- [ ] 本地连接远程数据库测试通过
- [ ] 选择了部署平台
- [ ] 生产环境部署完成

---

## 🎯 下一步

1. **立即**: 修复 UUID 扩展 + 执行 2 个迁移文件
2. **然后**: 获取 API Keys，配置 .env.production
3. **测试**: 本地连接远程数据库
4. **部署**: 选择平台并部署应用

---

## 📚 相关文档

- [数据库迁移清单](./DEPLOYMENT_CHECKLIST.md)
- [腾讯云部署指南](./docs/TENCENT_CLOUD_DEPLOYMENT.md)
- [Cloudflare 部署指南](./docs/CLOUDFLARE_PAGES_DEPLOYMENT.md)
- [Vercel 部署指南](./docs/VERCEL_DEPLOYMENT_GUIDE.md)

---

**🎉 恭喜！数据库部署基本完成！**
