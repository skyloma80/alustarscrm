# 📦 采购订单详情页功能增强方案

## 🎯 当前问题

用户反馈：
> 已关联采购订单，不能查看采购订单详情，无法进入采购订单详情页，发送邮件，生成PDF，修改状态等

### 经检查发现

1. ✅ 采购订单详情页存在（`/purchase-orders/[id]/page.tsx`）
2. ✅ 销售订单的采购管理Tab有查看按钮
3. ✅ 点击可以跳转到详情页
4. ❌ **详情页缺少核心功能**：
   - ❌ 发送邮件给供应商
   - ❌ 生成PDF
   - ❌ 打印功能

---

## 📊 当前功能对比

| 功能 | 销售订单详情页 | 采购订单详情页 | 状态 |
|------|---------------|---------------|------|
| **查看基本信息** | ✅ | ✅ | 完整 |
| **查看产品明细** | ✅ | ✅ | 完整 |
| **编辑订单** | ✅ | ✅ | 完整 |
| **修改状态** | ✅ | ✅ | 完整 |
| **删除订单** | ✅ | ✅ | 完整 |
| **生成PDF** | ✅ 中英文 | ❌ **缺失** | ⚠️ |
| **发送邮件** | ✅ | ❌ **缺失** | ⚠️ |
| **打印订单** | ✅ | ❌ **缺失** | ⚠️ |

---

## 💡 解决方案

### 方案1：快速修复（推荐）

在采购订单详情页添加三个操作按钮：

```typescript
// app/purchase-orders/[id]/page.tsx

// 添加在顶部操作栏
<div className="flex items-center gap-2">
  {/* 现有按钮 */}
  <Button onClick={() => setShowStatusDialog(true)}>
    <Edit className="h-4 w-4 mr-2" />
    修改状态
  </Button>
  
  {/* 新增：发送邮件 */}
  <Button
    variant="outline"
    size="sm"
    onClick={handleSendEmail}
    disabled={po.status === "Draft"}
  >
    <Mail className="h-4 w-4 mr-2" />
    发送邮件
  </Button>
  
  {/* 新增：生成PDF */}
  <Button
    variant="outline"
    size="sm"
    onClick={handleDownloadPDF}
  >
    <FileText className="h-4 w-4 mr-2" />
    生成PDF
  </Button>
  
  {/* 新增：打印 */}
  <Button
    variant="outline"
    size="sm"
    onClick={handlePrint}
  >
    <Printer className="h-4 w-4 mr-2" />
    打印
  </Button>
  
  {/* 现有按钮 */}
  <Button onClick={() => router.push(`/purchase-orders/${po.id}/edit`)}>
    <Edit className="h-4 w-4 mr-2" />
    编辑
  </Button>
  <Button onClick={() => setShowDeleteDialog(true)}>
    <Trash2 className="h-4 w-4 mr-2" />
    删除
  </Button>
</div>
```

### 方案2：完整实现（长期）

参考销售订单详情页的完整功能。

---

## 🔧 需要创建的API

### 1. 生成PDF API

**文件**: `app/api/purchase-orders/[id]/pdf/route.ts`

```typescript
import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    
    // 1. 获取采购订单详情
    const { data: po, error } = await supabase
      .from('purchase_orders')
      .select(`
        *,
        suppliers(name, address, contact_email),
        projects(name, customer_name),
        purchase_order_items(*)
      `)
      .eq('id', id)
      .single()
    
    if (error || !po) {
      return NextResponse.json({ error: '采购订单不存在' }, { status: 404 })
    }
    
    // 2. 生成PDF（使用Puppeteer或类似库）
    // TODO: 实现PDF生成逻辑
    
    // 3. 返回PDF
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="PO-${po.po_number}.pdf"`
      }
    })
  } catch (error) {
    console.error('生成PDF失败:', error)
    return NextResponse.json({ error: '生成PDF失败' }, { status: 500 })
  }
}
```

### 2. 发送邮件API

**文件**: `app/api/purchase-orders/[id]/send-email/route.ts`

```typescript
import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { sendEmail } from '@/lib/services/email-service'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const supabase = await createClient()
    
    // 1. 获取采购订单和供应商信息
    const { data: po, error } = await supabase
      .from('purchase_orders')
      .select(`
        *,
        suppliers(name, contact_email),
        purchase_order_items(*)
      `)
      .eq('id', id)
      .single()
    
    if (error || !po) {
      return NextResponse.json({ error: '采购订单不存在' }, { status: 404 })
    }
    
    if (!po.suppliers?.contact_email) {
      return NextResponse.json({ error: '供应商没有设置邮箱' }, { status: 400 })
    }
    
    // 2. 生成PDF附件
    const pdfUrl = `/api/purchase-orders/${id}/pdf`
    
    // 3. 发送邮件
    await sendEmail({
      to: po.suppliers.contact_email,
      subject: `采购订单 ${po.po_number}`,
      template: 'purchase_order',
      data: {
        po_number: po.po_number,
        supplier_name: po.suppliers.name,
        items: po.purchase_order_items,
        total: po.grand_total
      },
      attachments: [
        {
          filename: `PO-${po.po_number}.pdf`,
          path: pdfUrl
        }
      ]
    })
    
    // 4. 更新状态为已发送
    await supabase
      .from('purchase_orders')
      .update({ status: 'sent' })
      .eq('id', id)
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('发送邮件失败:', error)
    return NextResponse.json({ error: '发送邮件失败' }, { status: 500 })
  }
}
```

---

## 📝 前端实现

### 添加处理函数

```typescript
// app/purchase-orders/[id]/page.tsx

