# 更新公司信息配置

## 方式1：通过 SQL 更新（推荐）

在 Supabase SQL Editor 或本地运行：

```sql
-- 更新公司信息
UPDATE app_config
SET config_value = jsonb_set(
  config_value,
  '{company_name}',
  '"Your Company Name"'
)
WHERE config_key = 'company_info';

-- 更新中文公司名称
UPDATE app_config
SET config_value = jsonb_set(
  config_value,
  '{company_name_cn}',
  '"您的公司名称"'
)
WHERE config_key = 'company_info';

-- 一次性更新多个字段
UPDATE app_config
SET config_value = config_value || '{
  "company_name": "Your Company Name",
  "company_name_cn": "您的公司名称",
  "company_address": "Your Address",
  "company_phone": "+1 234 567 8900",
  "company_contact": "contact@yourcompany.com"
}'::jsonb
WHERE config_key = 'company_info';
```

## 方式2：使用 npm script

创建一个快速更新脚本（未来实现）：

```bash
npm run config:update-company
```

## 方式3：通过管理界面（建议未来开发）

在系统设置页面添加公司信息编辑表单。

## 当前配置查询

```sql
-- 查看当前公司信息配置
SELECT config_value 
FROM app_config 
WHERE config_key = 'company_info';
```

## 配置字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| `company_name` | string | 公司英文名称（用于英文报价单） |
| `company_name_cn` | string | 公司中文名称（用于中文报价单） |
| `company_address` | string | 公司地址 |
| `company_address_cn` | string | 公司中文地址 |
| `company_city` | string | 城市 |
| `company_state` | string | 省/州 |
| `company_postal_code` | string | 邮编 |
| `company_country` | string | 国家 |
| `company_phone` | string | 电话 |
| `company_contact` | string | 联系邮箱 |

## 使用位置

- ✅ **报价单 PDF（英文）** - 使用 `company_name`
- ✅ **报价单 PDF（中文）** - 优先使用 `company_name_cn`，回退到 `company_name`
- 🔜 未来可扩展到其他文档

## 回退逻辑

如果配置为空，系统会使用以下默认值：
- 英文 PDF: "Your Company Name"
- 中文 PDF: "您的公司名称"
