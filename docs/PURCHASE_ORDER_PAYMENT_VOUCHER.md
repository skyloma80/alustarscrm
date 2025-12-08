# 采购订单付款凭证上传功能

## 概述

为采购订单添加付款凭证上传功能，与销售订单的收款凭证功能保持一致。

## 后端API（已完成）

### 上传付款凭证
**文件**: `app/api/purchase-orders/[id]/payments/upload/route.ts`

```typescript
POST /api/purchase-orders/[id]/payments/upload

// 表单数据
FormData {
  files: File[]                    // 付款凭证文件（支持多个）
  payment_id?: string              // 关联的付款记录ID（可选）
  payment_type: string             // 付款类型：deposit/progress/final/full
}

// 响应
{
  success: true,
  file_ids: string[],
  files: Array<{
    id: string
    name: string
    path: string
    size: number
    type: string
    url: string  // 公开访问URL
  }>
}
```

### 特性

1. **文件验证**
   - 格式：image/jpeg, image/png, application/pdf
   - 大小：最大 10MB

2. **自动分类**
   ```typescript
   const documentTypeMap = {
     'deposit': 'po_deposit_voucher',      // 定金付款凭证
     'progress': 'po_progress_voucher',     // 进度款付款凭证
     'final': 'po_final_voucher',          // 尾款付款凭证
     'full': 'po_full_payment_voucher'     // 全款付款凭证
   }
   ```

3. **存储路径**
   ```
   {客户名}/{项目名}/purchase_orders/{PO编号}/payment_vouchers/
   ```

4. **自动标签**
   - `payment_voucher` - 付款凭证
   - `payment` - 付款
   - `{payment_type}` - deposit/progress/final/full
   - `purchase_order:{po_id}` - 关联采购订单
   - `po_payment:{payment_id}` - 关联付款记录

5. **files表记录**
   ```typescript
   {
     scope: 'order',  // 采购订单也使用 order scope
     ref_id: purchaseOrderId,
     document_type: 'po_deposit_voucher',  // 根据付款类型
     tags: [...],
   }
   ```

## 前端集成（待实现）

### 方案A：在付款记录列表添加上传按钮

类似销售订单的收款凭证，在付款记录表格中添加"上传凭证"按钮。

**参考**: `app/orders/[id]/page.tsx` - Tab 2 财务管理

```tsx
// 付款记录列表
<Table>
  <TableRow>
    <TableCell>{payment.amount}</TableCell>
    <TableCell>{payment.payment_date}</TableCell>
    <TableCell>
      <Button onClick={() => handleUploadVoucher(payment.id)}>
        <Upload className="h-4 w-4 mr-2" />
        上传凭证
      </Button>
    </TableCell>
  </TableRow>
</Table>

// 上传对话框
<PaymentVoucherUploadDialog
  purchaseOrderId={po.id}
  paymentId={selectedPaymentId}
  paymentType={selectedPaymentType}
  onUploadComplete={handleUploadComplete}
/>
```

### 方案B：创建独立的付款管理Tab

在采购订单详情页添加"付款管理"Tab，包含：
- 付款记录列表
- 付款凭证上传
- 付款审核状态

**建议位置**: `app/purchase-orders/[id]/page.tsx`

### 上传组件示例

```tsx
import { useState } from 'react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { toast } from '@/hooks/use-toast'

interface PaymentVoucherUploadProps {
  purchaseOrderId: string
  paymentId?: string
  paymentType: 'deposit' | 'progress' | 'final' | 'full'
  onUploadComplete?: () => void
}

export function PaymentVoucherUpload({
  purchaseOrderId,
  paymentId,
  paymentType,
  onUploadComplete
}: PaymentVoucherUploadProps) {
  const [files, setFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)

  const handleUpload = async () => {
    if (files.length === 0) return

    setUploading(true)
    try {
      const formData = new FormData()
      files.forEach(file => formData.append('files', file))
      formData.append('payment_type', paymentType)
      if (paymentId) formData.append('payment_id', paymentId)

      const res = await fetch(`/api/purchase-orders/${purchaseOrderId}/payments/upload`, {
        method: 'POST',
        body: formData
      })

      if (!res.ok) throw new Error('上传失败')

      const data = await res.json()
      
      toast({
        title: '上传成功',
        description: `已上传 ${data.files.length} 个付款凭证`
      })

      setFiles([])
      onUploadComplete?.()
    } catch (error) {
      toast({
        title: '上传失败',
        description: error.message,
        variant: 'destructive'
      })
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      <input
        type="file"
        multiple
        accept="image/*,application/pdf"
        onChange={(e) => setFiles(Array.from(e.target.files || []))}
      />
      <Button onClick={handleUpload} disabled={uploading || files.length === 0}>
        {uploading ? '上传中...' : '上传付款凭证'}
      </Button>
    </div>
  )
}
```

