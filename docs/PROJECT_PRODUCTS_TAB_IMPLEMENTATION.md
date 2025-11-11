# 项目产品Tab功能实施文档

## 📋 实施概述

为项目详情页添加"Products" Tab，用于管理项目相关的产品。

## ✅ 已完成的工作

### 1. 创建Products Tab组件
**文件**: `app/projects/[id]/_components/products-tab.tsx`

**功能特性**:
- ✅ 显示项目关联的所有产品
- ✅ 产品搜索（名称、SKU、料号）
- ✅ 产品表格展示
  - 产品名称（中英文）
  - SKU和料号
  - 分类标签
  - 单位和MOQ
  - 价格
  - 状态
  - 操作按钮（编辑/删除）
- ✅ 空状态提示
- ✅ Loading状态
- ✅ 统计卡片（总数、激活数、有价格数、分类数）
- ✅ 快速操作按钮
  - "Add New Product" - 创建新产品并关联项目
  - "Go to Product Library" - 跳转到产品库

### 2. 更新项目详情页
**文件**: `app/projects/[id]/page.tsx`

**更新内容**:
- ✅ 导入ProductsTab组件
- ✅ 在TabsList中添加"Products" Tab
- ✅ 添加TabsContent for products
- ✅ Tab顺序：Overview → **Products** → Tasks → Documents → Financials

### 3. 支持项目ID参数
**文件**: `app/products/new/page.tsx`

**更新内容**:
- ✅ 添加`project_id`查询参数支持
- ✅ searchParams类型更新为`{ supplier_id?: string; project_id?: string }`
- ✅ 加载项目信息显示
- ✅ 传递`defaultProjectId`给ProductForm

### 4. 更新ProductForm组件
**文件**: `components/forms/product-form.tsx`

**更新内容**:
- ✅ 添加`defaultProjectId`和`defaultSupplierId` props
- ✅ 在formData中添加`project_id`字段
- ✅ 自动填充项目ID和供应商ID

### 5. 产品API已就绪
**文件**: `app/api/products/route.ts`

**功能**:
- ✅ 支持`project_id`查询参数
- ✅ 返回产品列表包含分类信息
- ✅ 支持搜索和筛选

## 🎯 工作流程

### 场景1：从项目页面添加产品

```
1. 用户访问项目详情页
   ↓
2. 点击 "Products" Tab
   ↓
3. 点击 "Add New Product" 按钮
   ↓
4. 自动跳转到 /products/new?project_id=xxx
   ↓
5. 页面显示：For project: Project Name (PRJ-XXX)
   ↓
6. 填写产品信息（project_id自动关联）
   ↓
7. 保存产品
   ↓
8. 产品自动关联到该项目
   ↓
9. 返回项目页面，在Products Tab可以看到新产品
```

### 场景2：从RFQ创建页面选择产品

```
1. 用户创建RFQ
   ↓
2. 选择项目
   ↓
3. 点击 "Select from Library" 按钮
   ↓
4. 产品选择对话框自动加载该项目的产品
   ↓
5. 搜索并选择需要的产品
   ↓
6. 选中的产品自动添加到RFQ项目列表
```

### 场景3：在产品库管理项目产品

```
1. 用户访问 /products
   ↓
2. 查看所有产品
   ↓
3. 点击特定产品
   ↓
4. 在产品详情中可以看到关联的项目
   ↓
5. 可以编辑产品信息
```

## 📊 数据库关系

### products表字段
```sql
products (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  project_id TEXT REFERENCES projects(id),  -- 项目关联
  supplier_id TEXT REFERENCES suppliers(id), -- 供应商关联
  category_id TEXT REFERENCES product_categories(id),
  -- ... 其他字段
)
```

### 关系说明
- **一对多**: 一个项目可以有多个产品
- **可选关联**: product_id可以为NULL（通用产品不关联特定项目）
- **项目产品**: 设置了project_id的产品属于特定项目
- **通用产品**: project_id为NULL的产品可以被所有项目使用

## 🎨 UI组件结构

### Products Tab布局
```
┌──────────────────────────────────────────────┐
│ Project Products [5]                         │
│ [Add New Product] [Go to Product Library]   │
├──────────────────────────────────────────────┤
│ 🔍 [Search products...]                     │
├──────────────────────────────────────────────┤
│ Product Table                                │
│ ┌────────────────────────────────────────┐  │
│ │ Product A | SKU-001 | Cat1 | ...      │  │
│ │ Product B | SKU-002 | Cat2 | ...      │  │
│ │ Product C | SKU-003 | Cat1 | ...      │  │
│ └────────────────────────────────────────┘  │
├──────────────────────────────────────────────┤
│ Summary                                      │
│ Total: 5 | Active: 4 | With Price: 3        │
└──────────────────────────────────────────────┘
```

### 空状态
```
┌──────────────────────────────────────────────┐
│           📦                                  │
│        No products yet                       │
│  Add products to this project to get started│
│                                              │
│      [Add First Product]                     │
└──────────────────────────────────────────────┘
```

## 🔧 API端点

### GET /api/products?project_id=xxx
获取特定项目的产品列表

