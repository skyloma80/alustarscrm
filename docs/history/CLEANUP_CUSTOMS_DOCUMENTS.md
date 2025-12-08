# customs_documents 表清理完成

## ✅ 已完成的清理工作

### 1. 创建删除迁移
**文件**: `supabase/migrations/52_drop_customs_documents.sql`
- 删除 `customs_documents` 表
- 清理相关注释

### 2. 更新种子数据
**文件**: `supabase/seeds/01_config_data.sql`
- 删除 customs_documents 表的插入语句（27行）
- 添加注释说明表已删除

### 3. 删除配置页面组件
**文件**: `components/settings/customs-documents-config.tsx`
- ✅ 已删除

### 4. 更新配置页面
**文件**: `app/config/page.tsx`
- 删除 CustomsDocumentsConfig 导入
- 从 ConfigSection 类型中移除 "customs-documents"
- 从 NAV_ITEMS 导航菜单中移除
- 从 renderContent 中移除对应的 case
- 删除未使用的 FileCheck 图标导入

---

## 📊 清理统计

| 项目 | 数量 |
|------|------|
| 删除的数据库表 | 1 个 |
| 删除的组件文件 | 1 个 |
| 修改的文件 | 2 个 |
| 删除的代码行数 | ~30 行 |
| 删除的种子数据 | 27 行 |

---

## 🚀 下一步操作

### 执行数据库迁移

```bash
# 方式一：Supabase CLI
supabase db push

# 方式二：在 Supabase Dashboard 执行
# 复制 52_drop_customs_documents.sql 内容到 SQL Editor 执行
```

### 验证清理结果

```sql
-- 确认表已删除
SELECT table_name 
FROM information_schema.tables 
WHERE table_name = 'customs_documents';
-- 应该返回 0 行

-- 查看剩余配置表
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'ports', 'incoterms', 'shipping_methods', 
    'payment_terms', 'packing_types', 'container_types',
    'certifications', 'trade_types', 'units_of_measurement',
    'insurance_types', 'shipping_lines'
  )
ORDER BY table_name;
```

---

## ✅ 清理原因

1. **未被使用** - customs_documents 表没有被任何业务功能引用
2. **无外键关联** - 没有其他表依赖此表
3. **仅配置页面** - 只在配置管理页面中有引用
4. **可替代** - 如需报关文件配置，可使用常量或 app_config

---

## 📝 如果未来需要报关文件配置

### 推荐方案：使用常量

```typescript
// lib/constants/customs-documents.ts
export const REQUIRED_CUSTOMS_DOCUMENTS = [
  { code: 'INVOICE', name: 'Commercial Invoice', name_cn: '商业发票' },
  { code: 'PACKING_LIST', name: 'Packing List', name_cn: '装箱单' },
  { code: 'B_L', name: 'Bill of Lading', name_cn: '提单' },
  { code: 'DECLARATION', name: 'Customs Declaration', name_cn: '报关单' },
] as const

export const OPTIONAL_CUSTOMS_DOCUMENTS = [
  { code: 'COO', name: 'Certificate of Origin', name_cn: '原产地证书' },
  { code: 'INSURANCE', name: 'Insurance Policy', name_cn: '保险单' },
  // ...
] as const
```

**优势**：
- ✅ 无需数据库查询
- ✅ TypeScript 类型安全
- ✅ 版本控制友好
- ✅ 性能更好

---

**清理完成日期**: 2024年12月7日  
**清理后剩余配置表**: 11 个  
**状态**: ✅ 完成，可以安全部署
