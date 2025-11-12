# RFQ 附件发送测试指南

## 已完成的修复

### 1. 前端修复 (`app/rfqs/new/page.tsx`)
- ✅ 简化了 `getStandardAttachments` 函数，确保返回 `{name, path, type}` 格式
- ✅ 删除了冗余的 `getValidAttachments` 函数
- ✅ 确保所有附件都包含必需的 `name`、`path` 和 `type` 字段

### 2. 后端 RFQ 创建 API 修复 (`app/api/rfqs/route.ts`)
- ✅ 在发送邮件时添加了 `type` 字段到附件映射

### 3. EmailService 修复 (`lib/services/email-service.ts`)
- ✅ 更新了 `EmailAttachment` 接口，支持两种格式：
  - `filename` + `content` (RFQ 使用)
  - `name` + `path` (其他地方使用)
- ✅ 修复了附件处理逻辑，现在会检查 `filename` 或 `name` 属性
- ✅ 同时检查 `contentType` 和 `type` 属性

## 数据流程

### 创建 RFQ 时 (POST /api/rfqs)
1. **前端** → 发送附件数组：
   ```json
   {
     "attachments": [
       {
         "name": "document.pdf",
         "path": "projects/xxx/document.pdf",
         "type": "application/pdf"
       }
     ]
   }
   ```

2. **后端** → 将附件传递给 EmailService：
   ```json
   {
     "attachments": [
       {
         "name": "document.pdf",
         "path": "projects/xxx/document.pdf",
         "type": "application/pdf"
       }
     ]
   }
   ```

3. **EmailService** → 从 Supabase 下载文件并发送：
   - 检查附件是否有 `path` 属性
   - 使用 `supabase.storage.from('documents').download(path)`
   - 将下载的 Buffer 添加到 nodemailer 附件

### 更新 RFQ 时 (PATCH /api/rfqs/[id])
1. **后端** → 从 `body.attachments` 获取附件列表
2. **后端** → 直接从 Supabase 下载文件到 Buffer：
   ```typescript
   attachments.push({
     filename: doc.name,
     content: buffer,
     contentType: doc.type
   });
   ```

3. **EmailService** → 识别 `filename` + `content` 格式，直接发送：
   ```typescript
   if ('content' in attachment && attachment.content) {
     const fileName = (attachment as any).filename || (attachment as any).name || '附件';
     // 直接使用 content，不需要下载
   }
   ```

## 测试步骤

1. **创建新 RFQ 并发送邮件**：
   - 选择一个项目
   - 添加或选择文档附件
   - 点击 "Send RFQ"
   - 检查控制台日志：
     - `即将POST attachments` - 应该显示附件数组
     - `Processing attachments:` - 应该显示文件名，不应该是 `undefined`
     - `Processing attachment: xxx from path: xxx` - 应该显示下载过程

2. **检查收到的邮件**：
   - 邮件应该包含附件
   - 附件应该可以打开和查看

3. **查看日志输出**：
   ```
   Processing attachments: [ 'document.pdf' ]  ← 不应该是 undefined
   Processing attachment: document.pdf from path: projects/xxx/document.pdf
   [sendEmail] 已下载添加 Supabase 附件: document.pdf
   ```

## 可能的问题排查

### 如果仍然显示 `Processing attachments: [ undefined ]`
- 检查前端 `uploadedFiles` 数据：在 `handleSubmit` 中添加 `console.log('uploadedFiles:', uploadedFiles)`
- 确认每个文件都有 `name`、`path` 和 `type` 属性

### 如果邮件没有附件
- 检查后端日志中的下载错误
- 确认 Supabase storage bucket 权限正确
- 确认文件路径格式正确（应该是 `projects/xxx/filename`）

### 如果附件下载失败
- 检查 RLS 策略，确保服务端可以访问 documents bucket
- 检查文件是否真的存在于 Supabase storage 中
