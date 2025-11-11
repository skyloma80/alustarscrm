# 产品库导入功能说明

## 🎯 功能概述

将"Go to Product Library"改为"Import from Library"，允许用户从现有产品库中选择产品并关联到当前项目，而不需要离开当前页面。

## ✅ 实现的改进

### 之前的问题
```
❌ "Go to Product Library" 按钮
   - 跳转到产品库页面
   - 用户需要离开当前页面
   - 无法直接关联产品到项目
   - 流程繁琐
```

### 现在的解决方案
```
✅ "Import from Library" 按钮
   - 打开产品导入对话框
   - 在当前页面完成操作
   - 选择产品后自动设置project_id
   - 批量导入支持
   - 流程简洁高效
```

## 🎨 功能特性

### 1. 产品导入对话框
**组件**: `components/project/product-import-dialog.tsx`

**功能**:
- ✅ 显示所有可用产品（未关联当前项目的）
- ✅ 实时搜索（名称、SKU、料号）
- ✅ 多选功能（复选框）
- ✅ 产品详情展示
  - 名称（中英文）
  - SKU和料号
  - 分类标签
  - 单位和MOQ
  - 价格
  - 项目状态标签
- ✅ 批量导入
- ✅ 智能过滤（已在当前项目的不显示）
- ✅ Loading和导入状态
- ✅ 信息提示横幅

### 2. 产品状态标识
- **未关联项目**: 无标签，可直接导入
- **关联其他项目**: 显示"Other Project"标签，导入会移动到当前项目
- **已在当前项目**: 不显示在列表中（已经在项目产品列表）

### 3. Products Tab更新
**变更**:
```typescript
// 之前
<Button onClick={() => router.push('/products')}>
  <ExternalLink /> Go to Product Library
</Button>

// 现在
<Button onClick={() => setImportDialogOpen(true)}>
  <Download /> Import from Library
</Button>
```

### 4. 产品API更新
**新增**: `app/api/products/[id]/route.ts`

**端点**:
- `PATCH /api/products/[id]` - 更新产品信息
  - 支持更新`project_id`
  - 用于将产品关联到项目

## 🔄 工作流程

### 导入现有产品到项目

```
┌─────────────────────────────────────────┐
│ 1. 用户在项目Products Tab              │
│    点击 "Import from Library"          │
├─────────────────────────────────────────┤
│ 2. 打开产品导入对话框                  │
│    - 加载所有可用产品                  │
│    - 过滤已在项目中的产品              │
├─────────────────────────────────────────┤
│ 3. 用户搜索和选择产品                  │
│    - 使用搜索框快速查找                │
│    - 勾选需要导入的产品                │
│    - 可以选择多个产品                  │
├─────────────────────────────────────────┤
│ 4. 点击 "Import X Products"            │
│    - 批量更新选中产品的project_id      │
│    - API调用: PATCH /api/products/{id} │
│    - Body: { project_id: "xxx" }       │
├─────────────────────────────────────────┤
│ 5. 导入完成                            │
│    - 对话框自动关闭                    │
│    - 产品列表自动刷新                  │
│    - 新产品出现在项目Products Tab     │
└─────────────────────────────────────────┘
```

### RFQ集成流程

```
创建RFQ
  ↓
选择项目
  ↓
点击 "Select from Library"
  ↓
自动加载项目产品（包括导入的）
  ↓
选择产品添加到RFQ
```

## 📊 数据库操作

### 导入产品（设置project_id）
```sql
UPDATE products
SET 
  project_id = 'target-project-id',
  updated_at = NOW()
WHERE id = 'product-id';
```

### 查询可导入产品
```sql
-- 所有未关联当前项目的激活产品
SELECT * FROM products
WHERE status = 'Active'
  AND (project_id IS NULL OR project_id != 'current-project-id')
ORDER BY created_at DESC;
```

### 查询项目产品
```sql
-- 项目的所有产品
SELECT * FROM products
WHERE project_id = 'project-id'
ORDER BY created_at DESC;
```

## 🎨 UI界面

### 产品导入对话框

```
┌────────────────────────────────────────────────┐
│ 📦 Import Products from Library          [X]  │
├────────────────────────────────────────────────┤
│ Select products from your library to add to   │
│ this project.                                  │
├────────────────────────────────────────────────┤
│ ℹ️ Import from Product Library               │
│   Products already linked to this project are │
│   not shown. You can import products...       │
├────────────────────────────────────────────────┤
│ 🔍 [Search by product name, SKU...]          │
├────────────────────────────────────────────────┤
│ ☐ Product A         | Electronics | $10.00   │
│   SKU: PRD-001  P/N: 123  MOQ: 100           │
│                                                │
│ ☑ Product B         | Components  | Other    │
│   SKU: PRD-002  Unit: pcs  MOQ: 50           │
│                                                │
│ ☐ Product C         | Hardware    | $25.50   │
│   SKU: PRD-003  Description: ...              │
├────────────────────────────────────────────────┤
│              [Cancel]  [Import 1 Product]     │
└────────────────────────────────────────────────┘
```

