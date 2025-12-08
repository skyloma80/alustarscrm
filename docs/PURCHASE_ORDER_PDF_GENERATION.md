# 采购订单PDF生成功能

## 概述

为采购订单实现了完整的PDF生成和下载功能，复用了PI（形式发票）的Puppeteer技术栈。

## ✅ 已完成的工作

### 1. HTML生成接口
**文件**: `app/api/purchase-orders/[id]/html/route.ts`

- 生成采购订单的HTML内容
- 供Puppeteer访问并转换为PDF
- 包含完整的采购订单信息（供应商、买方、产品明细、金额汇总）

### 2. PDF下载接口
**文件**: `app/api/purchase-orders/[id]/download/route.ts`

- 使用Puppeteer生成PDF
- 自动上传到Supabase Storage网盘
- 保存文件记录到 `files` 表
- 同时返回PDF供浏览器下载

### 3. 前端集成
**文件**: `app/purchase-orders/[id]/page.tsx`

- 添加PDF文档下拉菜单
- 提供"打印PDF"和"下载PDF"两个选项
- 打印PDF：在新窗口打开，使用浏览器打印功能
- 下载PDF：生成PDF、保存到网盘并下载

## 📋 完整工作流

```
采购订单详情页 → 点击"PDF文档"下拉菜单
  ↓
选择操作：
├─ 打印PDF
│  └─ 打开 /api/purchase-orders/[id]/pdf (HTML页面)
│     └─ 使用浏览器打印功能
│
└─ 下载PDF（保存到网盘）
   ↓
   调用 /api/purchase-orders/[id]/download
   ├─ Puppeteer访问 /api/purchase-orders/[id]/html
   ├─ 生成PDF Buffer
   ├─ 上传到Supabase Storage
   ├─ 保存文件记录到files表
   ├─ 返回PDF供下载
   └─ 浏览器自动下载
```

## 🔧 技术实现

### PDF生成流程

1. **调用HTML生成API**
   ```typescript
   GET /api/purchase-orders/[id]/html
   ```

2. **Puppeteer转换为PDF**
   ```typescript
   const browser = await puppeteer.launch({
     headless: true,
     args: ['--no-sandbox', '--disable-setuid-sandbox']
   })
   
   const page = await browser.newPage()
   await page.goto(htmlUrl, { waitUntil: 'networkidle0' })
   
   const pdfBuffer = await page.pdf({
     format: 'A4',
     printBackground: true,
     margin: { top: '20px', right: '20px', bottom: '20px', left: '20px' }
   })
   ```

3. **上传到网盘**
   ```typescript
   const { path: filePath } = await generateFilePathFromDB({
     scope: 'order',
     refId: poId,
     category: 'po',
     fileName: `${po.po_number}.pdf`,
     supabase: supabase
   })
   ```

### 网盘存储

- **路径格式**: `{客户名}/{项目名}/purchase_orders/{PO编号}/{文件名}.pdf`
- **示例**: `EEG/Industrial_Machinery/purchase_orders/PO-2025-00001/PO-2025-00001.pdf`
- **文件记录**: 保存到 `files` 表，支持版本控制

### files表记录示例

```typescript
{
  name: 'PO-2025-00001.pdf',
  path: 'EEG/Industrial_Machinery/purchase_orders/PO-2025-00001/PO-2025-00001.pdf',
  size: 123456,
  type: 'application/pdf',
  scope: 'order',
  ref_id: 'po-uuid',
  document_type: 'po',
  tags: ['pdf', 'purchase_order', 'PO-2025-00001'],
  uploaded_by: 'user-uuid'
}
```

## 📁 API接口

### GET /api/purchase-orders/[id]/html
**功能**: 生成采购订单HTML页面

**返回**: HTML内容（供Puppeteer访问）

**内容包含**:
- 采购订单标题和编号
- 供应商信息（名称、地址、联系人）
- 买方信息（公司、地址、项目信息）
- 订单日期、交货日期
- 产品明细表格（序号、产品名、SKU、数量、单价、小计）
- 金额汇总（小计、税额、总计）
- 备注信息

### GET /api/purchase-orders/[id]/download
**功能**: 生成PDF并保存到网盘

**流程**:
1. 验证采购订单存在
2. 使用Puppeteer生成PDF
3. 上传到Supabase Storage
4. 保存文件记录到files表
5. 返回PDF供下载

**返回**: PDF文件（application/pdf）

**响应头**:
```
Content-Type: application/pdf
Content-Disposition: attachment; filename="PO-2025-00001.pdf"
```

### GET /api/purchase-orders/[id]/pdf
**功能**: 生成HTML供浏览器打印

**返回**: HTML页面（包含打印按钮）

**用途**: 
- 在新窗口打开
- 用户可直接使用浏览器的打印功能
- 支持"另存为PDF"

## 🎨 PDF样式

### 页面布局
- 格式：A4
- 边距：20px（上下左右）
- 字体：Microsoft YaHei, Arial, sans-serif
- 打印背景：启用

### 样式特点
- 专业的商务文档样式
- 清晰的表格布局
- 中英文双语标题
- 状态标签显示
- 货币格式化（支持CNY、USD等）