const [sending, setSending] = useState(false)

// 发送邮件
const handleSendEmail = async () => {
  try {
    setSending(true)
    const response = await fetch(`/api/purchase-orders/${po.id}/send-email`, {
      method: 'POST'
    })
    
    if (!response.ok) {
      const data = await response.json()
      throw new Error(data.error || '发送失败')
    }
    
    toast({
      title: "发送成功",
      description: `采购订单 ${po.po_number} 已发送给供应商`
    })
    
    // 刷新页面数据
    await loadPurchaseOrder()
  } catch (error: any) {
    toast({
      title: "发送失败",
      description: error.message,
      variant: "destructive"
    })
  } finally {
    setSending(false)
  }
}

// 生成PDF
const handleDownloadPDF = () => {
  window.open(`/api/purchase-orders/${po.id}/pdf`, '_blank')
}

// 打印
const handlePrint = () => {
  window.print()
}
```

---

## 🎨 UI 效果示例

```
┌──────────────────────────────────────────────────────────┐
│ ← 返回采购订单列表                                      │
│                                                           │
│ PO-2025-00001  [修改状态] [📧发送邮件] [📄生成PDF]     │
│                [🖨️打印] [✏️编辑] [🗑️删除]              │
│                                                           │
│ ┌─ 基本信息 ────────────────────────────────────────┐   │
│ │ 项目：XXX项目                                      │   │
│ │ 供应商：ABC供应商                                  │   │
│ │ 订单日期：2025-12-07                               │   │
│ │ 状态：[已发送]                                     │   │
│ └────────────────────────────────────────────────────┘   │
│                                                           │
│ ┌─ 产品明细 ────────────────────────────────────────┐   │
│ │ 产品A  x10  ¥100  ¥1,000                          │   │
│ │ 产品B  x20  ¥50   ¥1,000                          │   │
│ └────────────────────────────────────────────────────┘   │
│                                                           │
│ 总计：¥2,000                                            │
└──────────────────────────────────────────────────────────┘
```

---

## ✅ 实施步骤

### Phase 1: 核心功能（优先级：高）

1. **创建PDF生成API** (1小时)
   - [ ] 创建 `/api/purchase-orders/[id]/pdf/route.ts`
   - [ ] 实现PDF模板
   - [ ] 测试PDF生成

2. **创建邮件发送API** (1小时)
   - [ ] 创建 `/api/purchase-orders/[id]/send-email/route.ts`
   - [ ] 配置邮件模板
   - [ ] 测试邮件发送

3. **更新前端页面** (1小时)
   - [ ] 添加三个操作按钮
   - [ ] 实现处理函数
   - [ ] 添加loading状态
   - [ ] 错误处理和提示

### Phase 2: 优化增强（优先级：中）

4. **邮件模板优化** (30分钟)
   - [ ] 设计专业的邮件模板
   - [ ] 支持中英文
   - [ ] 添加公司logo

5. **PDF模板优化** (30分钟)
   - [ ] 设计专业的PDF模板
   - [ ] 支持中英文
   - [ ] 添加公司信息

6. **打印功能** (30分钟)
   - [ ] 添加打印样式
   - [ ] 优化打印布局

---

## 🚀 预期效果

### 用户体验提升

1. **快速操作** - 一键发送邮件给供应商
2. **文档管理** - 方便生成和存档PDF
3. **打印便利** - 直接打印采购订单
4. **流程完整** - 与销售订单功能对齐

### 业务价值

1. **提高效率** - 减少手动操作
2. **规范流程** - 标准化采购流程
3. **文档追溯** - 完整的文档记录
4. **专业形象** - 统一的文档样式

---

## 📊 功能完整度

**实施前**：40% (只有基础CRUD)

```
[████████░░░░░░░░░░░░] 40%
```

**实施后**：90% (完整的业务功能)

```
[██████████████████░░] 90%
```

---

## 💡 额外建议

### 1. 批量操作

未来可以添加：
- 批量发送邮件
- 批量生成PDF
- 批量打印

### 2. 邮件追踪

- 记录邮件发送历史
- 跟踪邮件打开状态
- 供应商确认功能

### 3. PDF自动存储

- 生成的PDF自动保存到网盘
- 与文件管理系统集成
- 版本控制

---

**状态**: ⏳ 待实施  
**优先级**: ⭐⭐⭐⭐⭐ 紧急  
**预计工作量**: 3-4小时  
**建议实施顺序**: Phase 1 → 立即开始

---

## 🎯 您现在需要我：

1. ✅ **立即实现核心功能**（发送邮件 + 生成PDF）
2. ⏰ **先创建API**，稍后更新前端
3. 📋 **只提供实施指南**，您自己实现

请告诉我您的选择！
