# 用户设置功能说明

## 概述

用户设置页面允许每个用户配置个人偏好和 SMTP 邮件设置。

## 访问路径

```
/settings/user-settings
```

## 功能模块

### 1. SMTP 配置 📧

配置个人邮件服务器设置，用于发送 RFQ 等业务邮件。

**字段说明**：
- **SMTP Host**: 邮件服务器地址（如 `smtp.gmail.com`）
- **SMTP Port**: 端口号（通常 587 或 465）
- **SMTP Username**: 邮箱账号
- **SMTP Password**: 邮箱密码或应用专用密码
- **From Email**: 发件人邮箱地址
- **Use SSL/TLS**: 是否使用加密连接

**常见 SMTP 配置**：

#### Gmail
```
Host: smtp.gmail.com
Port: 587
Secure: Yes (TLS)
注意：需要开启"应用专用密码"
```

#### Outlook/Hotmail
```
Host: smtp-mail.outlook.com
Port: 587
Secure: Yes (TLS)
```

#### QQ 邮箱
```
Host: smtp.qq.com
Port: 587 或 465
Secure: Yes
注意：需要开启 SMTP 服务并获取授权码
```

#### 163 邮箱
```
Host: smtp.163.com
Port: 465
Secure: Yes
注意：需要开启 SMTP 服务并获取授权码
```

### 2. RFQ 邮件模板 📝

自定义 Request for Quotation（询价）邮件模板。

**字段说明**：
- **Company Name**: 公司名称
- **Email Subject**: 邮件主题（支持变量：`{product_name}`）
- **Greeting**: 问候语（如 "Dear Supplier,"）
- **Introduction**: 开场白
- **Closing**: 结束语
- **Signature**: 签名（姓名、职位等）
- **Footer**: 页脚（公司地址、联系方式等）

**模板示例**：

```
Subject: Request for Quotation - {product_name}

Dear Supplier,

We are interested in purchasing the following product:

[Product Details]

Please provide your best quotation including:
- Unit price (FOB/CIF)
- Minimum order quantity
- Lead time
- Payment terms
- Packaging details

Best regards,
John Smith
Purchasing Manager

ABC Trading Company
Address: 123 Business Street, Shanghai, China
Phone: +86 21 1234 5678
Email: john@abc.com
Website: www.abc.com
```

### 3. 偏好设置 🌐

个人使用偏好配置。

**字段说明**：
- **Language**: 界面语言
  - 中文 (Chinese)
  - English
  
- **Timezone**: 时区
  - Asia/Shanghai (UTC+8)
  - Asia/Hong Kong (UTC+8)
  - America/New York (UTC-5)
  - America/Los Angeles (UTC-8)
  - Europe/London (UTC+0)
  - UTC
  
- **Currency**: 默认货币
  - CNY (¥)
  - USD ($)
  - EUR (€)
  - GBP (£)
  - JPY (¥)
  
- **Theme**: 主题
  - Light（浅色）
  - Dark（深色）
  - System（跟随系统）

### 4. 通知设置 🔔

管理通知接收方式。

**选项**：
- **Email Notifications**: 接收邮件通知
- **Push Notifications**: 接收浏览器推送通知

## 数据存储

### 表结构

```sql
CREATE TABLE user_settings (
    id TEXT PRIMARY KEY,
    user_id UUID UNIQUE,           -- 关联用户
    
    -- SMTP 配置
    smtp_host TEXT,
    smtp_port INTEGER,
    smtp_user TEXT,
    smtp_pass TEXT,
    smtp_from TEXT,
    smtp_secure BOOLEAN,
    
    -- RFQ 邮件模板
    rfq_email_company_name TEXT,
    rfq_email_subject TEXT,
    rfq_email_greeting TEXT,
    rfq_email_intro TEXT,
    rfq_email_closing TEXT,
    rfq_email_signature TEXT,
    rfq_email_footer TEXT,
    
    -- 偏好设置
    language TEXT DEFAULT 'zh',
    timezone TEXT DEFAULT 'Asia/Shanghai',
    currency TEXT DEFAULT 'CNY',
    theme TEXT DEFAULT 'light',
    
    -- 通知设置
    email_notifications BOOLEAN DEFAULT true,
    push_notifications BOOLEAN DEFAULT true,
    
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);
```

