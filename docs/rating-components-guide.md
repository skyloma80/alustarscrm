# 评分组件使用指南

## 组件概览

系统提供了两个评分相关的组件：

| 组件 | 用途 | 文件 | 交互 |
|------|------|------|------|
| `StarRating` | 只读显示 | `components/ui/star-rating.tsx` | ❌ |
| `RatingInput` | 交互选择 | `components/ui/rating-input.tsx` | ✅ |

## 1. StarRating（只读显示）

### 用途
用于**显示**评分，不可编辑。

### 特性
- ⭐ 支持半星显示（如 4.5星）
- 🎨 黄色填充星星
- 📏 自适应最大评分值
- 🔢 自动归一化（支持0-10转换为0-5）

### 使用示例

```tsx
import { StarRating } from "@/components/ui/star-rating"

// 基础使用
<StarRating rating={4} />

// 半星评分
<StarRating rating={4.5} />

// 自定义最大值
<StarRating rating={8} maxRating={10} />

// 添加样式
<StarRating 
  rating={3.5} 
  className="gap-1" 
/>
```

### Props

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `rating` | `number` | 必填 | 当前评分 |
| `maxRating` | `number` | `5` | 最大评分 |
| `className` | `string` | - | 自定义样式 |

### 使用场景

1. **列表页显示**
```tsx
// Suppliers 列表
<TableCell>
  <StarRating rating={supplier.rating} />
</TableCell>
```

2. **详情页显示**
```tsx
// Supplier 详情页
<div className="flex items-center gap-2">
  <StarRating rating={rating} />
  <span className="text-sm text-muted-foreground">
    {rating.toFixed(1)} (12 Reviews)
  </span>
</div>
```

## 2. RatingInput（交互选择）

### 用途
用于**选择**评分，可点击交互。

### 特性
- 🖱️ 点击星星设置评分
- 👆 鼠标悬停预览
- 🔄 支持重置（点击已选星星）
- 📊 可选显示数值
- 🔒 支持禁用状态
- 📏 三种尺寸（sm/md/lg）

### 使用示例

```tsx
import { RatingInput } from "@/components/ui/rating-input"

// 基础使用
<RatingInput
  value={rating}
  onChange={(rating) => setRating(rating)}
/>

// 显示数值
<RatingInput
  value={rating}
  onChange={(rating) => setRating(rating)}
  showValue
/>

// 大尺寸
<RatingInput
  value={rating}
  onChange={(rating) => setRating(rating)}
  size="lg"
/>

// 禁用状态
<RatingInput
  value={rating}
  onChange={(rating) => setRating(rating)}
  disabled
/>

// 自定义最大值
<RatingInput
  value={rating}
  onChange={(rating) => setRating(rating)}
  maxRating={10}
/>
```

### Props

| 属性 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `value` | `number` | 必填 | 当前评分 |
| `onChange` | `(rating: number) => void` | 必填 | 评分变化回调 |
| `maxRating` | `number` | `5` | 最大评分 |
| `size` | `"sm" \| "md" \| "lg"` | `"md"` | 尺寸 |
| `disabled` | `boolean` | `false` | 是否禁用 |
| `showValue` | `boolean` | `false` | 是否显示数值 |
| `className` | `string` | - | 自定义样式 |

### 使用场景

1. **新建表单**
```tsx
// Customers/Suppliers 新建页
<div className="space-y-2">
  <Label htmlFor="rating">Rating</Label>
  <RatingInput
    value={formData.rating}
    onChange={(rating) => handleChange("rating", rating)}
    showValue
  />
  <p className="text-xs text-muted-foreground">
    Click stars to rate this customer (0-5)
  </p>
</div>
```

2. **编辑表单**
```tsx
// 编辑页
<RatingInput
  value={customer.rating}
  onChange={(rating) => updateRating(rating)}
  size="lg"
  showValue
/>
```

3. **评价功能**
```tsx
// 用户评价
<div>
  <h3>Rate this supplier</h3>
  <RatingInput
    value={userRating}
    onChange={setUserRating}
    size="lg"
    showValue
  />
  <Button onClick={submitRating}>Submit Rating</Button>
</div>
```

## 对比

| 场景 | 使用组件 | 原因 |
|------|---------|------|
| 列表页展示评分 | `StarRating` | 只读，更简洁 |
| 详情页显示评分 | `StarRating` | 只读，带数值说明 |
| 新建/编辑表单 | `RatingInput` | 需要用户输入 |
| 用户评价功能 | `RatingInput` | 需要交互 |
| 统计图表 | `StarRating` | 只读展示 |

## 视觉效果

