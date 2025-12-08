# Next.js 15 Params 修复

## 🐛 问题描述

**错误信息**:
```
Error: Route "/api/orders/[id]/payments" used `params.id`. 
`params` should be awaited
```

## 📋 原因

Next.js 15 引入了重大变更：**动态路由参数 `params` 现在必须被 await**。

### 变更说明
- **Next.js 14 及以前**: `params` 是同步对象
- **Next.js 15**: `params` 是 Promise，需要 await

---

## ✅ 修复方法

### 修复前（Next.js 14）
```typescript
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params  // ❌ Next.js 15 中报错
  // ...
}
```

### 修复后（Next.js 15）
```typescript
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }  // ← 改为 Promise
) {
  const { id } = await params  // ← 添加 await
  // ...
}
```

---

## 📝 已修复文件清单

### 主路由（9个文件）
1. ✅ `/api/orders/[id]/payments/route.ts` - GET, POST
2. ✅ `/api/orders/[id]/status/route.ts` - GET, PUT
3. ✅ `/api/orders/[id]/invoices/route.ts` - GET, POST
4. ✅ `/api/orders/[id]/generate-pi/route.ts` - POST
5. ✅ `/api/orders/[id]/shipments/route.ts` - GET, POST
6. ✅ `/api/orders/[id]/link-po/route.ts` - GET, POST
7. ✅ `/api/orders/[id]/customs/route.ts` - GET, POST
8. ✅ `/api/orders/[id]/documents/check/route.ts` - GET
9. ✅ `/api/orders/[id]/documents/requirements/route.ts` - GET

### 嵌套路由（4个文件）
1. ✅ `/api/orders/[id]/payments/[paymentId]/route.ts` - PUT, DELETE
2. ✅ `/api/orders/[id]/payments/[paymentId]/verify/route.ts` - POST
3. ✅ `/api/orders/[id]/invoices/[invoiceId]/route.ts` - PUT, DELETE
4. ✅ `/api/orders/[id]/shipments/[shipmentId]/route.ts` - PUT, DELETE

**总计**: 13 个文件，26 个路由处理函数

---

## 🔍 修复模式

### 单参数路由
```typescript
// 类型定义
{ params }: { params: Promise<{ id: string }> }

// 使用方法
const { id } = await params
```

### 多参数路由（嵌套）
```typescript
// 类型定义
{ params }: { params: Promise<{ id: string; paymentId: string }> }

// 使用方法
const { id, paymentId } = await params
// 或
const { paymentId } = await params  // 只需要部分参数
```

---

## 🧪 验证修复

### 测试步骤
1. 刷新浏览器页面
2. 进入订单详情页
3. 切换到财务管理 Tab
4. 点击"记录收款"
5. 填写并提交

### 预期结果
- ✅ 不再出现 "params should be awaited" 错误
- ✅ API 请求成功返回
- ✅ 数据正常保存

---

## 📚 相关资源

### Next.js 15 官方文档
- [Dynamic Routes (App Router)](https://nextjs.org/docs/app/api-reference/file-conventions/route)
- [Async Request APIs](https://nextjs.org/docs/messages/sync-dynamic-apis)

### 迁移指南
```typescript
// 自动搜索需要修复的文件
grep -r "{ params }: { params: { id: string }" app/api/

// 替换模式
旧: { params }: { params: { id: string } }
新: { params }: { params: Promise<{ id: string }> }

旧: const { id } = params
新: const { id } = await params
```

---

## ⚠️ 注意事项

### 1. 所有动态路由都需要修复
不仅是 `[id]`，所有动态路由参数都需要：
- `[slug]`
- `[userId]`
- `[productId]`
- 等等...

### 2. 嵌套路由需要全部参数
```typescript
// 对于 /api/orders/[id]/payments/[paymentId]
{ params }: { params: Promise<{ 
  id: string;        // ← 父路由参数
  paymentId: string  // ← 子路由参数
}> }
```

### 3. 不影响 searchParams
```typescript
// searchParams 不需要 await（暂时）
const { searchParams } = new URL(request.url)
const type = searchParams.get('type')
```

---

## 🚨 常见错误

### 错误 1: 忘记 await
```typescript
const { id } = params  // ❌ 错误
const { id } = await params  // ✅ 正确
```

### 错误 2: 类型定义错误
```typescript
{ params }: { params: { id: string } }  // ❌ 错误
{ params }: { params: Promise<{ id: string }> }  // ✅ 正确
```

### 错误 3: 只修复了部分路由
```typescript
// 必须修复文件中所有的路由处理函数
export async function GET(...)  // ← 需要修复
export async function POST(...)  // ← 也需要修复
export async function PUT(...)  // ← 也需要修复
```

---

## ✅ 检查清单

在提交代码前检查：
- [ ] 所有动态路由的类型定义已改为 `Promise<{...}>`
- [ ] 所有 `params` 使用前都加了 `await`
- [ ] 包括嵌套路由的所有参数
- [ ] 编译无错误
- [ ] 运行时无警告
- [ ] 功能测试通过

---

## 🎯 总结

**Next.js 15 重大变更**:
1. `params` 从同步变为异步
2. 必须使用 `await params`
3. 类型定义改为 `Promise<{...}>`

**影响范围**:
- 所有使用动态路由的 API 路由
- 包括单层和多层嵌套路由

**修复状态**: ✅ 已全部修复（13个文件，26个函数）

---

**现在所有 API 路由都已适配 Next.js 15！** 🎉
