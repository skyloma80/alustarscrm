# 邮件服务配置指南

## 📧 功能说明

系统支持通过SMTP发送邮件，用于：
- **RFQ询价**：向供应商发送询价邀请
- **服务商询价**：向物流、报关、保险服务商发送询价

## 🔧 配置方式

系统使用用户级别的SMTP配置，无需配置环境变量。

### 1. 在用户设置中配置SMTP

进入系统后，配置SMTP邮箱：

1. 点击右上角用户头像
2. 选择"设置" → "邮件配置"
3. 填写SMTP信息：
   - **SMTP服务器**: smtp.example.com
   - **端口**: 587 (TLS) 或 465 (SSL)
   - **用户名**: your-email@example.com
   - **密码**: your-smtp-password
   - **发件人邮箱**: your-email@example.com
   - **启用SSL**: 根据端口选择

### 2. 常用邮箱SMTP配置

#### Gmail
```
服务器: smtp.gmail.com
端口: 587
SSL: 否 (使用TLS)
注意: 需要开启"允许不够安全的应用访问"或使用应用专用密码
```

#### QQ邮箱
```
服务器: smtp.qq.com
端口: 587
SSL: 否
注意: 需要在QQ邮箱设置中开启SMTP服务并获取授权码
```

#### 163邮箱
```
服务器: smtp.163.com
端口: 465
SSL: 是
注意: 需要开启SMTP服务并使用授权码
```

#### Outlook/Hotmail
```
服务器: smtp-mail.outlook.com
端口: 587
SSL: 否 (使用TLS)
```

#### 企业邮箱
```
服务器: 咨询您的IT部门
端口: 通常为 587 或 465
SSL: 根据服务器要求
```

## 📦 数据库表结构

系统会自动在`user_settings`表中存储SMTP配置：

```sql
-- user_settings 表字段
smtp_host        text       -- SMTP服务器地址
smtp_port        integer    -- SMTP端口
smtp_user        text       -- SMTP用户名
smtp_pass        text       -- SMTP密码（加密存储）
smtp_from        text       -- 发件人邮箱
smtp_secure      boolean    -- 是否启用SSL
```

服务询价记录存储在`service_inquiries`表：

```sql
-- service_inquiries 表
id                text       -- 主键
quotation_id      text       -- 关联的报价单ID
service_type      text       -- 服务类型：freight/customs/insurance
recipients        text[]     -- 收件人列表
subject           text       -- 邮件主题
content           text       -- 邮件内容
status            text       -- 状态：pending/sent/failed
email_id          text       -- 邮件服务商返回的ID
error_message     text       -- 错误信息
created_by        uuid       -- 创建人
created_at        timestamp  -- 创建时间
sent_at           timestamp  -- 发送时间
```

## 🚀 使用流程

### 1. 配置SMTP（首次使用）
- 进入设置页面
- 填写SMTP信息
- 点击"测试连接"验证配置
- 保存设置

### 2. 发送询价邮件
- 在报价单编辑页面
- 点击"询价"按钮
- 选择服务商
- 填写货物信息
- 点击"发送询价邮件"

### 3. 查看发送记录
- 在询价历史中查看发送状态
- 成功: 邮件已发送
- 失败: 查看错误信息
- 待发送: 使用邮件客户端手动发送

## ⚠️ 注意事项

### 1. SMTP未配置的情况
如果未配置SMTP，系统会：
- 保存询价记录到数据库（状态：pending）
- 打开邮件客户端（使用mailto协议）
- 用户需要手动发送邮件

### 2. 邮件发送失败
可能的原因：
- SMTP配置错误
- 密码或授权码过期
- 网络连接问题
- 邮箱服务商限制

### 3. 安全建议
- 使用应用专用密码而非主密码
- 定期更换密码
- 限制SMTP访问IP（如果可能）
- 启用双因素认证

## 🐛 故障排查

### 问题1：邮件发送失败 - "SMTP未配置"
**解决方案**：
1. 进入设置页面配置SMTP
2. 点击"测试连接"验证
3. 如果测试失败，检查配置是否正确

### 问题2：邮件发送失败 - "身份验证失败"
**解决方案**：
1. 检查用户名和密码是否正确
2. 如果使用Gmail/QQ等，需要使用应用专用密码
3. 检查邮箱是否开启了SMTP服务

### 问题3：邮件可以发送但收不到
**解决方案**：
1. 检查收件人邮箱是否正确
2. 查看垃圾邮件文件夹
3. 确认发件人邮箱未被标记为垃圾邮件

### 问题4：使用QQ邮箱发送失败
**解决方案**：
1. 登录QQ邮箱网页版
2. 设置 → 账户 → POP3/IMAP/SMTP
3. 开启SMTP服务
4. 生成授权码
5. 使用授权码作为密码（而非QQ密码）

## 📝 开发说明

### API端点
```typescript
POST /api/inquiries/send-email
```

### 请求体
```json
{
  "recipients": [
    {
      "email": "supplier@example.com",
      "name": "供应商名称"
    }
  ],
  "subject": "询价: 物流服务 - 海运费、报关费",
  "content": "邮件内容...",
  "serviceType": "freight",
  "quotationId": "xxx-xxx-xxx"
}
```

### 响应
```json
{
  "success": true,
  "message": "成功发送 2 封邮件",
  "results": [
    {
      "email": "supplier1@example.com",
      "name": "供应商1",
      "success": true
    },
    {
      "email": "supplier2@example.com",
      "name": "供应商2",
      "success": true
    }
  ]
}
```

### 如果SMTP未配置
```json
{
  "success": true,
  "message": "SMTP未配置，将使用邮件客户端发送",
  "use_mailto": true,
  "mailto_links": [...]
}
```

## 📚 相关代码

- **EmailService**: `lib/services/email-service.ts`
- **API路由**: `app/api/inquiries/send-email/route.ts`
- **前端组件**: `components/quotation/service-inquiry-dialog-v2.tsx`
- **数据库迁移**: `supabase/migrations/05_service_inquiries.sql`
