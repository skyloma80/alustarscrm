# 产品表单上传功能修复

## 🐛 错误信息

```
POST http://127.0.0.1:54321/storage/v1/object/products/products/4vsam3zr9l-1764684747070.png 400 (Bad Request)
Error uploading images: StorageApiError: Bucket not found
```

## 🔍 问题分析

### 1. 路径重复
```
products/products/...
        ↑ 重复
```

### 2. Bucket 不存在
`products` 桶已经被弃用，现在统一使用 `documents` 桶。

### 3. 新建产品时没有产品 ID
- `product-form.tsx` 用于新建产品页面
- 新建时还没有产品 ID
- 无法调用 `uploadFileWithHierarchy({ scope: 'product', refId: productId })`

---

## ✅ 解决方案

### 方案：禁用新建模式下的上传功能

在新建产品时，隐藏上传功能，显示提示信息。产品创建后在编辑页面上传。

---

## 🔧 修改内容

### 文件位置
`components/forms/product-form.tsx`

### 修改 1：添加 productId 参数

```typescript
interface ProductFormProps {
  supplierId?: string
  defaultSupplierId?: string
  defaultProjectId?: string
  productId?: string  // 产品 ID（编辑模式）
  categories: Category[]
  units: Unit[]
}

export function ProductForm({ 
  supplierId, 
  defaultSupplierId, 
  defaultProjectId, 
  productId,  // 新增
  categories, 
  units 
}: ProductFormProps) {
```

**说明**：
- `productId` 存在 = 编辑模式，可以上传
- `productId` 不存在 = 新建模式，禁用上传

---

### 修改 2：条件渲染上传区域

```tsx
<Card>
  <CardHeader>
    <CardTitle>图片与文档</CardTitle>
    <CardDescription>
      {productId 
        ? '上传产品图片和相关文档' 
        : '请先保存产品，然后在编辑页面上传图片和文档'
      }
    </CardDescription>
  </CardHeader>
  <CardContent className="space-y-6">
    {!productId ? (
      // 新建模式：显示提示
      <div className="text-center py-8 text-muted-foreground">
        <Upload className="h-12 w-12 mx-auto mb-4 opacity-50" />
        <p className="text-sm">产品创建后可上传图片和文档</p>
        <p className="text-xs mt-2">保存产品后，系统会自动跳转到编辑页面</p>
      </div>
    ) : (
      // 编辑模式：显示上传功能
      <>
        {/* Product Images */}
        <div className="space-y-3">
          <Label>Product Images</Label>
          {/* 上传控件 */}
        </div>

        {/* Documents */}
        <div className="space-y-3">
          <Label>Documents</Label>
          {/* 上传控件 */}
        </div>
      </>
    )}
  </CardContent>
</Card>
```

---

### 修改 3：添加导入

```typescript
import { 
  Card, 
  CardContent, 
  CardDescription,  // 新增
  CardHeader, 
  CardTitle 
} from "@/components/ui/card"
```

---

## 📊 用户流程

### 新建产品流程

```
用户访问 /products/new
  ↓
填写产品信息
  ↓
看到 "图片与文档" 卡片
  ↓
显示提示: "产品创建后可上传图片和文档"
  ↓
点击 "保存产品"
  ↓
产品创建成功
  ↓
自动跳转到 /products/[id]/edit
  ↓
现在可以上传图片和文档 ✅
```

### 编辑产品流程

```
用户访问 /products/[id]/edit
  ↓
productId 存在
  ↓
"图片与文档" 卡片显示上传功能
  ↓
点击 "Upload Images" 或 "Upload Documents"
  ↓
调用 uploadFileWithHierarchy({
  scope: 'product',
  refId: productId,  ← 有效的 ID
  category: 'photo' / 'specification'
})
  ↓
上传到正确的路径:
AIS/Project/products/ProductName/photo/image.jpg ✅
```

---

## 🎯 效果对比

### 修改前（新建产品）

```
┌─────────────────────────────────┐
│ 新建产品                         │
├─────────────────────────────────┤
│ [基本信息表单]                   │
│                                 │
│ 图片与文档                       │
│ ┌─────────────────────────────┐ │
│ │ [Upload Images] 按钮         │ │ ← 点击会报错
│ │ [Upload Documents] 按钮      │ │ ← 点击会报错
│ └─────────────────────────────┘ │
└─────────────────────────────────┘
```

