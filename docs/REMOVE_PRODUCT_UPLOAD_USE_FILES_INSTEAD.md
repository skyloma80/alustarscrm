# 移除产品上传功能，统一使用网盘管理

## 💡 用户建议

**原建议**：
产品的图片和文档放到网盘上操作是不是更简单，在产品管理页不再需要维护这个功能。

**采纳原因**：
1. ✅ 避免重复功能 - 不需要在多个地方维护上传逻辑
2. ✅ 统一文件管理 - 所有文件都在网盘统一管理
3. ✅ 代码更简洁 - 减少维护成本
4. ✅ 用户体验统一 - 一个地方管理所有文件
5. ✅ 避免新建产品时无 ID 的问题

---

## 🔧 实施内容

### 文件修改
`components/forms/product-form.tsx`

### 删除的功能

#### 1. 状态变量
```typescript
// ❌ 删除
const [uploadingImages, setUploadingImages] = useState(false)
const [uploadingDocs, setUploadingDocs] = useState(false)
const [images, setImages] = useState<string[]>([])
const [attachments, setAttachments] = useState<string[]>([])
```

#### 2. 上传函数
```typescript
// ❌ 删除
const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => { ... }
const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => { ... }
const removeImage = (index: number) => { ... }
const removeAttachment = (index: number) => { ... }
```

#### 3. UI 组件
```tsx
// ❌ 删除
<Input type="file" onChange={handleImageUpload} />
<Button onClick="upload">Upload Images</Button>
<Button onClick="upload">Upload Documents</Button>
// 图片列表、文档列表等所有上传相关 UI
```

#### 4. 数据字段
```typescript
// ❌ 从 productData 中移除
images: images,
attachments: attachments,
```

---

### 新增的功能

#### 1. 引导卡片
```tsx
<Card>
  <CardHeader>
    <CardTitle>产品文件</CardTitle>
    <CardDescription>
      产品的图片和文档请在网盘中管理
    </CardDescription>
  </CardHeader>
  <CardContent>
    <div className="flex items-start gap-4 p-4 border rounded-lg bg-muted/50">
      <FileText className="h-8 w-8 text-primary flex-shrink-0 mt-1" />
      <div className="flex-1 space-y-2">
        <p className="text-sm font-medium">在网盘中管理产品文件</p>
        <p className="text-xs text-muted-foreground">
          产品的图片、规格书、图纸等文件统一在网盘中管理，
          路径：客户 &gt; 项目 &gt; products &gt; {产品名称}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => window.open('/files', '_blank')}
        >
          <ExternalLink className="h-4 w-4 mr-2" />
          打开网盘
        </Button>
      </div>
    </div>
  </CardContent>
</Card>
```

---

## 📊 对比

### 修改前

```
产品管理页面:
├─ 基本信息表单
├─ 图片上传功能 ❌ 重复
│  ├─ 文件选择
│  ├─ 上传进度
│  ├─ 图片预览
│  └─ 删除按钮
├─ 文档上传功能 ❌ 重复
│  ├─ 文件选择
│  ├─ 白名单验证
│  ├─ 文档列表
│  └─ 删除按钮
└─ 保存按钮

网盘页面:
├─ 客户 > 项目 > products > 产品名
├─ 文件上传 ✅
├─ 文件预览 ✅
├─ 文件下载 ✅
└─ 文件删除 ✅

= 两套上传逻辑，维护成本高
```

### 修改后

```
产品管理页面:
├─ 基本信息表单
├─ 产品文件卡片 ✅ 引导
│  ├─ 说明文字
│  └─ "打开网盘" 按钮
└─ 保存按钮

网盘页面:
├─ 客户 > 项目 > products > 产品名
├─ 文件上传 ✅ 统一管理
├─ 文件预览 ✅
├─ 文件下载 ✅
└─ 文件删除 ✅

= 一套上传逻辑，简洁高效
```

---

## 🎯 用户工作流程

### 新建产品

```
1. 访问 /products/new
   ↓
2. 填写产品基本信息
   ↓
3. 保存产品
   ↓
4. 需要上传文件?
   ├─ 是 → 点击 "打开网盘" 按钮
   │      ↓
   │      在新标签页打开网盘
   │      ↓
   │      导航到: 客户 > 项目 > products > 产品名
   │      ↓
   │      上传图片/文档
   │      ↓
   │      完成 ✅
   │
   └─ 否 → 完成 ✅
```

### 编辑产品

```
1. 访问 /products/[id]/edit
   ↓
2. 修改产品信息
   ↓
3. 需要管理文件?
   ├─ 是 → 点击 "打开网盘" 按钮
   │      ↓
   │      管理产品文件
   │      ↓
   │      完成 ✅
   │
   └─ 否 → 保存 → 完成 ✅
```

---

## 💡 优势

### 1. 功能统一

```
所有文件管理功能集中在一个地方:
✅ 产品文件
✅ RFQ 文件
✅ 订单文件
✅ 报价单文件
✅ 项目文件
✅ 客户文件
```

### 2. 代码简化

