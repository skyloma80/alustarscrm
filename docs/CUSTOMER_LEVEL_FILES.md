# 客户级文件管理

## 📁 目录结构

### 支持客户目录下直接存放文件

```
documents/
└── 华为/                        ← 客户目录
    ├── 营业执照.pdf             ← 客户级文件（无项目归属）
    ├── 框架协议.pdf             ← 客户级文件
    ├── 保密协议(NDA).pdf        ← 客户级文件
    │
    ├── 5G基站项目/              ← 项目子目录
    │   ├── 项目合同.pdf
    │   └── products/
    │       └── 天线/
    │
    └── 手机项目/                ← 项目子目录
        └── ...
```

**路径规则**：
- **客户级文件**：`客户名/文件名`
- **项目文件**：`客户名/项目名/文件名`
- **产品文件**：`客户名/项目名/products/产品名/文件名`

---

## 🎯 客户级文件的使用场景

### 适合放在客户目录的文件

| 文件类型 | 示例 | 标签建议 |
|---------|------|----------|
| **企业资质** | 营业执照、组织机构代码 | `qualification`, `legal` |
| **合作协议** | 框架协议、战略合作协议 | `agreement`, `contract` |
| **法律文件** | 保密协议(NDA)、授权书 | `legal`, `nda`, `authorization` |
| **认证证书** | ISO认证、质量体系认证 | `certification`, `quality` |
| **财务信息** | 银行账户、税务登记 | `finance`, `tax` |
| **联系资料** | 组织架构图、联系人名片 | `contact`, `organization` |
| **历史文档** | 旧项目总结、合作历史 | `history`, `archive` |

---

## 💻 如何上传客户级文件

### 使用 uploadFileWithHierarchy

```typescript
import { uploadFileWithHierarchy } from '@/lib/supabase/storage'

// 上传客户的营业执照
await uploadFileWithHierarchy({
  file: licenseFile,
  scope: 'customer',        // ← 关键：指定为 customer
  refId: customerId,        // 客户ID
  category: 'general'       // 可选分类
})

// 生成路径: "华为/营业执照.pdf"
```

### 在网盘中上传

**上传对话框应该支持**：
```
┌─────────────────────────────┐
│ 上传文件                     │
├─────────────────────────────┤
│ 选择位置:                    │
│ ○ 客户级文件  ← 选这个        │
│   └─ 客户: [华为 ▼]         │
│                             │
│ ○ 项目文件                   │
│   ├─ 客户: [华为 ▼]         │
│   └─ 项目: [5G项目 ▼]       │
│                             │
│ ○ 产品文件                   │
│   └─ ...                    │
└─────────────────────────────┘
```

---

## 🏷️ 使用标签分类

### 为什么需要标签？

客户级文件不归属于具体项目，可能数量较多且类型多样，**标签**可以帮助：
- ✅ 快速筛选特定类型文件
- ✅ 按业务场景组织文件
- ✅ 支持多维度分类

### 标签设计建议

#### 1. 按文档性质分类
```typescript
tags: ['legal', 'financial', 'technical', 'administrative']
```

#### 2. 按重要程度分类
```typescript
tags: ['important', 'confidential', 'public']
```

#### 3. 按业务用途分类
```typescript
tags: ['onboarding', 'compliance', 'audit', 'reference']
```

#### 4. 按时效性分类
```typescript
tags: ['valid', 'expired', 'archived']
```

### 标签使用示例

```typescript
// 营业执照
{
  scope: 'customer',
  document_type: 'qualification',
  tags: ['legal', 'qualification', 'important', 'valid']
}

// 框架协议
{
  scope: 'customer',
  document_type: 'contract',
  tags: ['legal', 'contract', 'important', 'valid', '2024']
}

// 保密协议
{
  scope: 'customer',
  document_type: 'legal',
  tags: ['nda', 'confidential', 'legal']
}

// 旧项目总结
{
  scope: 'customer',
  document_type: 'general',
  tags: ['history', 'archived', '2023']
}
```

---

## 🔍 查询客户级文件

### 查询特定客户的所有文件

```typescript
const { data } = await supabase
  .from('files')
  .select('*')
  .eq('scope', 'customer')
  .eq('ref_id', customerId)
  .order('created_at', { ascending: false })

// 返回: 华为/ 下的所有文件
```

### 按标签筛选

```typescript
// 查询所有法律文件
const { data } = await supabase
  .from('files')
  .select('*')
  .eq('scope', 'customer')
  .eq('ref_id', customerId)
  .contains('tags', ['legal'])

// 查询重要且有效的文件
const { data } = await supabase
  .from('files')
  .select('*')
  .eq('scope', 'customer')
  .contains('tags', ['important', 'valid'])
```

### 按路径前缀查询

```typescript
// 查询华为的所有客户级文件（不包含项目文件）
const { data } = await supabase
  .from('files')
  .select('*')
  .like('path', '华为/%')
  .not('path', 'like', '华为/%/%')  // 排除子目录

// 或者直接用 scope
const { data } = await supabase
  .from('files')
  .select('*')
  .eq('scope', 'customer')
  .eq('ref_id', customerId)
```

