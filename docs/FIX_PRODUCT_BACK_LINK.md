# 修复产品返回链接

## 🐛 问题描述

**现象**：
从项目页面创建产品时，点击"返回产品列表"按钮跳转到了 `/products`，但正确的应该是返回到项目页面的 products tab。

**错误行为**：
```
项目页面 > Products Tab > 创建产品
                              ↓
                          点击返回
                              ↓
                      跳转到 /products ❌
                  （全局产品列表，不对）
```

**期望行为**：
```
项目页面 > Products Tab > 创建产品
                              ↓
                          点击返回
                              ↓
          跳转到 /projects/{id}?tab=products ✅
              （返回项目的 products tab）
```

---

## 🔧 解决方案

### 根据上下文动态返回

根据 URL 参数 `project_id` 决定返回链接：

```typescript
// 有项目上下文 → 返回项目页面
const backLink = params.project_id 
  ? `/projects/${params.project_id}?tab=products`
  : '/products'

// 按钮文字也相应改变
const backText = params.project_id
  ? 'Back to Project'
  : 'Back to Products'
```

---

## 📋 修改内容

### 文件位置
`app/products/new/page.tsx`

### 修改前

```tsx
<div className="mb-6">
  <Link href="/products">  {/* ❌ 硬编码 */}
    <Button variant="ghost" size="sm" className="mb-4">
      <ArrowLeft className="h-4 w-4 mr-2" />
      Back to Products
    </Button>
  </Link>
```

### 修改后

```tsx
// 根据上下文决定返回链接
const backLink = params.project_id 
  ? `/projects/${params.project_id}?tab=products`
  : '/products'

const backText = params.project_id
  ? 'Back to Project'
  : 'Back to Products'

// ...

<div className="mb-6">
  <Link href={backLink}>  {/* ✅ 动态链接 */}
    <Button variant="ghost" size="sm" className="mb-4">
      <ArrowLeft className="h-4 w-4 mr-2" />
      {backText}  {/* ✅ 动态文字 */}
    </Button>
  </Link>
```

---

## 🎯 使用场景

### 场景 1：从项目创建产品

**URL**：
```
/products/new?project_id=proj-123
```

**返回链接**：
```
/projects/proj-123?tab=products
```

**按钮文字**：
```
← Back to Project
```

---

### 场景 2：从全局产品列表创建

**URL**：
```
/products/new
```

**返回链接**：
```
/products
```

**按钮文字**：
```
← Back to Products
```

---

### 场景 3：从供应商页面创建（未来可能）

**URL**：
```
/products/new?supplier_id=sup-456
```

**当前返回链接**：
```
/products
```

**可扩展为**：
```typescript
const backLink = params.project_id 
  ? `/projects/${params.project_id}?tab=products`
  : params.supplier_id
  ? `/suppliers/${params.supplier_id}?tab=products`
  : '/products'
```

---

## 🔄 完整用户流程

### 从项目创建产品

```
1. 用户在项目详情页
   URL: /projects/proj-123

2. 切换到 Products Tab
   URL: /projects/proj-123?tab=products

3. 点击"创建产品"按钮
   跳转到: /products/new?project_id=proj-123

4. 填写产品信息

5. 点击"返回"按钮
   跳转到: /projects/proj-123?tab=products ✅

6. 或点击"保存"按钮
   产品创建成功
   跳转到: /projects/proj-123?tab=products ✅
```

**结果**：用户始终停留在项目的上下文中 ✅

---

### 从全局列表创建产品

```
1. 用户在全局产品列表
   URL: /products

2. 点击"创建产品"按钮
   跳转到: /products/new

3. 填写产品信息

4. 点击"返回"按钮
   跳转到: /products ✅

5. 或点击"保存"按钮
   产品创建成功
   跳转到: /products/{new-id} ✅
```

**结果**：用户停留在全局产品的上下文中 ✅

---

## 💡 设计原则

### 1. 上下文保持

```
用户从哪里来，就应该回到哪里
不要打断用户的工作流程
```

### 2. 预期行为

```
用户期望：
- 从项目创建 → 返回项目
- 从列表创建 → 返回列表
```

### 3. URL 参数传递上下文

```
通过 URL 参数传递上下文信息：
- ?project_id=xxx  → 项目上下文
- ?supplier_id=xxx → 供应商上下文
- 无参数           → 全局上下文
```

---

## 🧪 测试清单

### 测试 1：从项目创建

