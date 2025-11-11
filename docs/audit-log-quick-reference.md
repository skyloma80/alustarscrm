# 审计日志快速参考

## 🚀 快速开始

### 1. 安装审计日志系统

在 Supabase SQL Editor 中执行：
```sql
-- 复制并执行 supabase/migrations/004_add_audit_log.sql
```

### 2. 验证安装

```sql
SELECT * FROM audit_logs_view LIMIT 5;
```

## 📋 常用查询

### 查看最近的操作

```sql
-- 最近 10 条操作
SELECT * FROM audit_logs_view LIMIT 10;
```

### 查看特定表的修改

```sql
-- 查看 ports 表的修改
SELECT * FROM audit_logs_view 
WHERE table_name = 'ports' 
ORDER BY created_at DESC;
```

### 查看我的操作

```sql
-- 查看当前用户的操作
SELECT * FROM audit_logs_view 
WHERE user_id = auth.uid() 
ORDER BY created_at DESC;
```

### 查看今天的修改

```sql
SELECT * FROM audit_logs_view 
WHERE DATE(created_at) = CURRENT_DATE 
ORDER BY created_at DESC;
```

### 查看删除的记录

```sql
SELECT 
    table_name,
    old_data->>'name' as name,
    user_email,
    created_at
FROM audit_logs 
WHERE action = 'DELETE' 
ORDER BY created_at DESC;
```

### 查看某条记录的历史

```sql
SELECT * FROM audit_logs 
WHERE table_name = 'ports' 
AND record_id = 'port-001' 
ORDER BY created_at ASC;
```

## 📊 统计查询

### 操作统计

```sql
-- 按操作类型统计
SELECT action, COUNT(*) 
FROM audit_logs 
GROUP BY action;
```

### 用户活跃度

```sql
-- 按用户统计操作次数
SELECT user_email, COUNT(*) as operations 
FROM audit_logs 
GROUP BY user_email 
ORDER BY operations DESC;
```

### 表修改频率

```sql
-- 按表统计修改次数
SELECT table_name, COUNT(*) as changes 
FROM audit_logs 
GROUP BY table_name 
ORDER BY changes DESC;
```

## 🧹 维护操作

### 清理旧日志

```sql
-- 删除 90 天前的日志
DELETE FROM audit_logs 
WHERE created_at < NOW() - INTERVAL '90 days';
```

### 查看表大小

```sql
SELECT pg_size_pretty(pg_total_relation_size('audit_logs'));
```

## 🔍 调试

### 检查触发器

```sql
SELECT trigger_name, event_object_table 
FROM information_schema.triggers 
WHERE trigger_name LIKE 'audit_%';
```

### 测试审计日志

```sql
-- 1. 插入测试数据
INSERT INTO ports (id, code, name, name_cn, country, country_cn, type)
VALUES ('test-999', 'TEST', 'Test', '测试', 'Test', '测试', 'Seaport');

-- 2. 查看日志
SELECT * FROM audit_logs WHERE record_id = 'test-999';

-- 3. 清理
DELETE FROM ports WHERE id = 'test-999';
```

## 📖 字段说明

| 字段 | 说明 |
|------|------|
| `table_name` | 表名 |
| `record_id` | 记录 ID |
| `action` | INSERT/UPDATE/DELETE |
| `old_data` | 修改前的数据（JSON） |
| `new_data` | 修改后的数据（JSON） |
| `changed_fields` | 变化的字段列表 |
| `user_email` | 操作用户邮箱 |
| `created_at` | 操作时间 |

## 💡 提示

- ✅ 所有配置表的修改都会自动记录
- ✅ 记录包含完整的修改前后数据
- ✅ 可以追溯到具体的操作用户
- ⚠️ 定期清理旧日志以节省空间
- ⚠️ 日志只能查看，不能修改或删除

## 📚 详细文档

查看完整文档：[审计日志使用指南](./audit-log-guide.md)