---

## 🎨 UI 展示建议

### 客户详情页面

```
┌────────────────────────────────┐
│ 华为 - 客户详情                 │
├────────────────────────────────┤
│ Tab: [概览] [项目] [文档] [...]│
├────────────────────────────────┤
│ 客户文档                  [上传]│
│                                │
│ 🏷️ 筛选: [全部▼] [法律] [财务]│
│                                │
│ 📄 营业执照.pdf                │
│    🏷️ legal, qualification     │
│    📅 2024-01-15               │
│                                │
│ 📄 框架协议.pdf                │
│    🏷️ legal, contract          │
│    📅 2024-03-20               │
│                                │
│ 📄 保密协议(NDA).pdf           │
│    🏷️ nda, confidential        │
│    📅 2024-02-10               │
└────────────────────────────────┘
```

### 网盘页面

```
┌──────────────┬─────────────────────────┐
│ 📁 华为       │ 客户级文件 (3)           │
│              ├─────────────────────────┤
│  [上传到客户]│ 📄 营业执照.pdf          │
│              │ 📄 框架协议.pdf          │
│              │ 📄 保密协议.pdf          │
│              │                         │
│ ▼ 项目       │ 项目 (2)                │
│  📁 5G项目   ├─────────────────────────┤
│  📁 手机项目 │ 📁 5G基站项目           │
│              │ 📁 手机研发项目          │
└──────────────┴─────────────────────────┘
```

---

## 🔐 权限控制

### RLS 策略示例

```sql
-- 用户可以访问自己负责的客户的文件
CREATE POLICY "Users can access their customers' files"
ON files FOR SELECT
TO authenticated
USING (
  scope = 'customer' 
  AND ref_id IN (
    SELECT customer_id 
    FROM customer_contacts 
    WHERE user_id = auth.uid()
  )
);

-- 客户经理可以上传客户级文件
CREATE POLICY "Sales can upload customer files"
ON files FOR INSERT
TO authenticated
WITH CHECK (
  scope = 'customer'
  AND ref_id IN (
    SELECT customer_id 
    FROM customer_contacts 
    WHERE user_id = auth.uid()
    AND role IN ('sales_manager', 'account_manager')
  )
);
```

---

## ✨ 高级功能

### 1. 自动标签建议

根据文件名自动推荐标签：

```typescript
function suggestTags(fileName: string): string[] {
  const suggestions: string[] = []
  
  if (/营业执照|license/i.test(fileName)) {
    suggestions.push('qualification', 'legal')
  }
  if (/协议|agreement|contract/i.test(fileName)) {
    suggestions.push('contract', 'legal')
  }
  if (/NDA|保密/i.test(fileName)) {
    suggestions.push('nda', 'confidential')
  }
  if (/发票|invoice/i.test(fileName)) {
    suggestions.push('finance', 'invoice')
  }
  
  return suggestions
}
```

### 2. 标签管理面板

```tsx
<TagManager
  scope="customer"
  refId={customerId}
  popularTags={['legal', 'financial', 'technical']}
  onCreateTag={handleCreateTag}
  onDeleteTag={handleDeleteTag}
/>
```

### 3. 批量标签操作

```typescript
// 批量添加标签
async function batchAddTags(fileIds: string[], tags: string[]) {
  for (const fileId of fileIds) {
    const { data: file } = await supabase
      .from('files')
      .select('tags')
      .eq('id', fileId)
      .single()
    
    const newTags = [...new Set([...file.tags, ...tags])]
    
    await supabase
      .from('files')
      .update({ tags: newTags })
      .eq('id', fileId)
  }
}
```

---

## 📋 最佳实践

### 1. 命名规范

```
✅ 推荐:
- 营业执照_2024.pdf
- 框架协议_20240315.pdf
- NDA_华为_签署版.pdf

❌ 避免:
- 文件1.pdf
- 新建文档.docx
- IMG_1234.jpg
```

### 2. 标签使用

```
✅ 推荐:
- 使用小写英文: legal, financial
- 使用下划线: credit_report
- 保持简洁: nda (而不是 non_disclosure_agreement)

❌ 避免:
- 过长标签: this_is_a_very_long_tag_name
- 中文标签: 法律文件（不利于搜索）
- 过多标签: 一个文件不超过5个标签
```

### 3. 定期整理

- 每季度检查过期文件
- 清理不再使用的标签
- 归档历史文档
- 更新文件版本

---

## 🚀 总结

### 核心特性

✅ **客户目录下可以直接存放文件**  
✅ **通过标签实现灵活分类**  
✅ **支持客户级和项目级文件并存**  
✅ **清晰的路径层次结构**

### 路径对比

| 类型 | 路径 | 示例 |
|------|------|------|
| 客户级 | `客户/文件` | `华为/营业执照.pdf` |
| 项目级 | `客户/项目/文件` | `华为/5G项目/合同.pdf` |
| 产品级 | `客户/项目/products/产品/文件` | `华为/5G项目/products/天线/规格书.pdf` |

---

**更新时间**: 2024-12-02  
**版本**: v1.0.0  
**状态**: ✅ 已实现
