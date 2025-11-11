# 产品-项目多对多关系架构改进

## 🎯 问题分析

### 之前的设计问题
```sql
-- 旧设计：一对多关系
products (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id), -- ❌ 一个产品只能属于一个项目
  ...
)
```

**问题**:
1. ❌ 一个产品只能属于一个项目
2. ❌ 产品无法在多个项目间共享
3. ❌ 移动产品到新项目会丢失原有关联
4. ❌ 不符合实际业务场景

### 实际业务场景
```
场景1：标准产品
  产品A（螺丝钉）在产品库中
  - 项目1（办公楼装修）需要
  - 项目2（工厂建设）需要
  - 项目3（住宅装修）需要
  ❌ 旧设计：只能属于一个项目
  ✅ 新设计：可以同时属于多个项目

场景2：通用组件
  产品B（电源模块）
  - 项目A（机器人项目）使用
  - 项目B（自动化系统）使用
  - 项目C（测试设备）使用
  ❌ 旧设计：需要创建重复产品
  ✅ 新设计：一个产品，多次引用

场景3：系列产品
  产品系列（不同规格的螺栓）
  - 多个项目共用产品库
  - 每个项目选择所需规格
  ❌ 旧设计：产品归属混乱
  ✅ 新设计：清晰的多对多关系
```

## ✅ 新的架构设计

### 数据库结构

#### 1. products表（保持不变）
```sql
CREATE TABLE products (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  project_id TEXT, -- 保留以保持向后兼容，但不再使用
  ...
);
```

#### 2. products_projects关联表（新增）
```sql
CREATE TABLE products_projects (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  added_by UUID REFERENCES auth.users(id),
  added_at TIMESTAMPTZ DEFAULT NOW(),
  notes TEXT,
  UNIQUE(product_id, project_id) -- 防止重复关联
);

-- 性能优化索引
CREATE INDEX idx_products_projects_product_id ON products_projects(product_id);
CREATE INDEX idx_products_projects_project_id ON products_projects(project_id);
```

### 关系图
```
products (产品表)
    ↓ many
products_projects (关联表)
    ↓ many
projects (项目表)

一个产品 ←→ 多个项目
一个项目 ←→ 多个产品
```

## 🔧 实施的更改

### 1. 数据库迁移
**文件**: `supabase/migrations/012_fix_product_project_relationship.sql`

**功能**:
- ✅ 创建`products_projects`关联表
- ✅ 添加唯一约束防止重复
- ✅ 创建性能索引
- ✅ 迁移现有数据（将旧的project_id迁移到新表）
- ✅ 创建辅助函数
  - `get_product_projects(product_id)` - 获取产品的所有项目
  - `get_project_products(project_id)` - 获取项目的所有产品
  - `is_product_in_project(product_id, project_id)` - 检查关联

### 2. API端点更新

#### 新增：`/api/products-projects`
```typescript
// POST - 添加产品到项目
POST /api/products-projects
Body: { product_id, project_id, notes }
Response: 201 Created | 409 Conflict (已存在)

// DELETE - 从项目移除产品
DELETE /api/products-projects?product_id=xxx&project_id=xxx
Response: 200 OK
```

#### 更新：`/api/products`
```typescript
// GET /api/products?project_id=xxx
// 现在通过products_projects表查询
1. 查询 products_projects 获取产品ID列表
2. 使用 IN 查询获取产品详情
```

### 3. 前端组件更新

#### ProductImportDialog
```typescript
// 导入产品（添加关联）
const handleImport = async () => {
  await fetch('/api/products-projects', {
    method: 'POST',
    body: JSON.stringify({ product_id, project_id })
  });
};
```

#### ProductsTab
```typescript
// 从项目移除产品（删除关联）
const handleDelete = async (productId) => {
  await fetch(
    `/api/products-projects?product_id=${productId}&project_id=${projectId}`,
    { method: 'DELETE' }
  );
};
```

#### ProductForm
```typescript
// 创建产品时自动关联项目
if (defaultProjectId) {
  await fetch('/api/products-projects', {
    method: 'POST',
    body: JSON.stringify({ 
      product_id: newProduct.id,
      project_id: defaultProjectId 
    })
  });
}
```

## 📊 数据操作对比

### 添加产品到项目

**旧方式**:
```sql
-- 更新产品，设置project_id（覆盖原有关联）
UPDATE products 
SET project_id = 'project-2' 
WHERE id = 'product-1';
-- ❌ 产品从项目1移到项目2，丢失项目1的关联
```

**新方式**:
```sql
-- 创建新的关联（不影响现有关联）
INSERT INTO products_projects (product_id, project_id)
VALUES ('product-1', 'project-2');
-- ✅ 产品同时属于项目1和项目2
```

### 查询项目的产品

**旧方式**:
```sql
SELECT * FROM products WHERE project_id = 'project-1';
```

**新方式**:
```sql
SELECT p.* 
FROM products p
INNER JOIN products_projects pp ON p.id = pp.product_id
WHERE pp.project_id = 'project-1';
```

### 查询产品的项目

**旧方式**:
```sql
-- 只能查询到一个项目
SELECT * FROM projects WHERE id = (
  SELECT project_id FROM products WHERE id = 'product-1'
);
```

**新方式**:
```sql
-- 可以查询到所有相关项目
SELECT proj.* 
FROM projects proj
INNER JOIN products_projects pp ON proj.id = pp.project_id
WHERE pp.product_id = 'product-1';
```