## 数据库表

### purchase_order_payments（付款记录）
```sql
CREATE TABLE purchase_order_payments (
  id UUID PRIMARY KEY,
  purchase_order_id TEXT REFERENCES purchase_orders(id),
  payment_date DATE,
  amount NUMERIC(15,2),
  payment_type TEXT,  -- deposit, progress, final, full
  payment_method TEXT,
  reference_number TEXT,
  notes TEXT,
  verification_status TEXT DEFAULT 'pending',
  verified_by TEXT,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### files（文件记录）
```sql
-- 付款凭证记录示例
{
  id: 'uuid',
  name: 'payment-voucher-1234567890-receipt.pdf',
  path: 'EEG/Project_A/purchase_orders/PO-2025-00001/payment_vouchers/...',
  scope: 'order',
  ref_id: 'po-uuid',
  document_type: 'po_deposit_voucher',
  tags: ['payment_voucher', 'payment', 'deposit', 'purchase_order:po-uuid']
}
```

## 文件路径生成

由于 `generateFilePathFromDB` 中的 `order` case 已经支持查询 `purchase_orders` 表（第280-296行），所以采购订单可以使用 `scope: 'order'`。

**路径示例**：
```
EEG/Industrial_Machinery_Import_Deal/purchase_orders/PO-2025-00001/payment_vouchers/payment-voucher-1733593200000-receipt.pdf
```

## 与销售订单收款凭证的对应关系

| 销售订单（收款） | 采购订单（付款） |
|------------------|------------------|
| `order_payments` | `purchase_order_payments` |
| `deposit_receipt` | `po_deposit_voucher` |
| `progress_receipt` | `po_progress_voucher` |
| `final_receipt` | `po_final_voucher` |
| `full_payment_receipt` | `po_full_payment_voucher` |
| `/api/orders/[id]/receipts/upload` | `/api/purchase-orders/[id]/payments/upload` |

## 下一步工作

### 1. 前端UI（必须）
- [ ] 在采购订单详情页添加付款记录列表
- [ ] 添加上传付款凭证按钮
- [ ] 创建上传对话框组件
- [ ] 显示已上传的凭证列表

### 2. 付款记录管理（建议）
- [ ] 创建/编辑付款记录
- [ ] 付款审核流程
- [ ] 付款统计和报表

### 3. 网盘集成（建议）
- [ ] 从采购订单页面跳转到网盘对应目录
- [ ] 在网盘中查看付款凭证
- [ ] 批量下载凭证

## 测试清单

- [ ] 上传单个付款凭证
- [ ] 上传多个付款凭证
- [ ] 上传不同类型（定金、进度款、尾款、全款）
- [ ] 验证文件大小限制（10MB）
- [ ] 验证文件格式限制（图片、PDF）
- [ ] 查看 files 表记录
- [ ] 验证路径生成正确性
- [ ] 验证标签正确性
- [ ] 在网盘中查看上传的凭证
- [ ] 删除付款凭证

## 相关文件

### 已完成
- `app/api/purchase-orders/[id]/payments/upload/route.ts` - 上传API
- `lib/utils/file-paths.ts` - 添加了 `po_*_voucher` 类型

### 待创建
- `components/purchase-order/payment-voucher-upload.tsx` - 上传组件
- `app/purchase-orders/[id]/page.tsx` - 在详情页集成上传功能
