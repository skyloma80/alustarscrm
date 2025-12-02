# 新建产品页面添加返回按钮

## 📌 问题
`/products/new` 页面缺少返回按钮，与其他页面不一致。

## ✅ 修复内容

### 文件位置
`app/products/new/page.tsx`

### 添加导入
```typescript
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
```

### 添加返回按钮
```tsx
<Link href="/products">
  <Button variant="ghost" size="sm" className="mb-4">
    <ArrowLeft className="h-4 w-4 mr-2" />
    返回产品列表
  </Button>
</Link>
```

### 改进文本
- `Create New Product` → `新建产品`
- `For project:` → `关联项目:`
- `For supplier:` → `关联供应商:`

## 🎯 效果

用户现在可以：
- ✅ 点击返回按钮回到产品列表
- ✅ 与编辑页面保持一致的用户体验
- ✅ 更好的导航体验

---

**修复时间**: 2024-12-02  
**版本**: v5.3.1  
**状态**: ✅ 已修复
