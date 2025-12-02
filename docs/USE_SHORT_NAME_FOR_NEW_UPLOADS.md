# 新上传文件使用客户简称作为路径

## 📌 需求说明

**用户决策**：
从现在开始，所有新上传的文件应该使用客户简称（short_name）而不是完整名称来生成存储路径。

**原则**：
- ✅ 新上传的文件使用简称路径
- ❌ 不处理历史文件的兼容性
- ✅ 如果客户没有简称，降级使用完整名称

---

## 🎯 修改范围

### 核心函数：`generateFilePathFromDB`

**文件位置**：`lib/utils/file-paths.ts`

**功能**：根据 scope 和 refId 从数据库查询客户和项目信息，生成文件存储路径。

---

## 🔧 修改详情

### 1. **project scope**（项目级文件）

```typescript
// 修改前
.select('name, customers(name)')

// 修改后
.select('name, customers(name, short_name)')

// 使用逻辑
const customer = project.customers
customerName = customer?.short_name || customer?.name || 'Unknown-Customer'
```

**影响场景**：
- 上传到项目根目录
- 上传到 products/rfqs/orders/quotations 文件夹

**生成路径示例**：
```
修改前: American_Import_Solutions_LLC/Project_A/file.pdf
修改后: AIS/Project_A/file.pdf
```

---

### 2. **product scope**（产品级文件）

```typescript
// 修改前
.select('name, project_id, projects(name, customers(name))')

// 修改后
.select('name, project_id, projects(name, customers(name, short_name))')

// 使用逻辑
const customer = project.customers
customerName = customer?.short_name || customer?.name || 'Unknown-Customer'
```

**生成路径示例**：
```
修改前: American_Import_Solutions_LLC/Project_A/products/Widget/spec.pdf
修改后: AIS/Project_A/products/Widget/spec.pdf
```

---

### 3. **rfq scope**（询价单级文件）

```typescript
// 修改前
.select('rfq_number, project_id, projects(name, customers(name))')

// 修改后
.select('rfq_number, project_id, projects(name, customers(name, short_name))')

// 使用逻辑
const customer = project.customers
customerName = customer?.short_name || customer?.name || 'Unknown-Customer'
```

**生成路径示例**：
```
修改前: American_Import_Solutions_LLC/Project_A/rfqs/RFQ-001/quote.pdf
修改后: AIS/Project_A/rfqs/RFQ-001/quote.pdf
```

---

### 4. **order scope**（订单级文件）

```typescript
// 修改前
.select('po_number, project_id, projects(name, customers(name))')

// 修改后
.select('po_number, project_id, projects(name, customers(name, short_name))')

// 使用逻辑
const customer = project.customers
customerName = customer?.short_name || customer?.name || 'Unknown-Customer'
```

**生成路径示例**：
```
修改前: American_Import_Solutions_LLC/Project_A/orders/PO-001/PI/invoice.pdf
修改后: AIS/Project_A/orders/PO-001/PI/invoice.pdf
```

---

### 5. **quotation scope**（报价单级文件）

```typescript
// 修改前
.select('quotation_number, project_id, projects(name, customers(name))')

// 修改后
.select('quotation_number, project_id, projects(name, customers(name, short_name))')

// 使用逻辑
const customer = project.customers
customerName = customer?.short_name || customer?.name || 'Unknown-Customer'
```

**生成路径示例**：
```
修改前: American_Import_Solutions_LLC/Project_A/quotations/QT-001/quote.pdf
修改后: AIS/Project_A/quotations/QT-001/quote.pdf
```

---

### 6. **customer scope**（客户级文件）

```typescript
// 修改前
.select('name')
customerName = customer.name

// 修改后
.select('name, short_name')
customerName = customer.short_name || customer.name
```

**生成路径示例**：
```
修改前: American_Import_Solutions_LLC/license.pdf
修改后: AIS/license.pdf
```

---

## 📊 路径生成流程

### 完整流程

