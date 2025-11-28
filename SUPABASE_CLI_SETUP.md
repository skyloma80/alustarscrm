# Supabase CLI 远程连接配置指南

## 🔐 步骤1：登录 Supabase

```bash
supabase login
```

这会打开浏览器，登录您的 Supabase 账号并授权 CLI。

## 🔗 步骤2：获取 Project Reference

1. 访问 https://app.supabase.com
2. 选择您的 WedoCRM 项目
3. 点击 **Settings** → **General**
4. 找到 **Reference ID**（格式类似：`abcdefghijklmnop`）

## 📌 步骤3：链接项目

```bash
supabase link --project-ref your-project-ref-here
```

将 `your-project-ref-here` 替换为您的实际 Project Reference ID。

示例：
```bash
supabase link --project-ref abcdefghijklmnop
```

## 🚀 步骤4：推送迁移

链接成功后，执行：

```bash
supabase db push
```

这会将 `supabase/migrations/` 目录下所有未执行的迁移推送到远程数据库。

## ✅ 验证

```bash
# 查看迁移状态
supabase migration list

# 查看远程数据库状态
supabase db remote status
```

## ⚠️ 常见问题

### 问题1：Token 过期
```bash
# 重新登录
supabase logout
supabase login
```

### 问题2：找不到 Project Reference
- 在 Dashboard 中：Settings → General → Reference ID
- 或者从 Project URL 中提取：https://[ref].supabase.co

### 问题3：推送失败
```bash
# 查看详细错误信息
supabase db push --debug
```

## 🎯 推送成功后

1. 验证迁移已应用：
   - Dashboard → Database → Migrations

2. 刷新您的应用：
   - http://localhost:3000/user-settings
   - http://localhost:3000/customers

3. 所有页面应该恢复正常！
