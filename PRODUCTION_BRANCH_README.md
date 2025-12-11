# 📦 Production 分支说明

此分支专门用于**部署到 Vercel + 远程 Supabase**。

---

## 🌳 分支对比

| 特性 | `main` 分支 | `production` 分支 |
|------|------------|------------------|
| **用途** | 本地开发 | 生产部署 |
| **Supabase** | 本地实例 (127.0.0.1) | 远程云端 |
| **数据库** | 本地 PostgreSQL | Supabase Cloud |
| **部署平台** | 本地运行 | Vercel |
| **环境变量** | `.env.local` | Vercel 环境变量 |
| **访问范围** | 仅开发者 | 全球用户 |

---

## 🚀 快速部署

### 1️⃣ 切换到此分支
```bash
git checkout production
```

### 2️⃣ 查看部署指南
```bash
# 阅读详细部署文档
cat docs/VERCEL_DEPLOYMENT_GUIDE.md
```

### 3️⃣ 部署到 Vercel
- **方式1**: 通过 [Vercel Dashboard](https://vercel.com/new) 导入项目
- **方式2**: 使用 Vercel CLI: `vercel --prod`

---

## 📋 环境变量配置

在 Vercel 中配置以下环境变量：

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

参考 `.env.production.example` 文件查看完整配置。

---

## 🔄 更新流程

### 从 main 分支合并更新

```bash
# 切换到 production 分支
git checkout production

# 合并 main 分支的更新
git merge main

# 解决冲突（如有）
# ...

# 推送到远程仓库
git push origin production

# Vercel 会自动部署 🚀
```

---

## ⚠️ 注意事项

1. **不要在此分支开发新功能**
   - 所有开发在 `main` 分支进行
   - 测试通过后再合并到 `production`

2. **环境变量不同**
   - 本地开发使用 `.env.local`
   - 生产部署使用 Vercel 环境变量

3. **数据库迁移**
   - 修改数据库后，记得推送到远程 Supabase：
     ```bash
     npx supabase db push
     ```

4. **不要提交敏感信息**
   - `.env.production` 已在 `.gitignore` 中
   - 只提交 `.env.production.example` 作为模板

---

## 📚 相关文档

- [Vercel 部署指南](./docs/VERCEL_DEPLOYMENT_GUIDE.md)
- [Supabase 文档](https://supabase.com/docs)
- [Next.js 部署](https://nextjs.org/docs/deployment)

---

**需要帮助？** 查看 [部署指南](./docs/VERCEL_DEPLOYMENT_GUIDE.md) 了解详细步骤。