### Projects Tab按钮

```
Before:
┌──────────────────────────────────────┐
│ [+ Add New] [↗ Go to Library]       │
└──────────────────────────────────────┘

After:
┌──────────────────────────────────────┐
│ [+ Add New] [↓ Import from Library]  │
└──────────────────────────────────────┘
```

## 💡 使用场景

### 场景1：导入通用产品到特定项目
```
背景: 产品库中有一些通用产品（project_id=NULL）
操作: 
1. 进入项目A的Products Tab
2. 点击"Import from Library"
3. 选择通用产品
4. 导入后，这些产品关联到项目A
结果: 产品从通用变为项目专属
```

### 场景2：移动产品从项目A到项目B
```
背景: 产品X原本关联到项目A
操作:
1. 进入项目B的Products Tab
2. 点击"Import from Library"
3. 看到产品X标记为"Other Project"
4. 选择产品X并导入
5. 产品X的project_id从项目A改为项目B
结果: 产品移动到新项目
```

### 场景3：批量导入多个产品
```
背景: 新项目需要多个现有产品
操作:
1. 打开导入对话框
2. 搜索"电子元件"
3. 勾选多个相关产品
4. 点击"Import 5 Products"
5. 所有选中产品一次性导入
结果: 快速完成产品配置
```

## 🔧 技术实现

### ProductImportDialog组件
```typescript
interface ProductImportDialogProps {
  open: boolean;              // 控制显示
  onOpenChange: (open) => {}; // 状态变化
  projectId: string;          // 目标项目ID
  onImportComplete: () => {}; // 导入完成回调
}
```

### 核心功能
```typescript
// 1. 加载可用产品
const loadProducts = async () => {
  const res = await fetch('/api/products?status=Active');
  const data = await res.json();
  // 过滤已在当前项目的产品
  const available = data.filter(p => 
    !p.project_id || p.project_id !== projectId
  );
  setProducts(available);
};

// 2. 批量导入
const handleImport = async () => {
  const promises = selectedProducts.map(productId => 
    fetch(`/api/products/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ project_id: projectId })
    })
  );
  await Promise.all(promises);
  onImportComplete(); // 刷新列表
};
```

### API端点
```typescript
// PATCH /api/products/[id]
export async function PATCH(request, { params }) {
  const body = await request.json();
  const { data } = await supabase
    .from('products')
    .update({ 
      project_id: body.project_id,
      updated_at: new Date().toISOString()
    })
    .eq('id', params.id);
  return NextResponse.json(data);
}
```

## ⚠️ 注意事项

### 1. 产品移动提示
当导入已属于其他项目的产品时，该产品会从原项目移除。
- 显示"Other Project"标签提醒用户
- 导入后原项目将看不到该产品
- 如需多项目共享，考虑复制产品

### 2. 权限控制（待实现）
建议添加权限检查：
- 只允许项目成员导入产品
- 管理员可以移动任意产品
- 记录产品移动历史

### 3. 数据一致性
- 确保product_id外键约束有效
- 导入失败时回滚更改
- 显示明确的错误信息

## 📋 测试清单

- [ ] 打开产品导入对话框
- [ ] 看到可用产品列表
- [ ] 已在项目的产品不显示
- [ ] 搜索功能正常
- [ ] 选择单个产品导入
- [ ] 选择多个产品批量导入
- [ ] 导入其他项目的产品（显示标签）
- [ ] 导入成功后列表刷新
- [ ] 导入的产品出现在项目列表
- [ ] RFQ创建时能选择导入的产品
- [ ] Loading状态显示
- [ ] 错误处理正常

## 🚀 未来增强

1. **产品复制功能**
   - 复制产品到多个项目
   - 保持独立副本
   - 避免项目间冲突

2. **批量操作优化**
   - 全选/取消全选
   - 按分类批量选择
   - 导入进度条

3. **历史记录**
   - 记录产品移动历史
   - 显示之前属于哪个项目
   - 支持撤销操作

4. **智能推荐**
   - 根据项目类型推荐产品
   - 显示常用产品
   - 相似项目的产品

5. **导入预览**
   - 显示导入后的影响
   - 冲突检测
   - 确认对话框

## 📚 相关文档

- [Products Tab实施文档](./PROJECT_PRODUCTS_TAB_IMPLEMENTATION.md)
- [RFQ功能指南](./RFQ_FEATURE_GUIDE.md)
- [产品管理文档](../app/products/README.md)

---

**功能已完成！** 现在可以轻松从产品库导入产品到项目，并在RFQ中使用。🎉