### 内容结构
```
┌─────────────────────────────────────┐
│  采购订单 / Purchase Order          │
│  PO-2025-00001                      │
│  [状态标签]                         │
├─────────────────────────────────────┤
│  供应商信息          │  买方信息    │
│  ─────────────────  │  ────────────│
│  名称、地址、联系人  │  公司、项目  │
├─────────────────────────────────────┤
│  订单日期 | 交货日期 | 来源信息     │
├─────────────────────────────────────┤
│  产品明细表格                        │
│  序号 | 产品名 | SKU | 数量 | ...  │
├─────────────────────────────────────┤
│  金额汇总                            │
│  Subtotal: ¥xxx                     │
│  Tax: ¥xxx                          │
│  TOTAL: ¥xxx                        │
├─────────────────────────────────────┤
│  备注（如有）                        │
├─────────────────────────────────────┤
│  系统生成信息 | 时间戳               │
└─────────────────────────────────────┘
```

## 🎯 功能特点

1. **双模式**
   - 打印模式：浏览器原生打印
   - 下载模式：Puppeteer生成高质量PDF

2. **自动存储**
   - PDF自动上传到网盘
   - 文件记录自动保存到数据库
   - 支持版本控制

3. **智能路径**
   - 自动关联客户和项目
   - 层次化的目录结构
   - 便于文件管理和查找

4. **用户友好**
   - 下拉菜单清晰显示选项
   - 生成过程有进度提示
   - 下载完成有成功提示

## 🔄 与PI功能对比

| 特性 | PI (形式发票) | PO (采购订单) |
|------|--------------|---------------|
| HTML生成 | `/api/invoices/[id]/html` | `/api/purchase-orders/[id]/html` |
| PDF下载 | `/api/invoices/[id]/download` | `/api/purchase-orders/[id]/download` |
| 打印模式 | - | `/api/purchase-orders/[id]/pdf` |
| 网盘路径 | `{客户}/{项目}/order/{订单号}/pi/` | `{客户}/{项目}/purchase_orders/{PO号}/` |
| document_type | `proforma_invoice` | `po` |
| 货币支持 | 多币种 | 多币种 |
| 银行信息 | ✅ 包含 | ❌ 不包含 |
| 供应商信息 | ❌ 不包含 | ✅ 包含 |

## 📝 使用说明

### 用户操作流程

1. **进入采购订单详情页**
   - 导航到 `/purchase-orders/[id]`

2. **点击"PDF文档"下拉菜单**
   - 位于页面右上角操作按钮区域

3. **选择操作**
   
   **选项A：打印PDF**
   - 在新窗口打开HTML页面
   - 使用浏览器的打印功能（Ctrl+P）
   - 可选择"另存为PDF"

   **选项B：下载PDF（保存到网盘）**
   - 系统自动生成PDF
   - 自动保存到网盘
   - 浏览器自动下载
   - 提示"文件已保存到网盘并开始下载"

### 后台文件管理

生成的PDF文件会自动保存到网盘，管理员可以：

1. 在网盘中查看文件
2. 生成分享链接
3. 下载或删除文件
4. 查看文件版本历史

## 🚀 未来扩展

### 可能的增强功能

1. **批量导出**
   - 批量生成多个采购订单的PDF
   - 打包下载为ZIP

2. **模板自定义**
   - 允许用户自定义PDF模板
   - 支持添加公司LOGO
   - 自定义页眉页脚

3. **电子签名**
   - 集成电子签名功能
   - 支持双方在线签署

4. **邮件附件**
   - 直接将PDF作为附件发送邮件
   - 集成到现有的邮件发送功能

5. **多语言支持**
   - 除中文外，支持生成英文版本
   - 根据供应商所在国家自动选择语言

## 🐛 注意事项

1. **Puppeteer依赖**
   - 确保服务器已安装Puppeteer
   - 首次运行可能需要下载Chromium

2. **文件大小**
   - 单个PDF建议不超过10MB
   - 产品明细过多时考虑分页

3. **并发限制**
   - Puppeteer资源消耗较大
   - 建议限制并发PDF生成数量

4. **错误处理**
   - PDF生成失败时，前端会显示友好错误提示
   - 后台会记录详细错误日志

## 📊 相关文件

### 已创建
- ✅ `app/api/purchase-orders/[id]/html/route.ts` - HTML生成接口
- ✅ `app/api/purchase-orders/[id]/download/route.ts` - PDF下载接口
- ✅ `app/purchase-orders/[id]/page.tsx` - 前端集成（已修改）
- ✅ `docs/PURCHASE_ORDER_PDF_GENERATION.md` - 功能文档

### 已存在（复用）
- ✅ `app/api/purchase-orders/[id]/pdf/route.ts` - 打印HTML接口
- ✅ `lib/utils/file-paths.ts` - 文件路径生成工具

## 🎉 总结

采购订单PDF生成功能已完全实现，提供了：

1. ✅ **打印模式**：浏览器原生打印，适合快速预览
2. ✅ **下载模式**：Puppeteer高质量PDF，自动保存到网盘
3. ✅ **网盘集中管理**：所有PDF文件统一存储
4. ✅ **用户友好界面**：下拉菜单清晰明了

用户现在可以轻松地生成、打印和下载采购订单PDF，所有文档都会自动保存到网盘以便后续查看和管理！