```
删除代码行数: ~140 行
- 状态管理: 4 个状态
- 函数: 4 个上传/删除函数
- UI 组件: 大量上传相关 UI
- 数据字段: 2 个字段

保留代码: ~15 行
+ 引导卡片
+ 打开网盘按钮
```

### 3. 维护成本降低

```
修改前:
- 产品上传功能需要维护
- 网盘上传功能需要维护
= 两套代码

修改后:
- 只维护网盘上传功能
= 一套代码
```

### 4. 一致的用户体验

```
修改前:
- 产品页面: 一套上传界面
- 网盘页面: 另一套上传界面
= 用户需要学习两套操作

修改后:
- 统一使用网盘界面
= 用户只需学习一次
```

### 5. 避免技术问题

```
修改前:
- 新建产品时没有 ID ❌
- 需要特殊处理或临时存储
- 代码复杂度增加

修改后:
- 产品创建后有 ID ✅
- 直接在网盘上传
- 逻辑简单清晰
```

---

## 🌲 文件路径结构

### 网盘中的产品文件路径

```
documents 桶
└── {客户简称}
    └── {项目名}
        └── products
            └── {产品名}
                ├── photo/
                │   ├── image1.jpg
                │   ├── image2.png
                │   └── image3.jpg
                ├── specification/
                │   ├── spec.pdf
                │   ├── manual.pdf
                │   └── datasheet.pdf
                └── drawing/
                    ├── 3d_model.stp
                    └── cad_drawing.dwg

示例:
AIS/Consumer_Electronics_Export_Project/products/Widget_Pro/
├── photo/
│   ├── front.jpg
│   └── back.jpg
└── specification/
    └── spec.pdf
```

---

## 🧪 测试场景

### 测试 1：新建产品

```
操作:
1. 访问 /products/new
2. 填写产品信息
3. 查看 "产品文件" 卡片

预期:
✅ 显示引导文字
✅ 显示 "打开网盘" 按钮
✅ 没有上传控件
```

### 测试 2：打开网盘

```
操作:
1. 点击 "打开网盘" 按钮

预期:
✅ 在新标签页打开网盘 (/files)
✅ 原产品页面保持不变
```

### 测试 3：上传产品文件

```
操作:
1. 创建产品 "Widget Pro"
2. 打开网盘
3. 导航到: AIS > Project > products > Widget Pro
4. 上传图片到 photo 文件夹

预期:
✅ 文件上传成功
✅ 路径正确: .../products/Widget_Pro/photo/image.jpg
```

### 测试 4：编辑产品

```
操作:
1. 访问 /products/[id]/edit
2. 查看 "产品文件" 卡片

预期:
✅ 显示相同的引导卡片
✅ 可以打开网盘管理文件
```

---

## ⚠️ 注意事项

### 1. 数据库字段保留

```sql
-- products 表的 images 和 attachments 字段保留
-- 但新建产品时不再填充这些字段
-- 历史产品的数据不受影响
```

### 2. 历史数据

```
修改前上传的产品文件:
- 仍然在 products 桶中
- URL 仍然有效
- 可以正常访问

但不建议继续使用 products 桶
```

### 3. 用户引导

可以考虑添加：
- 首次使用时的提示
- 帮助文档链接
- 视频教程

### 4. 路径自动导航（可选）

如果需要，可以改进 "打开网盘" 按钮，自动定位到产品文件夹：

```typescript
const openProductFilesInDisk = () => {
  // 构建路径: 客户 > 项目 > products > 产品名
  const path = `${customerName}/${projectName}/products/${productName}`
  window.open(`/files?path=${encodeURIComponent(path)}`, '_blank')
}
```

---

## 🚀 后续优化

### 1. 快捷入口

在产品详情页添加 "查看文件" 按钮：

```tsx
<Button onClick={openProductFiles}>
  <FileText className="h-4 w-4 mr-2" />
  查看产品文件
</Button>
```

### 2. 文件数量显示

显示产品有多少个文件：

```tsx
<Badge variant="secondary">
  {fileCount} 个文件
</Badge>
```

### 3. 最近文件列表

在产品详情页显示最近上传的文件：

```tsx
<Card>
  <CardTitle>最近文件</CardTitle>
  <CardContent>
    {recentFiles.map(file => (
      <div key={file.id}>{file.name}</div>
    ))}
  </CardContent>
</Card>
```

---

## 📋 修改文件清单

- ✅ `components/forms/product-form.tsx`
  - 删除上传状态和函数
  - 删除上传 UI 组件
  - 添加引导卡片
  - 添加"打开网盘"按钮
  - 移除不需要的导入

- ✅ `app/products/[id]/edit/page.tsx`
  - 不需要修改（已经不使用 products 桶）

---

## ✅ 完成状态

- [x] 删除上传相关状态
- [x] 删除上传相关函数
- [x] 删除上传 UI 组件
- [x] 添加引导卡片
- [x] 添加打开网盘按钮
- [x] 移除不需要的数据字段
- [x] 清理导入
- [ ] 用户测试
- [ ] 文档更新

---

**修复时间**: 2024-12-02  
**版本**: v6.0.0  
**状态**: ✅ 已完成
