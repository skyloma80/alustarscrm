# 📋 部署检查清单

项目ID: `bqdihfhjqjfvmzbhkvub`

---

## ✅ 数据库部署

### 1. 链接远程项目
```bash
npx supabase link --project-ref bqdihfhjqjfvmzbhkvub
```
- [ ] 输入数据库密码
- [ ] 链接成功

### 2. 推送数据库迁移
```bash
npx supabase db push
```
- [ ] 所有迁移文件已应用
- [ ] 无错误信息

### 3. 验证数据库结构
访问：https://supabase.com/dashboard/project/bqdihfhjqjfvmzbhkvub/editor

检查以下表是否存在：
- [ ] customers（客户）
- [ ] projects（项目）
- [ ] products（产品）
- [ ] quotations（报价单）
- [ ] rfqs（询价单）
- [ ] purchase_orders（采购订单）
- [ ] orders（销售订单）
- [ ] invoices（形式发票）
- [ ] files（文件管理）
- [ ] users（用户）
- [ ] profiles（用户资料）

### 4. 运行种子数据（可选）
```bash
npx supabase db seed
```
- [ ] 初始化配置数据
- [ ] 创建测试用户（如需要）

---

## 🔑 环境变量配置

### 1. 获取 Supabase 凭据

访问：https://supabase.com/dashboard/project/bqdihfhjqjfvmzbhkvub/settings/api

- [ ] 复制 Project URL：`https://bqdihfhjqjfvmzbhkvub.supabase.co`
- [ ] 复制 anon public key
- [ ] 复制 service_role key（保密！）

### 2. 更新 `.env.production`

```bash
# 打开文件
code .env.production

# 或
notepad .env.production
```

- [ ] 替换 `YOUR_ANON_KEY_HERE`
- [ ] 替换 `YOUR_SERVICE_ROLE_KEY_HERE`
- [ ] 保存文件

### 3. 验证环境变量

```bash
# 检查配置是否正确（不要提交到 Git）
cat .env.production
```

---

## 🚀 应用部署

### 选项A: 腾讯云 Webify

1. **访问控制台**
   https://console.cloud.tencent.com/webify

2. **创建应用**
   - [ ] 连接 Git 仓库
   - [ ] 选择 `production` 分支
   - [ ] 框架：Next.js

3. **配置环境变量**
   复制 `.env.production` 中的值到 Webify 环境变量：
   - [ ] `NEXT_PUBLIC_SUPABASE_URL`
   - [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - [ ] `SUPABASE_SERVICE_ROLE_KEY`
   - [ ] `NEXT_PUBLIC_APP_URL`

4. **部署**
   - [ ] 点击"立即部署"
   - [ ] 等待构建完成（2-5 分钟）
   - [ ] 访问应用 URL 验证

---

### 选项B: Cloudflare Pages

1. **访问 Dashboard**
   https://dash.cloudflare.com/

2. **创建项目**
   - [ ] Workers & Pages → Create application → Pages
   - [ ] 连接 Git 仓库
   - [ ] 选择 `production` 分支

3. **修改代码**（必须！）
   ```bash
   # 切换到 production 分支
   git checkout production
   ```
   
   修改 `middleware.ts`：
   ```typescript
   export const config = {
     runtime: 'edge', // 改为 edge
   }
   ```
   
   - [ ] 修改 middleware runtime
   - [ ] 提交并推送

4. **配置环境变量**
   同上，复制 `.env.production` 中的值

5. **部署**
   - [ ] Save and Deploy
   - [ ] 等待构建完成

---

### 选项C: Vercel

1. **访问 Dashboard**
   https://vercel.com/new

2. **导入项目**
   - [ ] Import Git repository
   - [ ] 选择 `production` 分支
   - [ ] 框架：Next.js（自动检测）

3. **配置环境变量**
   同上，复制 `.env.production` 中的值

4. **部署**
   - [ ] Deploy
   - [ ] 等待构建完成

⚠️ **注意**：Vercel 默认域名在国内被墙，需要配置自定义域名 + CDN

---

## 🧪 部署后验证

### 1. 基础功能测试

- [ ] 访问首页能正常加载
- [ ] 打开登录页 `/login`
- [ ] 注册新用户 `/register`
- [ ] 登录成功后跳转到 `/dashboard`

### 2. 数据库连接测试

- [ ] 创建客户（Customers）
- [ ] 创建项目（Projects）
- [ ] 创建产品（Products）
- [ ] 创建报价单（Quotations）

### 3. 文件上传测试

- [ ] 上传产品图片
- [ ] 上传文档到网盘
- [ ] 验证 Supabase Storage 正常工作

### 4. 性能测试

- [ ] 首页加载时间 < 3秒
- [ ] API 响应时间 < 1秒
- [ ] 无控制台错误

---

## 🔐 安全检查

- [ ] `.env.production` 未提交到 Git
- [ ] `service_role key` 仅在服务端使用
- [ ] Supabase RLS 策略已启用
- [ ] CORS 配置正确
- [ ] SSL 证书有效

---

## 📊 监控设置（可选）

### Supabase Dashboard

- [ ] 启用数据库监控
- [ ] 设置告警规则
- [ ] 检查日志

### 应用平台

- [ ] 启用性能监控
- [ ] 配置错误追踪
- [ ] 设置流量告警

---

## 🎯 完成标记

部署完成后，填写以下信息：

```
部署时间：2025-12-11
部署平台：[ ] 腾讯云 Webify  [ ] Cloudflare Pages  [ ] Vercel
应用 URL：___________________________
数据库：https://bqdihfhjqjfvmzbhkvub.supabase.co ✅
状态：[ ] 成功  [ ] 失败  [ ] 部分成功
```

---

## 🐛 常见问题

### Q1: 数据库密码错误
```
Error: password authentication failed
```
**解决**：在 Supabase Dashboard → Settings → Database → Reset password

### Q2: 迁移失败
```
Error: relation "xxx" already exists
```
**解决**：检查是否已部署过，或手动删除冲突的表

### Q3: 环境变量未生效
**解决**：重新部署应用，确保环境变量正确配置

### Q4: CORS 错误
```
Access to fetch blocked by CORS policy
```
**解决**：在 Supabase Dashboard → Settings → API → CORS 添加您的域名

---

## 📚 相关文档

- [Supabase 文档](https://supabase.com/docs)
- [腾讯云 Webify 文档](./docs/TENCENT_CLOUD_DEPLOYMENT.md)
- [Cloudflare Pages 文档](./docs/CLOUDFLARE_PAGES_DEPLOYMENT.md)
- [Vercel 部署文档](./docs/VERCEL_DEPLOYMENT_GUIDE.md)

---

**🎉 祝部署顺利！**
