# 询价邮件功能集成说明

## ✅ 已完成的集成

### 1. SMTP配置（已存在）
位置：`/user-settings` → **SMTP标签页**

您的系统已经有完整的SMTP配置界面：
- ✅ SMTP Host
- ✅ SMTP Port  
- ✅ SMTP Username
- ✅ SMTP Password
- ✅ From Email Address
- ✅ SSL/TLS开关

**这些配置会被询价邮件功能自动使用！**

### 2. EmailService（已复用）
- ✅ 位置：`lib/services/email-service.ts`
- ✅ RFQ功能已在使用
- ✅ 询价功能现在也使用同一个服务
- ✅ 支持HTML邮件
- ✅ 支持附件（可扩展）

### 3. 询价邮件API（新创建）
- ✅ 路径：`/api/inquiries/send-email`
- ✅ 使用EmailService发送
- ✅ 记录到`service_inquiries`表
- ✅ SMTP未配置时自动回退到mailto

### 4. 前端对话框（已更新）
- ✅ `components/quotation/service-inquiry-dialog-v2.tsx`
- ✅ 调用真实API而非mailto
- ✅ 显示发送进度和结果
- ✅ 支持错误处理

## 🚀 使用流程

### 首次使用（配置SMTP）

1. **进入用户设置**
   ```
   右上角头像 → 用户设置 → SMTP标签页
   ```

2. **填写SMTP信息**
   ```
   示例（QQ邮箱）：
   - SMTP Host: smtp.qq.com
   - SMTP Port: 587
   - Username: your-email@qq.com
   - Password: [授权码]
   - From Email: your-email@qq.com
   - SSL/TLS: 关闭
   ```

3. **保存设置**
   点击"保存设置"按钮

### 发送询价邮件

1. **打开报价单编辑页面**
   ```
   报价单列表 → 选择报价单 → 编辑
   ```

2. **点击询价按钮**
   ```
   Incoterm费用明细区域 → 点击对应服务的"询价"按钮
   ```

3. **选择服务商**
   ```
   - 勾选要询价的服务商
   - 或点击"全选"
   ```

4. **填写询价信息**
   ```
   - 起运港：自动填充
   - 目的港：自动填充
   - 货物重量：自动填充
   - 货物体积：自动填充
   - 特殊要求：可选填写
   ```

5. **发送邮件**
   ```
   点击"发送询价邮件"按钮
   ```

6. **查看结果**
   ```
   - 成功：显示"成功发送 X 封邮件"
   - 部分失败：显示具体失败信息
   - SMTP未配置：自动打开邮件客户端
   ```

## 📊 数据流程图

```
┌────────────────┐
│  用户点击询价  │
└───────┬────────┘
        │
        ↓
┌────────────────┐
│ 选择服务商     │
│ 填写货物信息   │
└───────┬────────┘
        │
        ↓
┌────────────────────────┐
│ 调用API:               │
│ /api/inquiries/        │
│ send-email             │
└───────┬────────────────┘
        │
        ↓
┌────────────────────────┐
│ EmailService           │
│ .getInstance()         │
└───────┬────────────────┘
        │
        ↓
    ┌───┴───┐
    │SMTP配置│
    └───┬───┘
        │
    ┌───┴─────┐
    │配置正常? │
    └───┬─────┘
        │
    ┌───┴────┐
   是        否
    │         │
    ↓         ↓
┌───────┐ ┌──────────┐
│ SMTP  │ │  mailto  │
│ 发送  │ │  回退    │
└───┬───┘ └────┬─────┘
    │          │
    ↓          ↓
┌──────────────────┐
│ 记录到数据库      │
│ service_inquiries│
└──────────────────┘
```

## 🔄 与RFQ的对比

| 功能 | RFQ询价 | 服务商询价 |
|------|---------|-----------|
| **SMTP配置** | user_settings表 | ✅ 共用 |
| **邮件服务** | EmailService | ✅ 共用 |
| **发送API** | /api/rfqs/[id] | /api/inquiries/send-email |
| **记录表** | rfq_suppliers | service_inquiries |
| **邮件模板** | 自定义模板 | 固定格式 |
| **附件支持** | ✅ | ❌ (可扩展) |
| **回退方案** | ❌ | ✅ mailto |

## 📝 数据库表结构

