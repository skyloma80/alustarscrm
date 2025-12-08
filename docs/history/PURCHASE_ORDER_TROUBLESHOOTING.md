# 🔧 采购订单详情页问题排查

## ✅ 功能检查结果

经过代码审查，发现**所有功能都已经实现**：

### 1. 采购订单详情页功能
**文件**: `app/purchase-orders/[id]/page.tsx`

| 功能 | 状态 | 代码位置 |
|------|------|---------|
| 查看基本信息 | ✅ 已实现 | 第429-498行 |
| 查看产品明细 | ✅ 已实现 | 第550-629行 |
| **打印PDF** | ✅ 已实现 | 第376-383行 |
| **发送邮件** | ✅ 已实现 | 第384-394行 |
| **修改状态** | ✅ 已实现 | 第395-402行 |
| 编辑订单 | ✅ 已实现 | 第403-412行 |
| 删除订单 | ✅ 已实现 | 第413-423行 |

### 2. 采购管理Tab跳转功能
**文件**: `components/orders/procurement-tab.tsx`

| 功能 | 状态 | 代码位置 |
|------|------|---------|
| 查看按钮 | ✅ 已实现 | 第192-199行 |
| 跳转详情页 | ✅ 已实现 | `router.push(/purchase-orders/${po.id})` |
| 取消关联 | ✅ 已实现 | 第200-207行 |

### 3. API接口
| API | 状态 | 文件位置 |
|-----|------|---------|
| 生成PDF | ✅ 已实现 | `app/api/purchase-orders/[id]/pdf/route.ts` |
| 发送邮件 | ✅ 已实现 | `app/api/purchase-orders/[id]/send-email/route.ts` |

---

## 🔍 可能的问题原因

既然代码都已存在，问题可能是：

### 问题1：浏览器缓存
**症状**：代码已更新，但浏览器显示旧版本

**解决方案**：
```bash
# 清除缓存并刷新
1. 按 Ctrl + Shift + R (Windows) 或 Cmd + Shift + R (Mac)
2. 或打开开发者工具 (F12)，右键刷新按钮，选择"清空缓存并硬性重新加载"
```

### 问题2：Next.js缓存
**症状**：开发服务器显示旧页面

**解决方案**：
```bash
# 删除 .next 缓存并重启
rm -rf .next
npm run dev
```

### 问题3：路由错误
**症状**：点击跳转到404页面

**解决方案**：检查URL格式
```
正确: /purchase-orders/uuid
错误: /purchase-orders/undefined
错误: /purchase-orders/
```

### 问题4：数据未加载
**症状**：页面显示loading或空白

**解决方案**：检查控制台错误
```javascript
// 打开浏览器开发者工具 (F12)
// 查看Console标签页的错误信息
```

---

## 📊 详细功能说明

### 功能1：查看采购订单详情

**操作步骤**：
1. 进入销售订单详情页
2. 点击"采购管理" Tab
3. 在"已关联采购订单"表格中找到目标PO
4. 点击👁️查看按钮
5. 自动跳转到采购订单详情页

**跳转代码**：
```typescript
// components/orders/procurement-tab.tsx 第195行
onClick={() => router.push(`/purchase-orders/${po.id}`)}
```

### 功能2：打印PDF

**按钮位置**：采购订单详情页顶部
```typescript
<Button onClick={() => window.open(`/api/purchase-orders/${po.id}/pdf`, '_blank')}>
  <Printer className="h-4 w-4 mr-2" />
  打印PDF
</Button>
```

**工作原理**：
1. 点击按钮
2. 新窗口打开PDF预览
3. 使用浏览器打印功能（Ctrl+P）

### 功能3：发送邮件

**按钮位置**：采购订单详情页顶部（仅Draft和Sent状态显示）
```typescript
<Button onClick={() => setShowSendEmailDialog(true)}>
  <Mail className="h-4 w-4 mr-2" />
  发送邮件
</Button>
```

**工作流程**：
1. 点击"发送邮件"
2. 弹出确认对话框
3. 确认后发送邮件给供应商
4. 自动更新状态为"Sent"

### 功能4：修改状态