## 🎯 使用场景

### 场景1：标准产品库
```
1. 创建通用产品（不关联项目）
   - 产品A：标准螺丝
   - 产品B：标准电线
   - 产品C：标准开关

2. 项目1导入产品A和B
   products_projects:
   - (product-A, project-1)
   - (product-B, project-1)

3. 项目2导入产品A和C
   products_projects:
   - (product-A, project-2)
   - (product-C, project-2)

结果：产品A同时属于项目1和项目2 ✅
```

### 场景2：产品移动
```
旧设计：移动产品 = 覆盖project_id
  产品从项目1 → 项目2
  项目1失去该产品 ❌

新设计：添加关联
  产品关联到项目2
  项目1仍然保留该产品 ✅
  
如需移除，显式调用DELETE
```

### 场景3：RFQ创建
```
1. 创建RFQ，选择项目A
2. 点击"Select from Library"
3. 显示项目A关联的所有产品
4. 产品可能同时属于其他项目
5. 不影响RFQ创建流程 ✅
```

## 🔄 迁移策略

### 数据迁移
```sql
-- 自动执行（在migration中）
INSERT INTO products_projects (product_id, project_id, added_at)
SELECT id, project_id, created_at
FROM products
WHERE project_id IS NOT NULL
ON CONFLICT DO NOTHING;
```

### 向后兼容
- ✅ 保留`products.project_id`字段
- ✅ 旧代码仍然可以运行（但应该迁移）
- ✅ 新功能使用`products_projects`表
- 📝 未来版本可以完全移除`project_id`字段

## ⚠️ 注意事项

### 1. 唯一约束
```sql
UNIQUE(product_id, project_id)
```
- 防止同一产品重复添加到同一项目
- API返回409状态码（Conflict）
- 前端可以忽略409错误

### 2. 级联删除
```sql
ON DELETE CASCADE
```
- 删除产品 → 自动删除所有关联
- 删除项目 → 自动删除所有关联
- 产品本身不会被删除

### 3. 性能优化
```sql
-- 索引已创建
CREATE INDEX idx_products_projects_product_id;
CREATE INDEX idx_products_projects_project_id;
```
- 快速查询项目的产品
- 快速查询产品的项目
- 支持大规模数据

## 📋 API使用示例

### 添加产品到项目
```javascript
const response = await fetch('/api/products-projects', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    product_id: 'prod-123',
    project_id: 'proj-456',
    notes: 'Required for module A'
  })
});

// 成功: 201 Created
// 已存在: 409 Conflict
// 错误: 400/500
```

### 从项目移除产品
```javascript
const response = await fetch(
  `/api/products-projects?product_id=prod-123&project_id=proj-456`,
  { method: 'DELETE' }
);

// 成功: 200 OK
```

### 查询项目产品
```javascript
const response = await fetch('/api/products?project_id=proj-456');
const products = await response.json();
// 返回该项目关联的所有产品
```

## 🎨 UI更新

### 产品导入对话框
```
Before:
  ℹ️ Products already linked to this project are not shown.
     You can move products from other projects.
     
After:
  ℹ️ Products already linked to this project are not shown.
     A product can belong to multiple projects simultaneously.
```

### 产品列表
```
Before:
  [Delete] - 删除产品（永久）
  
After:
  [Remove from Project] - 从项目移除（不删除产品）
```

## 📊 辅助函数

### 获取产品的所有项目
```sql
SELECT public.get_product_projects('product-id');
-- 返回: ['proj-1', 'proj-2', 'proj-3']
```

### 获取项目的所有产品
```sql
SELECT public.get_project_products('project-id');
-- 返回: ['prod-1', 'prod-2', 'prod-3']
```

### 检查产品是否在项目中
```sql
SELECT public.is_product_in_project('product-id', 'project-id');
-- 返回: true/false
```

## 🚀 未来增强

### 1. 产品角色/用途
```sql
ALTER TABLE products_projects
ADD COLUMN role TEXT; -- 'main', 'backup', 'optional'
```

### 2. 数量追踪
```sql
ALTER TABLE products_projects
ADD COLUMN quantity INTEGER DEFAULT 1;
```

### 3. 项目特定定价
```sql
ALTER TABLE products_projects
ADD COLUMN project_price DECIMAL,
ADD COLUMN project_currency TEXT;
```

### 4. 状态追踪
```sql
ALTER TABLE products_projects
ADD COLUMN status TEXT DEFAULT 'active'; -- 'active', 'discontinued', 'replaced'
```

## ✅ 测试清单

- [ ] 运行数据库迁移
- [ ] 创建新产品并关联项目
- [ ] 从产品库导入产品到项目
- [ ] 同一产品导入多个项目
- [ ] 从项目移除产品（产品仍存在）
- [ ] 创建RFQ选择产品（多项目产品正常显示）
- [ ] 查看产品详情（显示所有关联项目）
- [ ] 删除产品（所有关联自动删除）
- [ ] 删除项目（项目关联删除，产品保留）

## 📚 相关文档

- [数据库迁移](../supabase/migrations/012_fix_product_project_relationship.sql)
- [产品API](../app/api/products/route.ts)
- [关联API](../app/api/products-projects/route.ts)
- [产品导入对话框](../components/project/product-import-dialog.tsx)

---

**架构改进完成！** 产品和项目现在是正确的多对多关系。🎉
