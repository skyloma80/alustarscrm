# 审计日志系统使用指南

## 概述

审计日志系统自动记录所有配置表的修改操作，包括：
- 谁修改了数据
- 什么时候修改的
- 修改了哪些字段
- 修改前后的值

## 功能特性

### ✅ 自动记录
- **INSERT**: 记录新增的数据
- **UPDATE**: 记录修改前后的数据和变化的字段
- **DELETE**: 记录删除的数据

### ✅ 详细信息
- 操作用户（user_id, user_email）
- 操作时间（created_at）
- 表名（table_name）
- 记录 ID（record_id）
- 完整的旧数据（old_data）
- 完整的新数据（new_data）
- 变化的字段列表（changed_fields）

### ✅ 覆盖范围
所有 12 个配置表：
- ports, incoterms, shipping_methods
- payment_terms, packing_types, container_types
- certifications, trade_types, units_of_measurement
- insurance_types, shipping_lines, customs_documents

## 安装

### 1. 执行迁移

在 Supabase Dashboard 的 SQL Editor 中执行：

```bash
# 复制 supabase/migrations/004_add_audit_log.sql 的内容并执行
```

或使用 CLI：

```bash
npx supabase migration up
```

### 2. 验证安装

执行以下查询：

```sql
-- 检查审计日志表是否创建
SELECT * FROM audit_logs LIMIT 1;

-- 检查视图是否创建
SELECT * FROM audit_logs_view LIMIT 1;

-- 检查触发器是否创建
SELECT trigger_name, event_manipulation, event_object_table
FROM information_schema.triggers
WHERE trigger_name LIKE 'audit_%'
ORDER BY event_object_table;
```

应该看到 12 个触发器（每个配置表一个）。

## 使用方法

### 查询所有审计日志

```sql
SELECT * FROM audit_logs_view
ORDER BY created_at DESC
LIMIT 50;
```

### 查询特定表的日志

```sql
-- 查看 ports 表的所有修改
SELECT * FROM audit_logs_view
WHERE table_name = 'ports'
ORDER BY created_at DESC;
```

### 查询特定用户的操作

```sql
-- 查看某个用户的所有操作
SELECT * FROM audit_logs_view
WHERE user_email = 'user@example.com'
ORDER BY created_at DESC;
```

### 查询特定记录的历史

```sql
-- 查看某条记录的所有修改历史
SELECT * FROM audit_logs_view
WHERE table_name = 'ports' 
AND record_id = 'port-001'
ORDER BY created_at DESC;
```

### 查询特定时间段的日志

```sql
-- 查看最近 7 天的修改
SELECT * FROM audit_logs_view
WHERE created_at >= NOW() - INTERVAL '7 days'
ORDER BY created_at DESC;
```

### 查询特定操作类型

```sql
-- 只查看删除操作
SELECT * FROM audit_logs_view
WHERE action = 'DELETE'
ORDER BY created_at DESC;

-- 只查看新增操作
SELECT * FROM audit_logs_view
WHERE action = 'INSERT'
ORDER BY created_at DESC;
```

### 查看修改了哪些字段

```sql
-- 查看修改了 name 字段的记录
SELECT * FROM audit_logs
WHERE 'name' = ANY(changed_fields)
ORDER BY created_at DESC;
```

## 数据结构

### audit_logs 表结构

```sql
CREATE TABLE audit_logs (
    id TEXT PRIMARY KEY,              -- 日志 ID
    table_name TEXT NOT NULL,         -- 表名
    record_id TEXT NOT NULL,          -- 记录 ID
    action TEXT NOT NULL,             -- 操作类型：INSERT/UPDATE/DELETE
    old_data JSONB,                   -- 修改前的数据（JSON 格式）
    new_data JSONB,                   -- 修改后的数据（JSON 格式）
    changed_fields TEXT[],            -- 变化的字段列表
    user_id UUID,                     -- 操作用户 ID
    user_email TEXT,                  -- 操作用户邮箱
    ip_address TEXT,                  -- IP 地址（预留）
    user_agent TEXT,                  -- 浏览器信息（预留）
    created_at TIMESTAMPTZ            -- 操作时间
);
```

### 示例数据

**INSERT 操作**：
```json
{
  "id": "log-001",
  "table_name": "ports",
  "record_id": "port-001",
  "action": "INSERT",
  "old_data": null,
  "new_data": {
    "id": "port-001",
    "code": "CNSHA",
    "name": "Shanghai Port",
    "name_cn": "上海港",
    "country": "China",
    "is_active": true
  },
  "changed_fields": null,
  "user_id": "user-uuid",
  "user_email": "admin@example.com",
  "created_at": "2025-11-11T12:00:00Z"
}
```

**UPDATE 操作**：
```json
{
  "id": "log-002",
  "table_name": "ports",
  "record_id": "port-001",
  "action": "UPDATE",
  "old_data": {
    "name": "Shanghai Port",
    "is_active": true
  },
  "new_data": {
    "name": "Shanghai International Port",
    "is_active": false
  },
  "changed_fields": ["name", "is_active"],
  "user_id": "user-uuid",
  "user_email": "admin@example.com",
  "created_at": "2025-11-11T13:00:00Z"
}
```

**DELETE 操作**：
```json
{
  "id": "log-003",
  "table_name": "ports",
  "record_id": "port-001",
  "action": "DELETE",
  "old_data": {
    "id": "port-001",
    "code": "CNSHA",
    "name": "Shanghai International Port",
    "is_active": false
  },
  "new_data": null,
  "changed_fields": null,
  "user_id": "user-uuid",
  "user_email": "admin@example.com",
  "created_at": "2025-11-11T14:00:00Z"
}
```