**按钮位置**：采购订单详情页顶部
```typescript
<Button onClick={handleOpenStatusDialog}>
  <Edit className="h-4 w-4 mr-2" />
  修改状态
</Button>
```

**可用状态**：
- Draft（草稿）
- Sent（已发送）
- Confirmed（已确认）
- Processing（处理中）
- Completed（已完成）
- Cancelled（已取消）

---

## 🧪 测试清单

请按以下步骤测试：

### 测试1：从销售订单跳转到采购订单

```
✅ 步骤1：进入任意销售订单详情页
✅ 步骤2：点击"采购管理" Tab
✅ 步骤3：确认看到"已关联采购订单"列表
✅ 步骤4：点击某个PO的👁️查看按钮
✅ 步骤5：确认跳转到采购订单详情页（URL: /purchase-orders/{id}）
```

**如果失败**：
- 检查控制台是否有错误
- 确认PO的id是有效的UUID
- 尝试直接访问 `/purchase-orders` 查看列表

### 测试2：打印PDF

```
✅ 步骤1：在采购订单详情页
✅ 步骤2：点击"打印PDF"按钮
✅ 步骤3：确认新窗口打开PDF预览
✅ 步骤4：按 Ctrl+P 打印或另存为PDF
```

**如果失败**：
- 检查URL是否正确：`/api/purchase-orders/{id}/pdf`
- 查看浏览器控制台Network标签
- 确认API返回200状态码

### 测试3：发送邮件

```
✅ 步骤1：在采购订单详情页（状态为Draft）
✅ 步骤2：确认看到"发送邮件"按钮
✅ 步骤3：点击按钮，弹出确认对话框
✅ 步骤4：点击"确认发送"
✅ 步骤5：等待发送完成，显示成功提示
✅ 步骤6：确认状态变为"Sent"
```

**如果失败**：
- 检查供应商是否设置了邮箱
- 查看SMTP配置是否正确
- 检查控制台错误信息

### 测试4：修改状态

```
✅ 步骤1：在采购订单详情页
✅ 步骤2：点击"修改状态"按钮
✅ 步骤3：在下拉框选择新状态
✅ 步骤4：点击"确认"
✅ 步骤5：确认页面刷新，状态已更新
```

---

## 🐛 常见错误及解决方案

### 错误1：404 Not Found

**错误信息**：
```
Failed to fetch
GET /purchase-orders/undefined 404
```

**原因**：采购订单ID为undefined

**解决**：
```typescript
// 检查po对象是否正确传递
console.log('PO ID:', po.id)
// 确保po.id是有效的UUID
```

### 错误2：Cannot read property 'push' of undefined

**错误信息**：
```
TypeError: Cannot read property 'push' of undefined
```

**原因**：router未正确初始化

**解决**：
```typescript
// 确认已导入useRouter
import { useRouter } from "next/navigation"

// 在组件中初始化
const router = useRouter()
```

### 错误3：发送邮件失败

**错误信息**：
```
SMTP Error: Connection timeout
```

**原因**：SMTP配置错误或网络问题

**解决**：
1. 检查 `supabase/seeds/11_user_config.sql` 中的SMTP配置
2. 确认邮箱授权码正确
3. 测试网络连接

---

## 📸 UI截图参考

### 采购管理Tab
```
┌─ 已关联采购订单 ────────────────────────┐
│ 采购订单号    供应商    金额    状态    操作 │
│ PO-2025-001  ABC公司  ¥1000   已发送  👁️🔗 │
└────────────────────────────────────────┘
```

### 采购订单详情页顶部
```
← 返回采购订单列表

PO-2025-00001  [🖨️打印PDF] [📧发送邮件] [✏️修改状态] 
                [✏️编辑] [🗑️删除]
```

---

## 💡 如果问题依然存在

请提供以下信息：

1. **浏览器控制台截图**（F12 → Console标签）
2. **Network标签截图**（显示失败的请求）
3. **具体操作步骤**（从哪个页面点击，点了什么按钮）
4. **错误信息**（完整的错误堆栈）

然后我可以更精确地定位问题！

---

**检查完成时间**：2025-12-07  
**结论**：✅ 所有功能已实现，可能是缓存或环境问题