### 数据隔离

- 每个用户只能查看和修改自己的设置
- 通过 RLS 策略保护数据安全
- `user_id` 字段关联到 `auth.users`

## 安全性

### RLS 策略

已配置的策略（在 `003_add_config_tables_rls.sql` 中）：

```sql
-- 用户只能查看自己的设置
CREATE POLICY "Users can view own settings" 
    ON user_settings FOR SELECT 
    USING (auth.uid() = user_id);

-- 用户只能插入自己的设置
CREATE POLICY "Users can insert own settings" 
    ON user_settings FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

-- 用户只能更新自己的设置
CREATE POLICY "Users can update own settings" 
    ON user_settings FOR UPDATE 
    USING (auth.uid() = user_id);
```

### 敏感信息

⚠️ **SMTP 密码**：
- 存储在数据库中（加密建议）
- 建议使用应用专用密码而非主密码
- 考虑使用环境变量或密钥管理服务

## 使用流程

### 首次配置

1. 访问 `/settings/user-settings`
2. 切换到 "SMTP" 标签页
3. 填写邮件服务器信息
4. 切换到 "RFQ Email" 标签页
5. 自定义邮件模板
6. 切换到 "Preferences" 标签页
7. 设置语言、时区、货币等
8. 点击 "Save Settings" 保存

### 修改设置

1. 访问 `/settings/user-settings`
2. 修改需要更改的字段
3. 点击 "Save Settings" 保存

### 测试 SMTP

建议配置后发送测试邮件验证：

```typescript
// 在应用中添加测试功能
const testSMTP = async () => {
  // 发送测试邮件到自己的邮箱
  await sendTestEmail(settings.smtp_from)
}
```

## 集成示例

### 在代码中使用用户设置

```typescript
import { createClient } from "@/lib/supabase/client"

// 获取当前用户的设置
async function getUserSettings() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) return null
  
  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', user.id)
    .single()
  
  return data
}

// 使用 SMTP 配置发送邮件
async function sendRFQEmail(recipientEmail: string, productName: string) {
  const settings = await getUserSettings()
  
  if (!settings) {
    throw new Error('User settings not configured')
  }
  
  // 使用 nodemailer 或其他邮件库
  const transporter = nodemailer.createTransport({
    host: settings.smtp_host,
    port: settings.smtp_port,
    secure: settings.smtp_secure,
    auth: {
      user: settings.smtp_user,
      pass: settings.smtp_pass,
    },
  })
  
  const subject = settings.rfq_email_subject?.replace('{product_name}', productName)
  
  const mailOptions = {
    from: settings.smtp_from,
    to: recipientEmail,
    subject: subject,
    text: `${settings.rfq_email_greeting}\n\n${settings.rfq_email_intro}\n\n${settings.rfq_email_closing}\n\n${settings.rfq_email_signature}\n\n${settings.rfq_email_footer}`,
  }
  
  await transporter.sendMail(mailOptions)
}
```

## 导航集成

### 在主导航中添加入口

可以在用户菜单中添加"用户设置"链接：

```tsx
// 在 Header 组件中
<DropdownMenu>
  <DropdownMenuTrigger>
    <Avatar>...</Avatar>
  </DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuItem asChild>
      <Link href="/settings/user-settings">
        <Settings className="mr-2 h-4 w-4" />
        User Settings
      </Link>
    </DropdownMenuItem>
    <DropdownMenuItem asChild>
      <Link href="/settings">
        <Database className="mr-2 h-4 w-4" />
        System Settings
      </Link>
    </DropdownMenuItem>
    {/* ... 其他菜单项 */}
  </DropdownMenuContent>
</DropdownMenu>
```

## 待优化功能

- [ ] SMTP 连接测试按钮
- [ ] 邮件模板预览功能
- [ ] 密码加密存储
- [ ] 导入/导出设置
- [ ] 设置备份和恢复
- [ ] 多语言界面切换
- [ ] 主题实时预览
- [ ] 邮件模板变量提示

## 相关文档

- [配置管理系统](./configuration-management.md)
- [审计日志系统](./audit-log-guide.md)
- [数据库架构](../supabase/migrations/002_initial_schema_part2.sql)
