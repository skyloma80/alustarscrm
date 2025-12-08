# 数据库表清理分析总结

**分析时间**: 2025-12-07 22:48
**分析工具**: `scripts/find-unused-tables.ps1`

## 📊 统计概览

- **总表数**: 53
- **已使用**: 47 (89%)
- **未使用**: 6 (11%)

---

## ⚠️ 未使用的表（建议删除）

### 1. `audit_logs` (002)
- **文件**: `002_audit_logs.sql`
- **用途**: 审计日志表
- **状态**: ⚠️ **完全未使用**
- **建议**: **可安全删除** - 如果不需要审计功能

### 2. `service_inquiry_records` (016)
- **文件**: `016_service_inquiry_records.sql`
- **用途**: 服务查询记录
- **状态**: ⚠️ **完全未使用**
- **建议**: **可安全删除** - 功能未实现

### 3. `templates` (019)
- **文件**: `019_templates.sql`
- **用途**: 模板管理
- **状态**: ⚠️ **完全未使用**
- **建议**: **可安全删除** - 功能未实现

### 4. `quotation_ai_insights` (032) 🤖
- **文件**: `032_quotation_ai_insights.sql`
- **用途**: AI报价分析和建议
- **状态**: ⚠️ **完全未使用**
- **建议**: **可安全删除** - 计划功能但从未实现
- **备注**: 这是一个AI功能的表结构，但功能没有开发

### 5. `quotation_pricing_history` (035)
- **文件**: `035_quotation_pricing_history.sql`
- **用途**: 报价历史记录
- **状态**: ⚠️ **完全未使用**
- **建议**: **可安全删除** - 功能未实现

### 6. `quotation_service_inquiries` (044)
- **文件**: `044_quotation_service_inquiries.sql`
- **用途**: 报价服务询价
- **状态**: ⚠️ **完全未使用**
- **建议**: **可安全删除** - 与 `service_inquiry_records` 相关，功能未实现

---

## ⚠️ 有问题的表（需要修复）

### `quotation_drafts` (033)
- **状态**: ✅ 有API使用，但**字段不匹配**
- **问题**: 
  - 表中字段：`draft_data`
  - 代码中使用：`quotation_data`, `draft_name`
- **建议**: 
  1. 修改表结构以匹配代码
  2. 或修改代码以匹配表结构
  3. 或如果草稿功能不重要，也可以删除

详见：[前面的分析](#quotation_drafts-表分析)

---

## ✅ 使用最多的表 (Top 10)

| 排名 | 表名 | 引用次数 | 说明 |
|------|------|---------|------|
| 1 | `orders` | 317 | 销售订单 - 核心业务表 |
| 2 | `products` | 274 | 产品管理 - 核心业务表 |
| 3 | `projects` | 247 | 项目管理 - 核心业务表 |
| 4 | `customers` | 225 | 客户管理 - 核心业务表 |
| 5 | `suppliers` | 215 | 供应商管理 - 核心业务表 |
| 6 | `quotations` | 191 | 报价单 - 核心业务表 |
| 7 | `rfqs` | 173 | 询价单 - 核心业务表 |
| 8 | `files` | 172 | 文件管理 - 核心业务表 |
| 9 | `payment_terms` | 107 | 付款条款配置 |
| 10 | `invoices` | 80 | 发票管理（PI） |

---

## 🔧 执行清理

### 自动生成的删除脚本
文件：`scripts/delete-unused-tables.sql`

```sql
-- 删除6个未使用的表
DROP TABLE IF EXISTS public.audit_logs CASCADE;
DROP TABLE IF EXISTS public.service_inquiry_records CASCADE;
DROP TABLE IF EXISTS public.templates CASCADE;
DROP TABLE IF EXISTS public.quotation_ai_insights CASCADE;
DROP TABLE IF EXISTS public.quotation_pricing_history CASCADE;
DROP TABLE IF EXISTS public.quotation_service_inquiries CASCADE;
```

### ⚠️ 执行前注意事项

1. **备份数据库**
   ```bash
   supabase db dump -f backup.sql
   ```

2. **检查是否有未来规划**
   - `audit_logs` - 如果未来需要审计功能，可保留
   - `quotation_ai_insights` - 如果未来要开发AI功能，可保留
   - 其他表如无规划，可安全删除

3. **执行删除**
   ```bash
   psql < scripts/delete-unused-tables.sql
   ```

4. **删除对应的migration文件**
   ```bash
   # 从 docs/database/migrations-ordered/ 删除
   rm 002_audit_logs.sql
   rm 016_service_inquiry_records.sql
   rm 019_templates.sql
   rm 032_quotation_ai_insights.sql
   rm 035_quotation_pricing_history.sql
   rm 044_quotation_service_inquiries.sql
   ```

---

## 📈 清理后的效果

- **减少表数量**: 53 → 47 (-11%)
- **简化数据库结构**: 移除冗余和未使用的表
- **提升性能**: 减少数据库元数据
- **降低维护成本**: 减少需要管理的表

---

## 📋 详细报告

完整的使用情况分析报告：`TABLE_USAGE_REPORT.md`

包含：
- 每个表的详细引用位置
- 代码中的具体使用行数
- Migration文件中的关联关系

---

## 🎯 建议执行步骤

### 步骤1：立即可删除（无风险）
```sql
-- 这些表完全未使用，且无外键依赖
DROP TABLE IF EXISTS public.service_inquiry_records CASCADE;
DROP TABLE IF EXISTS public.templates CASCADE;
DROP TABLE IF EXISTS public.quotation_pricing_history CASCADE;
DROP TABLE IF EXISTS public.quotation_service_inquiries CASCADE;
```

### 步骤2：需要评估后删除
```sql
-- audit_logs - 如果不需要审计功能
DROP TABLE IF EXISTS public.audit_logs CASCADE;

-- quotation_ai_insights - 如果不计划开发AI功能
DROP TABLE IF EXISTS public.quotation_ai_insights CASCADE;
```

### 步骤3：修复问题表
```sql
-- quotation_drafts - 修复字段不匹配问题
-- 选项1：修改表结构
ALTER TABLE quotation_drafts 
RENAME COLUMN draft_data TO quotation_data;

ALTER TABLE quotation_drafts 
ADD COLUMN draft_name TEXT;

-- 选项2：或者删除（如果草稿功能不重要）
-- DROP TABLE IF EXISTS public.quotation_drafts CASCADE;
```

---

**生成工具**: `scripts/find-unused-tables.ps1`  
**运行方式**: `& 'd:\AlustarsCRM\scripts\find-unused-tables.ps1'`