```
操作:
1. 打开项目详情页
2. 切换到 Products tab
3. 点击"创建产品"
4. 点击"返回"按钮

预期:
✅ 返回到项目的 Products tab
✅ URL 包含 ?tab=products
✅ 按钮文字显示 "Back to Project"
```

### 测试 2：从全局列表创建

```
操作:
1. 打开全局产品列表 (/products)
2. 点击"创建产品"
3. 点击"返回"按钮

预期:
✅ 返回到全局产品列表
✅ URL 是 /products
✅ 按钮文字显示 "Back to Products"
```

### 测试 3：保存后跳转（项目上下文）

```
操作:
1. 从项目创建产品
2. 填写信息并保存

预期:
✅ 返回到项目的 Products tab
✅ 新产品显示在列表中
```

### 测试 4：保存后跳转（全局上下文）

```
操作:
1. 从全局列表创建产品
2. 填写信息并保存

预期:
✅ 跳转到产品详情页 (/products/{id})
```

---

## 🔗 相关代码

### 产品表单跳转逻辑

**文件**：`components/forms/product-form.tsx`

```typescript
// 产品创建成功后的跳转
if (defaultProjectId) {
  // 从项目创建 → 返回项目
  router.push(`/projects/${defaultProjectId}?tab=products`)
} else if (supplierId) {
  // 从供应商创建 → 返回供应商
  router.push(`/suppliers/${supplierId}?tab=products`)
} else {
  // 从全局创建 → 跳转到产品详情
  router.push(`/products/${data.id}`)
}
```

**说明**：
- ✅ 已正确实现上下文感知跳转
- ✅ 与返回按钮逻辑一致

---

## 📊 URL 参数设计

### 创建产品时传递参数

```typescript
// 从项目页面
<Link href={`/products/new?project_id=${project.id}`}>
  Create Product
</Link>

// 从供应商页面
<Link href={`/products/new?supplier_id=${supplier.id}`}>
  Create Product
</Link>
```

### 参数用途

| 参数 | 用途 | 返回链接 |
|------|------|----------|
| `project_id` | 关联项目 | `/projects/{id}?tab=products` |
| `supplier_id` | 关联供应商 | `/suppliers/{id}?tab=products` |
| 无参数 | 全局创建 | `/products` |

---

## 🎨 用户体验

### 修改前（❌ 不佳）

```
用户思维：
"我在项目 A 中创建产品..."
"咦？怎么跳到全局产品列表了？"
"我的项目在哪？"
"要重新找到项目 A..."
```

**问题**：
- 打断工作流程
- 增加认知负担
- 需要额外导航

---

### 修改后（✅ 良好）

```
用户思维：
"我在项目 A 中创建产品..."
"保存！"
"很好，返回项目 A，产品已添加！"
"继续处理项目 A 的其他事情..."
```

**优势**：
- 流程流畅
- 上下文清晰
- 减少导航步骤

---

## 🚀 未来扩展

### 1. 从其他页面创建产品

```typescript
const backLink = params.project_id 
  ? `/projects/${params.project_id}?tab=products`
  : params.supplier_id
  ? `/suppliers/${params.supplier_id}?tab=products`
  : params.rfq_id
  ? `/rfqs/${params.rfq_id}`
  : '/products'
```

### 2. 面包屑导航

可以添加完整的面包屑：

```tsx
<Breadcrumb>
  <BreadcrumbItem href="/projects">Projects</BreadcrumbItem>
  <BreadcrumbItem href={`/projects/${projectId}`}>
    {projectName}
  </BreadcrumbItem>
  <BreadcrumbItem>Products</BreadcrumbItem>
  <BreadcrumbItem active>Create</BreadcrumbItem>
</Breadcrumb>
```

### 3. 取消确认

如果用户填写了表单但未保存：

```tsx
const handleBack = () => {
  if (hasUnsavedChanges) {
    if (confirm('You have unsaved changes. Are you sure?')) {
      router.push(backLink)
    }
  } else {
    router.push(backLink)
  }
}
```

---

## ✅ 总结

### 问题
- 返回链接硬编码为 `/products`
- 不考虑创建上下文

### 解决
- 根据 `project_id` 参数动态生成返回链接
- 项目上下文 → 返回项目 Products tab
- 全局上下文 → 返回全局产品列表

### 效果
- ✅ 上下文保持
- ✅ 用户体验提升
- ✅ 工作流程流畅

---

**修复时间**: 2024-12-02  
**版本**: v6.3.0  
**状态**: ✅ 已修复