## 常用查询示例

### 1. 查看今天的所有修改

```sql
SELECT 
    table_name,
    action,
    record_name,
    user_email,
    created_at
FROM audit_logs_view
WHERE DATE(created_at) = CURRENT_DATE
ORDER BY created_at DESC;
```

### 2. 统计每个用户的操作次数

```sql
SELECT 
    user_email,
    COUNT(*) as operation_count,
    COUNT(CASE WHEN action = 'INSERT' THEN 1 END) as inserts,
    COUNT(CASE WHEN action = 'UPDATE' THEN 1 END) as updates,
    COUNT(CASE WHEN action = 'DELETE' THEN 1 END) as deletes
FROM audit_logs
GROUP BY user_email
ORDER BY operation_count DESC;
```

### 3. 查看最活跃的表

```sql
SELECT 
    table_name,
    COUNT(*) as change_count
FROM audit_logs
GROUP BY table_name
ORDER BY change_count DESC;
```

### 4. 查看某条记录的完整修改历史

```sql
SELECT 
    action,
    old_data,
    new_data,
    changed_fields,
    user_email,
    created_at
FROM audit_logs
WHERE table_name = 'ports' 
AND record_id = 'port-001'
ORDER BY created_at ASC;
```

### 5. 查找被删除的记录

```sql
SELECT 
    table_name,
    record_id,
    old_data->>'name' as name,
    old_data->>'code' as code,
    user_email,
    created_at
FROM audit_logs
WHERE action = 'DELETE'
ORDER BY created_at DESC;
```

## 数据保留策略

### 手动清理旧日志

```sql
-- 删除 90 天前的日志
DELETE FROM audit_logs
WHERE created_at < NOW() - INTERVAL '90 days';
```

### 自动清理（可选）

创建定时任务自动清理：

```sql
-- 创建清理函数
CREATE OR REPLACE FUNCTION cleanup_old_audit_logs()
RETURNS void AS $$
BEGIN
    DELETE FROM audit_logs
    WHERE created_at < NOW() - INTERVAL '90 days';
    
    RAISE NOTICE 'Cleaned up audit logs older than 90 days';
END;
$$ LANGUAGE plpgsql;

-- 使用 pg_cron 定期执行（需要启用 pg_cron 扩展）
-- SELECT cron.schedule('cleanup-audit-logs', '0 0 * * 0', 'SELECT cleanup_old_audit_logs()');
```

## 性能优化

### 索引已创建

系统已自动创建以下索引：
- `idx_audit_logs_table_name` - 按表名查询
- `idx_audit_logs_record_id` - 按记录 ID 查询
- `idx_audit_logs_user_id` - 按用户查询
- `idx_audit_logs_created_at` - 按时间查询
- `idx_audit_logs_action` - 按操作类型查询

### 查询优化建议

1. **使用索引字段**: 尽量在 WHERE 子句中使用索引字段
2. **限制结果数量**: 使用 LIMIT 限制返回行数
3. **时间范围查询**: 指定时间范围而不是查询全部
4. **定期清理**: 定期删除旧日志以保持性能

## 安全性

### RLS 策略

- ✅ 所有认证用户可以**查看**审计日志
- ✅ 只有**系统触发器**可以插入日志
- ❌ 用户**不能修改或删除**日志

### 权限控制

```sql
-- 查看当前策略
SELECT * FROM pg_policies WHERE tablename = 'audit_logs';
```

## 故障排查

### 日志没有记录？

1. **检查触发器是否存在**：
```sql
SELECT * FROM information_schema.triggers 
WHERE trigger_name LIKE 'audit_%';
```

2. **检查 RLS 策略**：
```sql
SELECT * FROM pg_policies WHERE tablename = 'audit_logs';
```

3. **手动测试触发器**：
```sql
-- 插入测试数据
INSERT INTO ports (id, code, name, name_cn, country, country_cn, type)
VALUES ('test-001', 'TEST', 'Test Port', '测试港口', 'Test', '测试', 'Seaport');

-- 查看是否生成日志
SELECT * FROM audit_logs WHERE record_id = 'test-001';

-- 清理测试数据
DELETE FROM ports WHERE id = 'test-001';
```

### 日志表占用空间过大？

```sql
-- 查看表大小
SELECT 
    pg_size_pretty(pg_total_relation_size('audit_logs')) as total_size,
    pg_size_pretty(pg_relation_size('audit_logs')) as table_size,
    pg_size_pretty(pg_indexes_size('audit_logs')) as indexes_size;

-- 清理旧数据
DELETE FROM audit_logs WHERE created_at < NOW() - INTERVAL '30 days';

-- 重建索引
REINDEX TABLE audit_logs;
```

## 未来扩展

可以考虑添加：

1. **IP 地址记录**: 记录操作来源 IP
2. **用户代理记录**: 记录浏览器信息
3. **审计日志 UI**: 在前端创建日志查看页面
4. **导出功能**: 导出审计日志为 CSV/Excel
5. **告警功能**: 异常操作自动告警
6. **回滚功能**: 基于日志恢复数据

## 相关文档

- [配置管理系统文档](./configuration-management.md)
- [数据库架构](../supabase/migrations/002_initial_schema_part2.sql)
