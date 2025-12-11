# 执行所有种子数据到远程 Supabase

## 📋 执行顺序

按以下顺序在 Supabase Studio SQL Editor 中执行：

### 1. 基础配置（必需）
```
supabase/seeds/01_config_data.sql
```
- 系统配置（Incoterms、付款条款、运输条款）

### 2. 用户配置（⭐ 重要）
```
supabase/seeds/11_user_config.sql
```
- SMTP 邮箱配置（QQ 邮箱）
- AI 服务配置（DeepSeek）
- 邮件模板
- RFQ AI 分析提示词

### 3. 应用配置
```
supabase/seeds/12_app_config.sql
```
- 应用级配置

### 4. 业务数据（可选）
```
supabase/seeds/02_suppliers_data.sql     # 供应商示例
supabase/seeds/03_customers_data.sql     # 客户示例
supabase/seeds/04_products_data.sql      # 产品示例
supabase/seeds/06_projects_data.sql      # 项目示例
```

### 5. 服务商配置
```
supabase/seeds/10_service_providers_data.sql  # 货代、报关等
supabase/seeds/14_shipment_config.sql         # 物流配置
```

## 🚀 快速执行

### 选项 A：只执行核心配置（生产环境推荐）

1. `01_config_data.sql` - 系统配置
2. `11_user_config.sql` - 用户配置（SMTP、AI）⭐
3. `12_app_config.sql` - 应用配置

### 选项 B：执行全部（开发/测试环境）

按上面的顺序全部执行。

## ⚠️ 注意事项

1. **SMTP 配置**在 `11_user_config.sql` 中
   - QQ 邮箱：271341794@qq.com
   - 授权码：idbscmdwlmemcadf

2. **AI 配置**在 `11_user_config.sql` 中
   - DeepSeek API Key
   - 模型：deepseek-chat

3. **生产环境**建议只执行配置文件，不执行示例数据

## 📊 执行后验证

在 SQL Editor 运行：

```sql
-- 检查 SMTP 配置
SELECT * FROM user_settings WHERE smtp_host IS NOT NULL;

-- 检查 AI 配置
SELECT config_key FROM app_config WHERE config_key = 'ai_service_config';

-- 检查系统配置
SELECT COUNT(*) FROM incoterms;
SELECT COUNT(*) FROM payment_terms;
```

## 🔗 快捷链接

- SQL Editor: https://supabase.com/dashboard/project/bqdihfhjqjfvmzbhkvub/sql/new
- Table Editor: https://supabase.com/dashboard/project/bqdihfhjqjfvmzbhkvub/editor
