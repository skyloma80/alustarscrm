# 收款凭证上传功能

## ✅ 已添加功能

### 功能描述
在"记录收款"对话框中添加了收款凭证上传功能，用户可以直接上传银行回单、支付截图等凭证文件。

---

## 📋 功能特性

### 1. 支持的文件格式
- ✅ JPG / JPEG
- ✅ PNG
- ✅ PDF

### 2. 文件大小限制
- **最大 5MB** 每个文件

### 3. 多文件上传
- ✅ 支持一次选择多个文件
- ✅ 显示已上传文件列表
- ✅ 可以删除单个文件

### 4. 用户体验
- 拖拽上传区域（虚线边框）
- 上传图标提示
- 上传中状态显示
- 文件数量提示
- 删除按钮

---

## 🎨 UI 界面

### 上传区域
```
┌─────────────────────────────┐
│        📤 Upload图标         │
│   点击上传收款凭证           │
│ 支持 JPG、PNG、PDF，最大 5MB │
└─────────────────────────────┘
```

### 已上传文件列表
```
┌─────────────────────────────┐
│ 凭证 1           [删除]      │
│ 凭证 2           [删除]      │
│ 凭证 3           [删除]      │
└─────────────────────────────┘
```

---

## 💾 数据存储

### 前端状态
```typescript
const [uploadedFiles, setUploadedFiles] = useState<string[]>([])
const [uploading, setUploading] = useState(false)
```

### 表单数据
```typescript
formData: {
  payment_type: string
  amount: string
  currency: string
  payment_date: string
  payment_method: string
  bank_reference: string
  receiving_bank: string
  notes: string
  receipt_files: string[]  // ← 新增字段
}
```

### 数据库字段
```sql
-- order_payments 表
receipt_files JSONB  -- 存储文件路径或 base64 数据
```

---

## 🔧 实现细节

### 文件上传流程

1. **用户选择文件**
   ```typescript
   <input type="file" multiple accept="image/*,application/pdf" />
   ```

2. **文件验证**
   ```typescript
   - 检查文件大小（最大 5MB）
   - 检查文件类型（JPG/PNG/PDF）
   ```

3. **文件处理**
   ```typescript
   - 读取文件为 base64（临时方案）
   - 生产环境应使用文件存储服务（如 Supabase Storage）
   ```

4. **更新状态**
   ```typescript
   - 添加到 uploadedFiles 数组
   - 更新 formData.receipt_files
   ```

5. **提交到服务器**
   ```typescript
   POST /api/orders/[id]/payments
   Body: { ...formData, receipt_files: [...] }
   ```

---

## 📝 使用说明

### 操作步骤

1. **打开订单详情页**
   - 访问 `/orders/[订单ID]`

2. **切换到财务管理 Tab**
   - 点击"财务管理"

3. **点击记录收款**
   - 点击"记录收款"按钮

4. **填写收款信息**
   - 收款类型（定金/进度款/尾款/全款）
   - 收款金额
   - 收款日期
   - 付款方式
   - 银行流水号
   - 收款银行
   - 备注

5. **上传收款凭证** ⭐ 新功能
   - 点击上传区域
   - 选择文件（可多选）
   - 查看已上传列表
   - 可删除不需要的文件

6. **提交**
   - 点击"提交"按钮
   - 等待处理
   - 查看成功提示

---

## 🚨 错误处理

### 文件大小超限
```
错误提示: "文件 xxx.jpg 超过 5MB"
解决方案: 压缩文件或选择其他文件
```

### 文件格式不支持
```
错误提示: "文件 xxx.doc 格式不支持，请上传 JPG、PNG 或 PDF"
解决方案: 转换文件格式或选择支持的文件
```

### 上传失败
```
错误提示: "文件上传失败，请重试"
解决方案: 检查网络连接，重新上传
```

---

## 🔄 与现有功能集成

### 收款审核
- 审核人员可以查看上传的凭证
- 根据凭证决定通过或拒绝

### 财务统计
- 已上传凭证的收款更可信
- 可以导出凭证用于财务对账

---

## ⚠️ 重要说明

### 临时实现
当前使用 **base64** 存储文件，这是临时方案：
- ✅ 优点：简单、无需配置存储服务
- ❌ 缺点：数据库体积大、性能差

### 生产环境建议
使用专业的文件存储服务：

#### 方案 1: Supabase Storage
```typescript
// 上传到 Supabase Storage
const { data, error } = await supabase.storage
  .from('payment-receipts')
  .upload(`${orderId}/${Date.now()}_${file.name}`, file)

// 保存文件路径到数据库
receipt_files: [data.path]
```

#### 方案 2: 云存储服务
- AWS S3
- 阿里云 OSS
- 腾讯云 COS

---

## 📊 数据流

```
用户选择文件
    ↓
验证文件（大小、格式）
    ↓
读取文件为 base64
    ↓
添加到 uploadedFiles 数组
    ↓
更新 formData.receipt_files
    ↓
用户点击提交
    ↓
POST /api/orders/[id]/payments
    ↓
保存到数据库 (order_payments.receipt_files)
    ↓
审核人员查看凭证
    ↓
审核通过/拒绝
```

---

## 🧪 测试步骤

### 1. 基本上传测试
- [ ] 上传单个 JPG 文件
- [ ] 上传单个 PNG 文件
- [ ] 上传单个 PDF 文件
- [ ] 上传多个文件（3-5个）

### 2. 边界测试
- [ ] 上传接近 5MB 的文件
- [ ] 上传超过 5MB 的文件（应失败）
- [ ] 上传不支持的格式（如 .doc）（应失败）

### 3. 操作测试
- [ ] 上传后删除文件
- [ ] 上传后再上传更多文件
- [ ] 上传后取消提交
- [ ] 提交后验证数据库

### 4. UI 测试
- [ ] 上传中状态显示正确
- [ ] 文件列表显示正确
- [ ] 删除按钮工作正常
- [ ] 错误提示显示正确

---

## ✅ 完成清单

- ✅ 添加文件上传 UI
- ✅ 实现文件选择功能
- ✅ 文件大小验证（5MB）
- ✅ 文件格式验证（JPG/PNG/PDF）
- ✅ 多文件支持
- ✅ 文件列表显示
- ✅ 删除文件功能
- ✅ 上传状态提示
- ✅ 错误处理
- ✅ 与 API 集成

---

## 🎯 下一步优化

### 短期（本周）
1. 添加文件预览功能（缩略图）
2. 优化上传体验（进度条）
3. 添加拖拽上传

### 中期（下周）
1. 迁移到 Supabase Storage
2. 添加文件压缩
3. 生成缩略图

### 长期（下月）
1. OCR 识别凭证信息
2. 自动匹配银行流水
3. 批量上传和管理

---

## 🎉 现在可以测试了！

1. 重启开发服务器（如果还没重启）
2. 访问订单详情页
3. 切换到财务管理 Tab
4. 点击"记录收款"
5. 在对话框中找到"收款凭证"上传区域
6. 上传文件并提交

**问题已解决！** ✨