### service_inquiries表
```sql
CREATE TABLE service_inquiries (
  id              text PRIMARY KEY,
  quotation_id    text,                    -- 关联报价单
  service_type    text NOT NULL,          -- freight/customs/insurance
  recipients      text[] NOT NULL,        -- 收件人邮箱列表
  subject         text NOT NULL,          -- 邮件主题
  content         text NOT NULL,          -- 邮件内容
  status          text DEFAULT 'pending', -- pending/sent/failed
  email_id        text,                    -- 邮件服务商返回的ID
  error_message   text,                    -- 错误信息
  created_by      uuid,                    -- 创建人
  created_at      timestamp,               -- 创建时间
  sent_at         timestamp                -- 发送时间
);
```

### 运行迁移
```bash
# 在Supabase SQL编辑器中运行
supabase/migrations/05_service_inquiries.sql
```

## 🎯 邮件内容示例

```
主题：询价: 物流服务 - 海运费、报关费

您好！我司现有一批货物需要询价，详情如下：

【服务类型】
物流服务：海运费、报关费

【货物信息】
起运港：CNSHA (上海港)
目的港：USLAX (洛杉矶港)
货物重量：400 kg
货物体积：300 m³

【报价币种】
USD

【特殊要求】
需要温控集装箱

请您根据以上信息提供详细报价，包括：
1. 海运费
2. 报关费

期待您的回复，谢谢！

此致
敬礼
```

## 🔧 扩展功能（可选）

### 1. 添加邮件模板
类似RFQ的模板配置，可以在user_settings中添加：
```typescript
inquiry_email_subject?: string
inquiry_email_greeting?: string
inquiry_email_footer?: string
```

### 2. 添加附件支持
在前端对话框中添加文件上传：
```typescript
attachments: [
  {
    filename: '货物清单.pdf',
    path: 'documents/xxx.pdf',
    type: 'application/pdf'
  }
]
```

EmailService会自动处理。

### 3. 添加历史记录查看
创建询价历史页面，查看所有发送记录：
```typescript
/app/inquiries/page.tsx
```

## ⚠️ 注意事项

### 1. SMTP配置
- 首次使用前必须配置SMTP
- 使用应用专用密码（Gmail/QQ等）
- 测试连接确保配置正确

### 2. 邮件发送限制
- 注意邮箱服务商的发送频率限制
- QQ邮箱：建议每小时不超过50封
- Gmail：每天最多500封（个人账户）

### 3. 错误处理
- 发送失败会记录到数据库
- 可以在service_inquiries表中查看错误信息
- SMTP未配置时自动回退到mailto

### 4. 安全建议
- 不要在前端暴露SMTP密码
- 使用应用专用密码
- 定期更换密码
- 限制发送频率

## 🐛 常见问题

### Q1: 点击发送后没有反应？
**A**: 
1. 打开浏览器控制台（F12）
2. 查看是否有错误信息
3. 检查SMTP是否配置

### Q2: 显示"SMTP未配置"？
**A**:
1. 进入用户设置 → SMTP标签页
2. 填写完整的SMTP信息
3. 点击保存
4. 重新尝试发送

### Q3: 邮件发送失败？
**A**:
1. 检查SMTP配置是否正确
2. 查看error_message字段
3. 常见问题：
   - 密码错误（使用授权码）
   - 端口错误（587或465）
   - SSL设置错误

### Q4: 收件人收不到邮件？
**A**:
1. 检查垃圾邮件文件夹
2. 确认收件人邮箱正确
3. 检查发件人是否被标记为垃圾邮件

## 📚 相关文件

```
后端：
├── app/api/inquiries/send-email/route.ts  # 发送API
├── lib/services/email-service.ts           # 邮件服务
└── supabase/migrations/
    └── 05_service_inquiries.sql            # 数据库迁移

前端：
├── components/quotation/
│   └── service-inquiry-dialog-v2.tsx       # 询价对话框
└── app/user-settings/page.tsx              # SMTP配置页面

文档：
├── EMAIL_SETUP.md                          # 邮件配置指南
└── INQUIRY_EMAIL_INTEGRATION.md            # 本文档
```

## ✅ 完成清单

- [x] SMTP配置界面（已存在）
- [x] EmailService（已存在并复用）
- [x] 询价邮件API
- [x] 前端对话框集成
- [x] 数据库表结构
- [x] 错误处理和回退
- [x] 发送记录保存
- [x] 文档编写

## 🎉 总结

您的询价邮件功能已经完全集成到现有的邮件系统中：

1. **无需额外配置**：使用已有的SMTP设置
2. **统一管理**：所有邮件功能共用EmailService
3. **可靠发送**：支持SMTP和mailto双重方案
4. **完整记录**：所有发送历史都有记录
5. **易于扩展**：可以添加模板、附件等功能

现在您可以直接使用询价功能发送真实邮件了！🚀
