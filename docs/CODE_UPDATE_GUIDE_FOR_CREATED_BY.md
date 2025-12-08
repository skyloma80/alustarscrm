# 代码更新指南 - created_by 字段统一

**Migration**: 66_add_created_by_to_core_tables.sql  
**影响**: quotations 和 leads 表的字段重命名

---

## 🔍 需要搜索和替换的代码

### 1. quotations 表 - prepared_by → created_by

#### 搜索模式

```bash
# 在项目中搜索
grep -r "prepared_by" app/ components/ lib/
```

#### 需要更新的位置

**查询（SELECT）**：
```typescript
// ❌ 旧代码
.select('*, prepared_by')
.select('prepared_by, quotation_number')

// ✅ 新代码
.select('*, created_by')
.select('created_by, quotation_number')
```

**插入（INSERT）**：
```typescript
// ❌ 旧代码
await supabase.from('quotations').insert({
  prepared_by: session.user.id,
  // ...
})

// ✅ 新代码
await supabase.from('quotations').insert({
  created_by: session.user.id,
  // ...
})
```

**更新（UPDATE）**：
```typescript
// ❌ 旧代码
await supabase.from('quotations').update({
  prepared_by: userId,
})

// ✅ 新代码
await supabase.from('quotations').update({
  created_by: userId,
})
```

**过滤（FILTER）**：
```typescript
// ❌ 旧代码
.eq('prepared_by', userId)

// ✅ 新代码
.eq('created_by', userId)
```

**类型定义**：
```typescript
// ❌ 旧代码
interface Quotation {
  prepared_by: string
  // ...
}

// ✅ 新代码
interface Quotation {
  created_by: string
  // ...
}
```

---

### 2. leads 表 - owner_id → created_by

#### 搜索模式

```bash
# 在项目中搜索
grep -r "owner_id" app/ components/ lib/ | grep -i lead
```

#### 需要更新的位置

**查询（SELECT）**：
```typescript
// ❌ 旧代码
.select('*, owner_id')
.select('owner_id, company_name')

// ✅ 新代码
.select('*, created_by')
.select('created_by, company_name')
```

**插入（INSERT）**：
```typescript
// ❌ 旧代码
await supabase.from('leads').insert({
  owner_id: session.user.id,
  // ...
})

// ✅ 新代码
await supabase.from('leads').insert({
  created_by: session.user.id,
  // ...
})
```

**过滤（FILTER）**：
```typescript
// ❌ 旧代码
.eq('owner_id', userId)

// ✅ 新代码
.eq('created_by', userId)
```

**类型定义**：
```typescript
// ❌ 旧代码
interface Lead {
  owner_id: string
  // ...
}

// ✅ 新代码
interface Lead {
  created_by: string
  // ...
}
```

---

## 📁 可能需要修改的文件

### API Routes

```
app/api/quotations/
  - route.ts (GET, POST)
  - [id]/route.ts (GET, PUT, DELETE)
  
app/api/rfqs/
  - [id]/convert-to-quotation/route.ts
  
app/api/leads/
  - route.ts (GET, POST)
  - [id]/route.ts (GET, PUT, DELETE)
```

### 页面组件

```
app/quotations/
  - page.tsx (列表页)
  - [id]/page.tsx (详情页)
  - new/page.tsx (创建页)
  
app/leads/
  - page.tsx (列表页)
  - [id]/page.tsx (详情页)
  - new/page.tsx (创建页)
```

### 共享组件

```
components/quotation/
  - *.tsx (所有报价单相关组件)
  
components/lead/
  - *.tsx (所有线索相关组件)
```

### 类型定义

```
lib/types/
  - quotation.ts
  - lead.ts
  - order-management.ts (可能包含 quotation 类型)
```

---

## 🔧 批量替换建议

### 使用 VSCode 全局替换

#### 1. 替换 quotations.prepared_by

**搜索**：
```regex
prepared_by
```

**在以下文件中搜索**：
```
app/**/*.{ts,tsx}
components/**/*.{ts,tsx}
lib/**/*.{ts,tsx}
```

**手动检查每个匹配**，确保是在 quotations 表相关代码中。

#### 2. 替换 leads.owner_id

**搜索**：
```regex
owner_id(?=.*lead)
```

**替换为**：
```
created_by
```

---

## ✅ 验证步骤

### 1. 编译检查

```bash
npm run build
```

如果有 TypeScript 类型错误，会提示缺少的字段。

### 2. 搜索残留

```bash
# 搜索 quotations 相关的 prepared_by
grep -r "prepared_by" app/ components/ lib/

# 搜索 leads 相关的 owner_id
grep -r "owner_id" app/ components/ lib/ | grep -i lead
```

应该没有匹配结果（除了注释或文档）。

### 3. 测试关键功能

- ✅ 创建报价单
- ✅ 编辑报价单
- ✅ 查看报价单列表（按创建人筛选）
- ✅ 创建线索
- ✅ 编辑线索
- ✅ 查看线索列表（按创建人筛选）
- ✅ RFQ 转报价单

---

## 📋 检查清单

### quotations 表

- [ ] API: GET /api/quotations
- [ ] API: POST /api/quotations
- [ ] API: GET /api/quotations/[id]
- [ ] API: PUT /api/quotations/[id]
- [ ] API: POST /api/rfqs/[id]/convert-to-quotation
- [ ] 页面: /quotations (列表)
- [ ] 页面: /quotations/[id] (详情)
- [ ] 页面: /quotations/new (创建)
- [ ] 组件: QuotationForm
- [ ] 组件: QuotationList
- [ ] 类型: Quotation interface

### leads 表

- [ ] API: GET /api/leads
- [ ] API: POST /api/leads
- [ ] API: GET /api/leads/[id]
- [ ] API: PUT /api/leads/[id]
- [ ] 页面: /leads (列表)
- [ ] 页面: /leads/[id] (详情)
- [ ] 页面: /leads/new (创建)
- [ ] 组件: LeadForm
- [ ] 组件: LeadList
- [ ] 类型: Lead interface

---

## 🚨 常见错误

### 错误 1: 字段不存在

```
ERROR: column "prepared_by" does not exist
```

**原因**: 代码中仍在使用旧字段名  
**解决**: 全局搜索 `prepared_by`，替换为 `created_by`

### 错误 2: TypeScript 类型错误

```
Property 'prepared_by' does not exist on type 'Quotation'
```

**原因**: 类型定义未更新  
**解决**: 更新类型定义文件

### 错误 3: 空值错误

```
Cannot read property 'prepared_by' of undefined
```

**原因**: 代码尝试访问已重命名的字段  
**解决**: 更新为 `created_by`

---

## 💡 提示

1. **分批更新**：先更新 API，再更新页面，最后更新组件
2. **保持测试**：每更新一部分就测试一次
3. **使用类型检查**：TypeScript 会帮助发现遗漏的地方
4. **查看网络请求**：浏览器开发者工具可以看到实际发送的字段名

---

## 📝 更新记录模板

```markdown
## Migration 66 代码更新

### quotations 表
- [x] API Routes (3个文件)
- [x] 页面组件 (3个文件)
- [x] 共享组件 (5个文件)
- [x] 类型定义 (1个文件)

### leads 表
- [x] API Routes (2个文件)
- [x] 页面组件 (3个文件)
- [x] 共享组件 (4个文件)
- [x] 类型定义 (1个文件)

### 测试
- [x] 创建报价单
- [x] 编辑报价单
- [x] 创建线索
- [x] 编辑线索
- [x] Dashboard Recent Activity

**完成时间**: YYYY-MM-DD  
**测试人**: XXX
```