```
用户上传文件 (scope='project', refId='proj-123')
  ↓
调用 generateFilePathFromDB({ scope, refId, fileName })
  ↓
查询数据库:
  SELECT name, customers(name, short_name)
  FROM projects
  WHERE id = 'proj-123'
  ↓
返回数据:
  {
    name: "Consumer Electronics Export Project",
    customers: {
      name: "American Import Solutions LLC",
      short_name: "AIS"  ← 新增查询
    }
  }
  ↓
提取客户名:
  customerName = customer.short_name || customer.name
  customerName = "AIS" ✅
  ↓
调用 generateFilePath({
  customerName: "AIS",
  projectName: "Consumer Electronics Export Project",
  scope: "project",
  fileName: "summary.pdf"
})
  ↓
清理路径组件 (cleanPathComponent):
  "AIS" → "AIS" (无需清理)
  "Consumer Electronics Export Project" → "Consumer_Electronics_Export_Project"
  ↓
生成最终路径:
  "AIS/Consumer_Electronics_Export_Project/summary.pdf"
  ↓
存储到 Supabase Storage
```

---

## 🎯 降级处理

### 客户没有简称

```typescript
customerName = customer?.short_name || customer?.name || 'Unknown-Customer'
```

**逻辑**：
1. 优先使用 `short_name`
2. 如果 `short_name` 为 null 或空，使用 `name`
3. 如果都没有，使用 `'Unknown-Customer'`

**示例**：
```typescript
// 客户 A (有简称)
{ name: "American Import Solutions LLC", short_name: "AIS" }
→ customerName = "AIS"

// 客户 B (无简称)
{ name: "TechCorp", short_name: null }
→ customerName = "TechCorp"

// 异常情况
{ name: null, short_name: null }
→ customerName = "Unknown-Customer"
```

---

## 📋 影响范围

### 文件上传入口

所有通过以下方式上传的文件都会使用新路径：

1. **文件管理页面**
   - `app/files/_components/files-content-new.tsx`
   - 拖拽上传、点击上传
   - ✅ 使用 `uploadFileWithHierarchy` → `generateFilePathFromDB`

2. **RFQ 附件上传**
   - 如果使用相同的上传函数
   - ✅ 会自动使用简称

3. **项目文档上传**
   - 如果使用相同的上传函数
   - ✅ 会自动使用简称

4. **其他模块上传**
   - 只要调用 `uploadFileWithHierarchy`
   - ✅ 都会自动使用简称

---

## 🔍 历史文件处理

### 不兼容历史文件

**决策**：不处理历史文件的路径迁移

**原因**：
1. 用户明确表示"不必管兼容性"
2. 历史文件路径已经存储在数据库中
3. 迁移成本高，风险大
4. 新旧文件可以共存

### 共存策略

```
Supabase Storage:
├── American_Import_Solutions_LLC/         ← 历史文件（完整名称）
│   ├── Project_A/
│   │   └── old_file.pdf
│   └── license_old.pdf
│
└── AIS/                                   ← 新文件（简称）
    ├── Project_A/
    │   └── new_file.pdf
    └── license_new.pdf
```

**查询文件时**：
- 通过 `files` 表的 `path` 字段查询
- 不依赖路径格式
- 新旧文件都能正常访问

---

## 🧪 测试场景

### 测试 1：客户有简称

```
数据库:
- name: "American Import Solutions LLC"
- short_name: "AIS"

操作:
1. 选择该客户的项目
2. 上传文件 test.pdf

预期路径:
✅ AIS/Project_A/test.pdf
```

### 测试 2：客户无简称

```
数据库:
- name: "TechCorp International"
- short_name: null

操作:
1. 选择该客户的项目
2. 上传文件 test.pdf

预期路径:
✅ TechCorp_International/Project_B/test.pdf
```

### 测试 3：不同 scope

```
客户: AIS (有简称)

project scope:
✅ AIS/Project/file.pdf

product scope:
✅ AIS/Project/products/Widget/file.pdf

rfq scope:
✅ AIS/Project/rfqs/RFQ-001/file.pdf

order scope:
✅ AIS/Project/orders/PO-001/PI/file.pdf

quotation scope:
✅ AIS/Project/quotations/QT-001/file.pdf

customer scope:
✅ AIS/file.pdf
```

### 测试 4：历史文件访问

```
历史文件路径:
- path: "American_Import_Solutions_LLC/Project/old.pdf"

操作:
1. 从 files 表查询
2. 根据 path 下载

预期:
✅ 可以正常下载（路径存储在数据库中）
```

---

## ⚠️ 注意事项

### 1. **数据库 path 字段**