### 修改后（新建产品）

```
┌─────────────────────────────────┐
│ 新建产品                         │
├─────────────────────────────────┤
│ [基本信息表单]                   │
│                                 │
│ 图片与文档                       │
│ 请先保存产品，然后在编辑页面...   │
│ ┌─────────────────────────────┐ │
│ │      📤                      │ │
│ │ 产品创建后可上传图片和文档    │ │ ← 提示信息
│ │ 保存产品后，系统会自动跳转... │ │
│ └─────────────────────────────┘ │
└─────────────────────────────────┘
```

### 编辑产品（不变）

```
┌─────────────────────────────────┐
│ 编辑产品                         │
├─────────────────────────────────┤
│ [基本信息表单]                   │
│                                 │
│ 图片与文档                       │
│ 上传产品图片和相关文档            │
│ ┌─────────────────────────────┐ │
│ │ [Upload Images] 按钮         │ │ ← 正常工作
│ │ [Upload Documents] 按钮      │ │ ← 正常工作
│ └─────────────────────────────┘ │
└─────────────────────────────────┘
```

---

## 🧪 测试场景

### 测试 1：新建产品

```
操作:
1. 访问 /products/new
2. 滚动到 "图片与文档" 卡片

预期:
✅ 显示提示图标和文字
✅ 没有上传按钮
✅ 提示：产品创建后可上传图片和文档
```

### 测试 2：创建并跳转

```
操作:
1. 在新建页面填写产品信息
2. 点击 "保存产品"

预期:
✅ 产品创建成功
✅ 自动跳转到编辑页面
✅ 编辑页面可以上传图片
```

### 测试 3：编辑产品

```
操作:
1. 访问 /products/[id]/edit
2. 滚动到 "图片与文档" 卡片

预期:
✅ 显示上传按钮
✅ 点击上传图片
✅ 调用统一 API (uploadFileWithHierarchy)
✅ 上传成功
```

---

## ⚠️ 注意事项

### 1. 编辑页面配置

确保编辑页面传递 `productId` 参数：

```tsx
// app/products/[id]/edit/page.tsx
<ProductForm
  productId={params.id}  // ← 必须传递
  categories={categories || []}
  units={units || []}
/>
```

### 2. 新建页面配置

新建页面不传 `productId`：

```tsx
// app/products/new/page.tsx
<ProductForm
  categories={categories || []}
  units={units || []}
  defaultSupplierId={params.supplier_id}
  defaultProjectId={params.project_id}
  // 不传 productId
/>
```

### 3. 产品创建后跳转

确保产品创建成功后跳转到编辑页面：

```typescript
// handleSubmit 中
const { data, error } = await supabase
  .from("products")
  .insert(productData)
  .select()
  .single()

if (data) {
  toast({ title: "产品创建成功" })
  router.push(`/products/${data.id}/edit`)  // ← 跳转到编辑页面
}
```

---

## 🔄 相关修改

这个修复与以下修改配套：

1. **产品编辑页面** (`app/products/[id]/edit/page.tsx`)
   - 已修改为使用 `uploadFileWithHierarchy` API
   - 使用 `documents` 桶
   - 路径格式：`AIS/Project/products/ProductName/photo/...`

2. **文件路径生成** (`lib/utils/file-paths.ts`)
   - 修复了 `photo` → `photo` (不是 `photos`)
   - 添加了详细的调试日志
   - 支持 `specification` category

---

## 💡 后续优化

### 1. 临时上传支持（可选）

如果需要在新建时支持上传，可以实现临时存储：

```typescript
// 新建模式下上传到临时位置
const tempPath = `temp/${userId}/${tempId}/image.jpg`

// 产品创建后，移动文件到正确位置
await moveFiles(tempPath, finalPath)
```

### 2. 草稿功能（可选）

支持产品草稿，创建时自动生成临时 ID：

```typescript
// 创建草稿
const draft = await createProductDraft()
// draft.id 可用于上传
```

---

## 📋 修改文件清单

- ✅ `components/forms/product-form.tsx`
  - 添加 `productId` 参数
  - 条件渲染上传区域
  - 添加 `CardDescription` 导入
  - 中文化标题和提示

---

**修复时间**: 2024-12-02  
**版本**: v5.4.0  
**状态**: ✅ 已修复