**响应**:
```json
[
  {
    "id": "product-id",
    "sku": "SKU-001",
    "name": "Product Name",
    "name_cn": "产品名称",
    "unit": "pcs",
    "moq": 100,
    "price": 10.50,
    "currency": "USD",
    "status": "Active",
    "product_categories": {
      "name": "Electronics"
    },
    "created_at": "2024-11-11T..."
  }
]
```

### POST /api/products
创建新产品（包含project_id）

**请求体**:
```json
{
  "sku": "SKU-001",
  "name": "Product Name",
  "project_id": "project-id",  // 关联项目
  "supplier_id": "supplier-id", // 可选
  "category_id": "category-id",
  "unit": "pcs",
  "moq": 100,
  "price": 10.50,
  "currency": "USD",
  "status": "Active"
}
```

## 📱 响应式设计

- ✅ 移动端：单列表格布局
- ✅ 平板：双列操作按钮
- ✅ 桌面：完整表格视图
- ✅ 自适应搜索框
- ✅ 响应式统计卡片

## 🎯 用户权限（待实现）

建议的权限控制：
```sql
-- 允许项目成员查看产品
CREATE POLICY "project_members_read_products"
ON products
FOR SELECT
TO authenticated
USING (
  project_id IN (
    SELECT id FROM projects 
    WHERE owner_id = auth.uid() 
    OR created_by = auth.uid()
  )
  OR project_id IS NULL  -- 通用产品所有人可见
);

-- 允许项目成员添加产品
CREATE POLICY "project_members_create_products"
ON products
FOR INSERT
TO authenticated
WITH CHECK (
  project_id IN (
    SELECT id FROM projects 
    WHERE owner_id = auth.uid() 
    OR created_by = auth.uid()
  )
);
```

## 🔍 解决的问题

### 问题1：产品库选择对话框没有数据
**原因**: 
- 数据库中没有产品数据
- 或产品没有关联项目ID

**解决方案**:
- ✅ 添加Products Tab让用户管理项目产品
- ✅ 提供"Add New Product"快速入口
- ✅ 产品创建时自动关联项目
- ✅ 空状态友好提示

### 问题2：产品和项目关系不清晰
**原因**: 
- 缺少项目维度的产品管理界面

**解决方案**:
- ✅ 在项目详情中直接管理产品
- ✅ 清晰的产品归属关系
- ✅ 统计数据一目了然

### 问题3：创建RFQ时选择产品困难
**原因**: 
- 所有产品混在一起
- 不知道哪些产品属于当前项目

**解决方案**:
- ✅ 产品选择对话框自动按项目筛选
- ✅ 只显示当前项目的产品
- ✅ 减少选择干扰

## 📋 测试检查清单

- [ ] 访问项目详情页
- [ ] 点击Products Tab
- [ ] 看到空状态提示
- [ ] 点击"Add New Product"
- [ ] 填写产品信息并保存
- [ ] 返回项目页面，看到新产品
- [ ] 测试搜索功能
- [ ] 点击产品行跳转到详情页
- [ ] 点击编辑按钮
- [ ] 测试删除功能（提示）
- [ ] 查看统计卡片数据
- [ ] 创建RFQ并选择产品
- [ ] 验证产品选择对话框显示项目产品

## 🚀 下一步增强

1. **批量操作**
   - 批量添加产品到项目
   - 批量移除产品
   - 从产品库批量导入

2. **产品分组**
   - 按分类分组显示
   - 自定义分组规则
   - 折叠/展开分组

3. **产品版本**
   - 追踪产品变更历史
   - 版本对比
   - 恢复旧版本

4. **产品BOM**
   - 子产品/组件管理
   - BOM树形结构
   - 成本自动计算

5. **库存集成**
   - 显示库存数量
   - 库存预警
   - 补货建议

6. **价格历史**
   - 价格趋势图
   - 历史报价记录
   - 成本分析

## 💡 使用技巧

1. **快速添加产品**: 从项目页面直接点击"Add New Product"，产品自动关联项目

2. **产品搜索**: 使用搜索框快速找到产品，支持名称、SKU、料号

3. **查看详情**: 点击产品行可以跳转到完整的产品详情页

4. **统计概览**: 底部统计卡片提供快速数据概览

5. **产品库导航**: 需要查看所有产品时，点击"Go to Product Library"

6. **RFQ集成**: 创建RFQ时，产品选择对话框会自动显示项目相关产品

## 📞 故障排除

### 问题：Products Tab没有显示
**检查**:
- ProductsTab组件是否正确导入
- Tab是否在TabsList中定义
- 确认没有TypeScript错误

### 问题：点击Add New Product没反应
**检查**:
- 路由是否正确：`/products/new?project_id=${projectId}`
- ProductForm是否接收defaultProjectId prop

### 问题：产品列表为空
**检查**:
- 数据库中是否有产品数据
- product_id是否正确关联
- API返回数据是否正常

### 问题：搜索不工作
**检查**:
- searchTerm state是否正确更新
- 过滤逻辑是否正确
- 字段是否存在（name, sku, part_number）

---

**实施完成！** 现在项目可以完整管理其产品，并与RFQ流程无缝集成。🎉
