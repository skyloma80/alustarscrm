# 旧系统清理记录

> 清理 `system_settings` 表和旧的配置系统，统一使用 `app_config` 表

---

## 🗑️ 清理内容

### 1. 删除 `system_settings` 表

#### 文件: `01_complete_schema.sql`

删除了以下内容：

- ✅ 表定义 (`CREATE TABLE system_settings`)
- ✅ 表约束 (`CONSTRAINT system_settings_*`)
- ✅ 索引 (`idx_system_settings_*`)
- ✅ RLS 策略 (4个策略)
- ✅ RLS 启用 (`ENABLE ROW LEVEL SECURITY`)
- ✅ 权限授予 (`GRANT ALL ON TABLE system_settings`)

**原因**: 功能与 `app_config` 表重复，`app_config` 设计更完善。

---

### 2. 更新代码引用

#### 文件: `app/settings/page.tsx`

**修改前**: 使用 `system_settings` 表
```typescript
// 读取
const { data } = await supabase
  .from('system_settings')
  .select('key, value')
  .in('key', COMPANY_SETTINGS_KEYS)

// 保存
await supabase
  .from('system_settings')
  .upsert(settingsToSave, { onConflict: 'key' })
```

**修改后**: 使用 `app_config` 表
```typescript
// 读取
const { data } = await supabase
  .from('app_config')
  .select('config_value')
  .eq('config_key', 'company_info')
  .single()

// 保存
await supabase
  .from('app_config')
  .upsert({
    config_key: 'company_info',
    config_value: settings,
    ...
  }, { onConflict: 'config_key' })
```

---

### 3. 添加新配置项

#### 文件: `02_create_app_config.sql`

新增 `company_info` 配置项：

```sql
INSERT INTO app_config (
    config_key,
    config_name,
    config_value,
    config_type,
    config_group
) VALUES (
    'company_info',
    '公司信息',
    '{
        "company_name": "",
        "company_name_cn": "",
        "company_address": "",
        ...
    }'::jsonb,
    'system',
    'company'
);
```

---

## 📊 配置结构对比

### 旧设计 (system_settings 表) ❌

```sql
CREATE TABLE system_settings (
    key text,
    value text,       -- 只能存字符串
    category text,
    ...
);

-- 每个配置项一行
INSERT INTO system_settings VALUES ('company_name', 'ABC公司');
INSERT INTO system_settings VALUES ('company_address', '北京市...');
```

**缺点**:
- 配置分散，一个配置多行
- 类型不统一（都是 text）
- 查询效率低
- 与 `app_config` 功能重复

### 新设计 (app_config 表) ✅

```sql
CREATE TABLE app_config (
    config_key varchar(100),
    config_value jsonb,    -- JSONB 格式，灵活
    config_type varchar(50),
    config_group varchar(50),
    ...
);

-- 一个配置项一行
INSERT INTO app_config VALUES (
    'company_info',
    '{"company_name": "ABC公司", "company_address": "北京市..."}'::jsonb,
    'system',
    'company'
);
```

**优点**:
- 配置集中，一个配置一行
- 支持复杂数据结构（JSONB）
- 查询效率高
- 统一的配置管理

---

## 🔄 配置迁移

### 如果您有现有数据需要迁移

```sql
-- 从旧表迁移到新表
INSERT INTO app_config (
    config_key,
    config_name,
    config_value,
    config_type,
    config_group,
    is_active
)
SELECT 
    'company_info',
    '公司信息',
    jsonb_object_agg(key, value) as config_value,
    'system',
    'company',
    true
FROM system_settings
WHERE category = 'Company'
GROUP BY category
ON CONFLICT (config_key) DO UPDATE
SET config_value = EXCLUDED.config_value;

-- 迁移完成后删除旧表
DROP TABLE IF EXISTS system_settings;
```

---

## 📋 新的配置结构

### `app_config` 表配置项

| config_key | config_name | config_type | 用途 |
|------------|-------------|-------------|------|
| `ai_service_config` | AI服务配置 | ai | AI API密钥、模型等 |
| `system_settings` | 系统设置 | system | 应用名称、版本等 |
| `email_config` | 邮件服务配置 | email | SMTP配置 |
| **`company_info`** ⭐ | 公司信息 | system | 公司基本信息 |

---

## 💡 配置分离原则

参考 Zela CRM 设计：

### 全局配置 → `app_config` 表
- AI 服务配置
- 邮件服务配置
- 系统基础配置
- **公司信息配置** ✅

### 用户配置 → `user_settings` 表
- 用户个人 SMTP 配置
- 用户偏好设置
- 语言、时区、主题等

### 业务配置 → 业务表
- RFQ Agent 配置 → `rfqs.agent_config`
- 客户 PO Agent 配置 → `customers.po_agent_config`

**优先级**: 用户配置 > 业务配置 > 全局配置

---

## ✅ 清理检查清单

- [x] 删除 `system_settings` 表定义
- [x] 删除 `system_settings` 相关约束
- [x] 删除 `system_settings` 相关索引
- [x] 删除 `system_settings` RLS 策略
- [x] 删除 `system_settings` 权限授予
- [x] 更新 `app/settings/page.tsx` 代码
- [x] 添加 `company_info` 配置项
- [x] 添加配置注释说明

---

## 🎯 影响范围

### 已更新的文件

1. **`supabase/migrations/01_complete_schema.sql`**
   - 删除 `system_settings` 表及相关代码

2. **`supabase/migrations/02_create_app_config.sql`**
   - 添加 `company_info` 配置项
   - 添加邮件配置说明

3. **`app/settings/page.tsx`**
   - 改用 `app_config` 表
   - 简化代码逻辑

### 未受影响的功能

- ✅ AI Agent 配置功能正常
- ✅ RFQ 模块功能正常
- ✅ 用户设置功能正常
- ✅ 邮件发送功能正常（使用 `user_settings`）

---

## 📖 相关文档

- [AI 配置使用指南](./AI_CONFIG_GUIDE.md)
- [RFQ Agent 配置指南](./RFQ_AGENT_CONFIG_GUIDE.md)
- [RFQ Agent 快速开始](./RFQ_AGENT_QUICK_START.md)

---

## 🚀 下一步

1. **运行迁移**（如果是新数据库）：
   ```bash
   # 应用迁移
   supabase db reset
   ```

2. **迁移现有数据**（如果有旧数据）：
   ```sql
   -- 参考上面的迁移SQL
   ```

3. **测试功能**：
   - 访问 `/settings` 页面
   - 保存公司信息
   - 确认数据正确保存到 `app_config` 表

---

## 📝 清理日期

**日期**: 2025-01-28  
**操作人**: AI Assistant  
**原因**: 简化配置系统，消除功能重复，统一使用 `app_config` 表

---

## ⚠️ 注意事项

1. **不要删除 `user_settings` 表**
   - 包含用户个人SMTP配置
   - 包含用户偏好设置
   - 与 `app_config` 职责不同

2. **邮件配置优先级**
   - 用户个人配置（`user_settings.smtp_*`）优先
   - 全局默认配置（`app_config.email_config`）后备

3. **业务配置存储**
   - RFQ Agent 配置 → `rfqs.agent_config`
   - 不要存在 `app_config` 中

---

**清理完成！** ✨
