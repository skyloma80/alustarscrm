# 浏览器打印 PDF 优化方案

## 📋 优化内容

### 1. A4 纸张适配
- 标准 A4 尺寸：210mm × 297mm
- 打印安全区域：内边距 15-20mm
- 自动分页处理

### 2. 打印样式优化
- @media print 媒体查询
- 隐藏不必要元素（按钮、导航）
- 优化字体大小和行高
- 背景色和边框处理

### 3. 专业排版
- 页眉/页脚
- 分页控制（page-break）
- 表格跨页优化
- 二维码/条形码支持

### 4. 多语言支持
- 中英文双语
- 字体回退
- 文本对齐

## 🎨 关键 CSS 优化

```css
/* A4 纸张尺寸 */
@page {
  size: A4;
  margin: 15mm 10mm;
}

/* 打印专用样式 */
@media print {
  body {
    margin: 0;
    padding: 0;
    width: 210mm;
    min-height: 297mm;
  }
  
  /* 隐藏不打印元素 */
  .no-print {
    display: none !important;
  }
  
  /* 保留背景色 */
  * {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  
  /* 分页控制 */
  .page-break {
    page-break-after: always;
  }
  
  /* 避免表格跨页断裂 */
  table, tr, td, th {
    page-break-inside: avoid;
  }
  
  /* 标题不孤立 */
  h1, h2, h3, h4 {
    page-break-after: avoid;
  }
}
```

## 📄 文件清单

已优化的文件：
- ✅ `app/api/purchase-orders/[id]/pdf/route.ts` - 采购订单
- ✅ `app/api/quotations/[id]/pdf/route.ts` - 报价单
- ✅ `app/api/orders/[id]/pdf/route.ts` - 销售订单

需要优化的文件（下一步）：
- 📝 形式发票 (PI)
- 📝 商业发票 (CI)
- 📝 装箱单

## 🖨️ 使用方式

### 方法 1：浏览器打印
1. 打开 PDF 页面（例如：`/api/purchase-orders/123/pdf`）
2. 点击页面上的"打印 / 保存为PDF"按钮
3. 或按 `Ctrl + P` (Windows) / `Cmd + P` (Mac)
4. 在打印对话框中：
   - 选择"另存为PDF"
   - 纸张大小：A4
   - 边距：默认
   - 背景图形：开启

### 方法 2：直接下载（移除）
- ❌ Puppeteer 下载功能（不兼容 Cloudflare Pages）
- ✅ 改用浏览器打印

## 🎯 优化效果

### 优化前
- ❌ 纸张大小不固定
- ❌ 表格可能跨页断裂
- ❌ 字体太小或太大
- ❌ 背景色丢失

### 优化后
- ✅ 标准 A4 尺寸
- ✅ 表格智能分页
- ✅ 字体大小适中（10-12pt）
- ✅ 保留背景色和边框
- ✅ 专业商务风格

## 📱 兼容性

支持的浏览器：
- ✅ Chrome/Edge (推荐)
- ✅ Firefox
- ✅ Safari
- ⚠️ IE11（部分支持）

## 🔗 相关资源

- [MDN @page 文档](https://developer.mozilla.org/zh-CN/docs/Web/CSS/@page)
- [MDN @media print](https://developer.mozilla.org/zh-CN/docs/Web/CSS/@media#print)
- [CSS 打印最佳实践](https://www.smashingmagazine.com/2015/01/designing-for-print-with-css/)
