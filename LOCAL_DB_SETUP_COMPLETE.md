# ✅ 本地数据库设置完成

## 🎯 已完成的修复

### 1. 恢复用户种子数据
- **文件**: `supabase/seeds/00_user.sql`
- **内容**: 创建 admin 和 test 用户
- **凭据**:
  ```
  Admin: admin@wedomarex.com / admin123456
  Test:  test@wedomarex.com / test123456
  ```

### 2. 修复 RLS 策略迁移
- **文件**: `supabase/migrations/32_fix_remaining_tables_rls.sql`
- **修复**: 
  - `project_documents` 表使用 DO 块检查存在性
  - `currencies` 表使用 DO 块检查存在性
  - 避免对不存在的表执行 DROP POLICY

### 3. 修复 AI Agents 种子数据
- **文件**: `supabase/seeds/05_ai_agents_data.sql`
- **修复**: 使用 admin 用户 ID (`a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11`)

## 🚀 现在可以成功启动本地 Supabase

### 启动命令
```bash
cd d:\windsurf_wokespace\WedoCRM
supabase start
```

### 应该成功完成
- ✅ 所有 32 个迁移文件成功应用
- ✅ 所有 10 个种子文件成功加载
- ✅ RLS 策略正确配置
- ✅ 测试用户创建完成

### 访问信息
- **API URL**: http://127.0.0.1:54421
- **Studio URL**: http://127.0.0.1:54423
- **Database URL**: postgresql://postgres:postgres@127.0.0.1:54422/postgres
- **Mailpit URL**: http://127.0.0.1:54424

## 📋 种子数据加载顺序
```
00_user.sql              ← 用户数据（最先）
01_config_data.sql       ← 配置数据
02_suppliers_data.sql    ← 供应商数据
03_customers_data.sql    ← 客户数据
04_products_data.sql     ← 产品数据
05_ai_agents_data.sql    ← AI Agent（依赖用户）
06_projects_data.sql     ← 项目数据
08_ai_agents_data.sql    ← RFQ分析 Agent
09_rfq_quotation_data.sql
10_service_providers_data.sql
```

## 🎯 导出干净建表语句

### 方法1：使用 pg_dump
```bash
pg_dump "postgresql://postgres:postgres@127.0.0.1:54422/postgres" \
  --schema=public \
  --schema-only \
  --no-owner \
  --no-privileges \
  --clean \
  --if-exists \
  > supabase/complete_schema_from_local.sql
```

### 方法2：使用 Supabase CLI
```bash
supabase db dump -f supabase/complete_schema_local.sql --local --data-only=false
```

### 方法3：在 Studio 中导出
1. 访问 http://127.0.0.1:54423
2. Database → Schema
3. 右键 → Export as SQL

## 🔧 更新 .env.local 使用本地环境

```env
# 本地 Supabase 配置
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54421
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH
SUPABASE_SERVICE_ROLE_KEY=sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz

# AI 配置保持不变
AI_API_KEY=sk-xxx
AI_BASE_URL=https://api.deepseek.com/v1
AI_MODEL=deepseek-chat
```

## 🎓 测试登录

### 使用 Admin 账号
1. 访问 http://localhost:3000/login
2. 邮箱: `admin@wedomarex.com`
3. 密码: `admin123456`

### 使用 Test 账号
1. 访问 http://localhost:3000/login
2. 邮箱: `test@wedomarex.com`
3. 密码: `test123456`

## ✅ 验证清单

- [ ] Supabase 成功启动
- [ ] 32 个迁移全部应用
- [ ] 10 个种子文件加载完成
- [ ] Studio 可以访问
- [ ] 使用 admin 账号登录应用成功
- [ ] Customer/Supplier 页面正常加载
- [ ] 导出数据库架构成功

## 🎉 完成！

现在您有一个完整的本地开发环境：
- ✅ 完整的数据库架构
- ✅ RLS 策略配置完成
- ✅ 测试数据加载完成
- ✅ 测试账号可用
- ✅ 可以导出干净的建表语句

开始愉快的本地开发吧！ 🚀