文件的 `path` 字段存储的是实际存储路径：
```typescript
// 新文件
files.path = "AIS/Project/file.pdf"  ✅ 简称

// 历史文件
files.path = "American_Import_Solutions_LLC/Project/old.pdf"  ✅ 完整名称
```

**查询时不受影响**：
- 直接使用 `files.path` 查询
- 不需要转换

### 2. **显示路径 vs 存储路径**

```typescript
// 存储路径（实际文件位置）
storage: "AIS/Project/file.pdf"

// 显示路径（用户界面）
display: "AIS > Project > file.pdf"  (使用 getDisplayPath)
```

### 3. **文件下载**

下载时使用数据库中的 `path` 字段：
```typescript
const { data } = supabase.storage
  .from('documents')
  .download(file.path)  // 直接使用存储的路径
```

### 4. **新客户创建**

确保新创建的客户有 `short_name`：
```typescript
// 创建客户时
{
  name: "New Company LLC",
  short_name: "NC"  ← 建议必填
}
```

---

## 📊 路径对比

### 修改前后对比

| Scope | 修改前路径 | 修改后路径 |
|-------|-----------|-----------|
| project | `American_Import_Solutions_LLC/Project/file.pdf` | `AIS/Project/file.pdf` |
| product | `American_Import_Solutions_LLC/Project/products/Widget/spec.pdf` | `AIS/Project/products/Widget/spec.pdf` |
| rfq | `American_Import_Solutions_LLC/Project/rfqs/RFQ-001/quote.pdf` | `AIS/Project/rfqs/RFQ-001/quote.pdf` |
| order | `American_Import_Solutions_LLC/Project/orders/PO-001/PI/invoice.pdf` | `AIS/Project/orders/PO-001/PI/invoice.pdf` |
| quotation | `American_Import_Solutions_LLC/Project/quotations/QT-001/quote.pdf` | `AIS/Project/quotations/QT-001/quote.pdf` |
| customer | `American_Import_Solutions_LLC/license.pdf` | `AIS/license.pdf` |

**路径长度减少**：
```
修改前: 平均 50-80 字符
修改后: 平均 20-40 字符
减少: ~40-50%
```

---

## 💡 优势

### 1. **路径更短**
```
American_Import_Solutions_LLC → AIS
减少约 70% 的字符
```

### 2. **更易读**
```
修改前: /American_Import_Solutions_LLC/Consumer_Electronics_Export_Project/rfqs/spec.pdf
修改后: /AIS/Consumer_Electronics_Export_Project/rfqs/spec.pdf
```

### 3. **统一性**
- 界面显示：使用简称
- 存储路径：使用简称
- 保持一致 ✅

### 4. **URL 更短**
```
修改前: https://.../American_Import_Solutions_LLC/file.pdf (很长)
修改后: https://.../AIS/file.pdf (简短)
```

---

## 🚀 后续建议

### 1. **强制简称**

建议在创建客户时，`short_name` 改为必填：
```typescript
// 表单验证
{
  name: { required: true },
  short_name: { required: true }  ← 必填
}
```

### 2. **自动生成简称**

如果用户未提供简称，自动生成：
```typescript
function generateShortName(name: string): string {
  // "American Import Solutions LLC" → "AIS"
  return name
    .split(' ')
    .filter(w => !['LLC', 'Inc', 'Ltd', 'Co'].includes(w))
    .map(w => w[0].toUpperCase())
    .join('')
}
```

### 3. **历史文件查看工具**（可选）

创建一个工具页面查看历史文件路径：
```typescript
// admin/files/legacy
显示使用完整名称路径的文件
提供批量迁移功能（可选）
```

---

## 📋 修改文件清单

- ✅ `lib/utils/file-paths.ts` - `generateFilePathFromDB` 函数
  - project scope
  - product scope
  - rfq scope
  - order scope
  - quotation scope
  - customer scope

---

## ✅ 完成状态

| Scope | 查询修改 | 逻辑修改 | 测试 |
|-------|---------|---------|------|
| project | ✅ | ✅ | 待测试 |
| product | ✅ | ✅ | 待测试 |
| rfq | ✅ | ✅ | 待测试 |
| order | ✅ | ✅ | 待测试 |
| quotation | ✅ | ✅ | 待测试 |
| customer | ✅ | ✅ | 待测试 |

---

**修复时间**: 2024-12-02  
**版本**: v5.0.0  
**状态**: ✅ 已修改，等待测试
