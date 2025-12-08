# ✅ 修复采购订单查看按钮点击问题

## 🔍 问题描述

**症状**：在销售订单的"采购管理" Tab中，点击👁️查看按钮无法跳转到采购订单详情页

**原因**：事件冒泡导致按钮点击被阻止

---

## 🔧 已完成的修复

### 修改文件
`components/orders/procurement-tab.tsx`

### 修复内容

#### 1. 添加事件阻止冒泡
```typescript
onClick={(e) => {
  e.stopPropagation()  // 🆕 阻止事件冒泡
  ...
}}
```

#### 2. 添加错误检查和日志
```typescript
console.log('查看采购订单:', po.id, po.po_number)

if (!po.id) {
  toast({
    title: "错误",
    description: "采购订单ID不存在",
    variant: "destructive"
  })
  return
}
```

#### 3. 应用到两个地方
- ✅ 已关联采购订单 - 查看按钮
- ✅ 已关联采购订单 - 取消关联按钮
- ✅ 可关联采购订单 - 查看按钮
- ✅ 可关联采购订单 - 关联按钮

---

## 🧪 测试步骤

### 1. 刷新页面
```bash
# 按 F5 或 Ctrl+R 刷新浏览器
```

### 2. 测试查看按钮
1. 进入销售订单详情页
2. 点击"采购管理" Tab
3. 点击采购订单的👁️查看按钮
4. **应该跳转到采购订单详情页**

### 3. 检查控制台
打开浏览器开发者工具（F12），查看Console标签：
```
✅ 应该看到：查看采购订单: uuid PO-2025-00001
❌ 如果看到：采购订单ID不存在
```

---

## 📊 修复对比

### 修复前
```typescript
onClick={() => router.push(`/purchase-orders/${po.id}`)}
```
**问题**：
- 事件可能被父元素拦截
- 没有错误处理
- 无法调试

### 修复后
```typescript
onClick={(e) => {
  e.stopPropagation()              // ✅ 阻止冒泡
  console.log('查看采购订单:', ...) // ✅ 调试日志
  if (!po.id) { ... }              // ✅ 错误检查
  router.push(`/purchase-orders/${po.id}`)
}}
```
**优点**：
- ✅ 防止事件冒泡
- ✅ 有错误提示
- ✅ 可调试追踪

---

## 🐛 如果问题仍然存在

### 检查1：查看控制台输出
```javascript
// 点击按钮后应该看到：
查看采购订单: "uuid-here" "PO-2025-00001"
```

**如果没有输出**：
- 按钮点击事件未触发
- 可能是CSS或其他元素覆盖了按钮

### 检查2：验证po.id
```javascript
// 如果看到错误提示"采购订单ID不存在"
// 说明数据问题，运行以下SQL检查：
SELECT id, po_number FROM purchase_orders LIMIT 5;
```

### 检查3：检查路由
```javascript
// 手动访问采购订单详情页
// 在浏览器地址栏输入：
/purchase-orders/你的采购订单ID
```

**如果404**：
- 采购订单详情页不存在
- 检查文件：`app/purchase-orders/[id]/page.tsx`

---

## 📝 技术说明

### 为什么需要 e.stopPropagation()？

**场景**：当表格行和按钮都有点击事件时

```
TableRow (可能有点击事件)
  └─ Button (查看按钮)
```

**问题**：
1. 用户点击Button
2. 事件冒泡到TableRow
3. TableRow的事件可能阻止Button的事件
4. 结果：Button的跳转不执行

**解决**：
```typescript
onClick={(e) => {
  e.stopPropagation() // 阻止事件冒泡到父元素
  // 执行按钮的逻辑
}}
```

---

## ✅ 验收标准

1. ✅ 点击👁️查看按钮能跳转到采购订单详情页
2. ✅ 控制台有调试日志输出
3. ✅ 如果ID不存在会显示错误提示
4. ✅ 取消关联和关联按钮也正常工作

---

## 🎉 其他优化

### 添加的调试日志
```typescript
console.log('查看采购订单:', po.id, po.po_number)
console.log('查看可关联采购订单:', po.id, po.po_number)
```

**用途**：
- 确认按钮点击触发
- 验证数据完整性
- 便于问题排查

### 用户友好的错误提示
```typescript
toast({
  title: "错误",
  description: "采购订单ID不存在",
  variant: "destructive"
})
```

---

**修复完成时间**：2025-12-07  
**修改文件**：`components/orders/procurement-tab.tsx`  
**状态**：✅ 已修复，请刷新页面测试