### StarRating（只读）
```
⭐⭐⭐⭐⭐  (5星)
⭐⭐⭐⭐☆  (4星)
⭐⭐⭐◐☆  (3.5星，带半星)
⭐⭐☆☆☆  (2星)
☆☆☆☆☆  (0星)
```

### RatingInput（交互）
```
未悬停: ☆☆☆☆☆ 0/5

悬停第3个: ⭐⭐⭐☆☆ (预览)

点击第3个: ⭐⭐⭐☆☆ 3/5 (已选择)
```

## 交互行为

### RatingInput 交互

1. **鼠标悬停**
   - 显示预览效果
   - 悬停的星星及之前的星星会高亮

2. **点击星星**
   - 设置评分
   - 触发 `onChange` 回调
   - 更新显示

3. **点击已选星星**
   - 不会取消评分
   - 如需取消，点击第0个星星区域

4. **离开组件**
   - 预览效果消失
   - 恢复实际评分显示

## 样式定制

### 修改星星颜色

```tsx
// StarRating - 修改源文件
className="h-4 w-4 text-yellow-400 fill-current"
// 改为
className="h-4 w-4 text-blue-400 fill-current"

// RatingInput - 修改源文件
fill-yellow-400 text-yellow-400
// 改为
fill-blue-400 text-blue-400
```

### 修改尺寸

```tsx
// RatingInput 支持3种尺寸
<RatingInput size="sm" />  // 小 (16px)
<RatingInput size="md" />  // 中 (20px) - 默认
<RatingInput size="lg" />  // 大 (24px)

// StarRating 通过 className 调整
<StarRating className="scale-125" />
```

## 数据存储

### 数据库字段

```sql
-- customers 表
rating INTEGER DEFAULT 0

-- suppliers 表
rating INTEGER DEFAULT 0

-- 存储范围：0-5
-- 0 = 未评分
-- 1-5 = 评分值
```

### 表单数据

```typescript
const [formData, setFormData] = useState({
  rating: 0,  // 初始值为0
  // ... 其他字段
})

// 更新评分
handleChange("rating", newRating)

// 提交表单
await supabase.from("customers").insert({
  ...formData,
  rating: formData.rating
})
```

## 完整示例

### Customers 新建表单

```tsx
import { useState } from "react"
import { RatingInput } from "@/components/ui/rating-input"
import { Label } from "@/components/ui/label"

export default function NewCustomerPage() {
  const [formData, setFormData] = useState({
    name: "",
    rating: 0,
  })

  return (
    <form>
      {/* 其他字段... */}
      
      <div className="space-y-2">
        <Label htmlFor="rating">Rating</Label>
        <RatingInput
          value={formData.rating}
          onChange={(rating) => 
            setFormData(prev => ({ ...prev, rating }))
          }
          showValue
        />
        <p className="text-xs text-muted-foreground">
          Click stars to rate this customer (0-5)
        </p>
      </div>

      <Button type="submit">Create Customer</Button>
    </form>
  )
}
```

### Suppliers 列表页

```tsx
import { StarRating } from "@/components/ui/star-rating"

export default function SuppliersPage() {
  return (
    <Table>
      <TableBody>
        {suppliers.map((supplier) => (
          <TableRow key={supplier.id}>
            <TableCell>{supplier.name}</TableCell>
            <TableCell>
              {supplier.rating !== null ? (
                <StarRating rating={supplier.rating} />
              ) : (
                <span className="text-muted-foreground">-</span>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
```

## 常见问题

### Q: 为什么有两个评分组件？
A: `StarRating` 用于只读显示（列表、详情），`RatingInput` 用于交互输入（表单、评价）。

### Q: 可以显示小数评分吗？
A: `StarRating` 支持小数（半星），但 `RatingInput` 只支持整数点击。

### Q: 如何实现平均评分？
A: 使用 `StarRating` 显示平均值，支持小数和半星。

### Q: 能否自定义最大评分？
A: 可以。两个组件都支持 `maxRating` 属性。

### Q: 如何重置评分为0？
A: 在表单中手动设置 `onChange(0)` 或添加"清除"按钮。

## 未来改进

- [ ] 支持半星点击（RatingInput）
- [ ] 添加评分标签（如"优秀"、"良好"）
- [ ] 支持评分分布显示
- [ ] 添加评分动画效果
- [ ] 支持只读状态的 RatingInput
- [ ] 评分历史记录

## 相关文件

- `components/ui/star-rating.tsx` - 只读显示组件
- `components/ui/rating-input.tsx` - 交互输入组件
- `app/customers/new/page.tsx` - 使用示例
- `app/suppliers/new/page.tsx` - 使用示例
- `app/suppliers/page.tsx` - 列表显示示例
