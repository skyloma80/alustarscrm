import { createClient } from '@/lib/supabase/server';
import nodemailer from 'nodemailer';
import { validateEmail, normalizeEmail } from '../utils/email-validator';

export interface EmailAttachment {
  filename?: string;  // 文件名（RFQ使用）
  name?: string;      // 文件名（其他地方使用）
  path?: string;      // Supabase路径（需要下载）
  content?: Buffer | Uint8Array;  // 已下载的内容（直接发送）
  contentType?: string;  // MIME类型
  type?: string;      // MIME类型（兼容）
  size?: number;
}

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  attachments?: EmailAttachment[];
}

export interface SmtpSettings {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  secure: boolean;
}

export class EmailService {
  private static instance: EmailService;
  private settings: SmtpSettings | null = null;
  private templateSettings: any = {
    subject: '报价邀请函: {rfq_number}',
    greeting: '尊敬的供应商，您好！',
    intro: '我们诚邀您为以下项目提供报价：',
    closing: '请在截止日期前提供您的最优报价，如有疑问请随时联系我们。',
    signature: '此致敬礼！',
    companyName: '贵公司',
    footer: '期待您的及时回复！如有任何疑问，欢迎随时联系我们。'
  };

  // 根据文件扩展名获取 MIME 类型
  private getMimeType(filename: string): string {
    const ext = filename.split('.').pop()?.toLowerCase() || '';
    const mimeTypes: Record<string, string> = {
      // 图片
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      webp: 'image/webp',
      
      // 文档
      pdf: 'application/pdf',
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xls: 'application/vnd.ms-excel',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ppt: 'application/vnd.ms-powerpoint',
      pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      
      // 文本
      txt: 'text/plain',
      csv: 'text/csv',
      
      // 压缩包
      zip: 'application/zip',
      rar: 'application/x-rar-compressed',
      '7z': 'application/x-7z-compressed',
    };
    
    return mimeTypes[ext] || 'application/octet-stream';
  }

  private constructor() {}

  public static async getInstance(): Promise<EmailService> {
    if (!EmailService.instance) {
      const instance = new EmailService();
      await instance.loadSettings();
      EmailService.instance = instance;
    }
    return EmailService.instance;
  }

  private async loadSettings() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }

    console.log('[EmailService] 正在加载用户 SMTP 配置:', user.id);

    const { data: settings, error } = await supabase
      .from('user_settings')
      .select('smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from, smtp_secure')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      console.error('[EmailService] 查询 SMTP 配置失败:', error);
      throw new Error(`Failed to load SMTP settings: ${error.message}`);
    }

    if (!settings || !settings.smtp_host || !settings.smtp_user || !settings.smtp_pass) {
      console.error('[EmailService] SMTP 配置不完整:', {
        hasSettings: !!settings,
        hasHost: !!settings?.smtp_host,
        hasUser: !!settings?.smtp_user,
        hasPass: !!settings?.smtp_pass,
      });
      throw new Error('SMTP settings not configured. Please configure email settings in Settings page.');
    }

    this.settings = {
      host: settings.smtp_host,
      port: settings.smtp_port || 587,
      user: settings.smtp_user,
      pass: settings.smtp_pass,
      from: settings.smtp_from || settings.smtp_user,
      secure: settings.smtp_secure !== false, // 默认 true
    };

    console.log('[EmailService] SMTP 配置加载成功:', {
      host: this.settings.host,
      port: this.settings.port,
      user: this.settings.user,
      from: this.settings.from,
      secure: this.settings.secure,
    });
  }

  public async sendEmail(options: EmailOptions): Promise<{ success: boolean; error?: string }> {
    console.log('[EmailService] 开始发送邮件，选项:', {
      to: options.to,
      subject: options.subject,
      attachmentsCount: options.attachments?.length || 0
    });
    
    // 1. 验证收件人邮箱格式
    const emailValidation = validateEmail(options.to);
    if (!emailValidation.valid) {
      console.error(`[EmailService] 收件人邮箱无效: ${options.to} - ${emailValidation.error}`);
      return { 
        success: false, 
        error: `收件人邮箱无效: ${emailValidation.error}` 
      };
    }
    
    // 2. 标准化邮箱地址
    const normalizedEmail = normalizeEmail(options.to);
    console.log(`[EmailService] 邮箱验证通过: ${normalizedEmail}`);
    
    if (!this.settings) {
      await this.loadSettings();
    }

    if (!this.settings) {
      console.error('[EmailService] 错误: SMTP 设置未配置');
      return { success: false, error: 'SMTP settings not configured' };
    }

    // 创建可重用的 transporter 对象
    const transporter = nodemailer.createTransport({
      host: this.settings.host,
      port: this.settings.port,
      secure: this.settings.secure,
      auth: {
        user: this.settings.user,
        pass: this.settings.pass,
      },
    });

    try {
      /**
       * 构建 nodemailer 附件数组，兼容类型结构，但主用name。
       */
      const attachments = [];
      if (options.attachments?.length) {
        console.log('[EmailService] 开始处理附件，总数:', options.attachments.length);
        console.log('[EmailService] 附件详情:', JSON.stringify(options.attachments.map(a => ({
          filename: (a as any).filename || (a as any).name,
          type: (a as any).type || (a as any).contentType,
          hasContent: !!(a as any).content,
          hasPath: !!(a as any).path,
          size: (a as any).size
        })), null, 2));
        
        const supabase = await createClient();

        for (let i = 0; i < options.attachments.length; i++) {
          const attachment = options.attachments[i];
          console.log(`[EmailService] 处理第 ${i + 1} 个附件:`, {
            filename: (attachment as any).filename || (attachment as any).name,
            type: (attachment as any).type || (attachment as any).contentType,
            hasContent: !!(attachment as any).content,
            hasPath: !!(attachment as any).path,
            size: (attachment as any).size
          });
          try {
            // 若有 content（本地buffer），直接用（兼容测试接口和RFQ）
            if ('content' in attachment && attachment.content) {
              const fileName = (attachment as any).filename || (attachment as any).name || '附件';
              const contentType = (attachment as any).contentType || attachment.type || this.getMimeType(fileName);
              console.log(`[EmailService] 添加 buffer 附件:`, {
                fileName,
                contentType,
                contentLength: Buffer.isBuffer(attachment.content) 
                  ? attachment.content.length 
                  : attachment.content instanceof Uint8Array 
                    ? attachment.content.length 
                    : 'unknown'
              });
              
              // 确保 content 是 Buffer 类型
              const contentBuffer = Buffer.isBuffer(attachment.content) 
                ? attachment.content 
                : Buffer.from(attachment.content);
                
              attachments.push({
                filename: fileName,
                content: contentBuffer,
                contentType: contentType
              });
              continue;
            }
            // 如有 path，则从 supabase 下载
            if ('path' in attachment && attachment.path) {
              const fileName = (attachment as any).filename || (attachment as any).name || '附件';
              console.log(`[EmailService] 开始下载 Supabase 附件:`, {
                fileName,
                path: attachment.path
              });
              
              try {
                const { data, error } = await supabase.storage
                  .from('documents')
                  .download(attachment.path);
                  
                if (error || !data) {
                  console.error('[EmailService] 下载 Supabase 文件失败:', error);
                  continue;
                }
                
                const buffer = Buffer.from(await data.arrayBuffer());
                const contentType = attachment.type || this.getMimeType(fileName) || 'application/octet-stream';
                
                console.log(`[EmailService] 成功下载附件:`, {
                  fileName,
                  size: buffer.length,
                  contentType
                });
                
                attachments.push({
                  filename: fileName,
                  content: buffer,
                  contentType: contentType
                });
              } catch (error) {
                console.error('[EmailService] 处理 Supabase 附件时出错:', error);
              }
            }
          } catch (error) {
            console.error('Error processing attachment:', error);
          }
        }
      }

      // 发送邮件
      console.log('[EmailService] 准备发送邮件，附件数量:', attachments.length);
      console.log('[EmailService] 附件详情:', JSON.stringify(attachments.map(a => ({
        filename: a.filename,
        contentType: a.contentType,
        contentLength: a.content ? (a.content as Buffer).length : 0
      })), null, 2));
      
      const mailOptions = {
        from: `"${this.settings.from.split('@')[0]}" <${this.settings.from}>`,
        to: normalizedEmail, // 使用标准化后的邮箱地址
        subject: options.subject,
        html: options.html,
        attachments: attachments
      };
      
      console.log(`\n[EmailService] 最终发送邮件到: ${normalizedEmail}`);
      console.log('[EmailService] 邮件发送参数:', JSON.stringify({
        ...mailOptions,
        html: mailOptions.html ? '[HTML内容已省略]' : undefined,
        attachments: mailOptions.attachments?.map(a => ({
          ...a,
          content: a.content ? `[Buffer ${(a.content as Buffer).length} bytes]` : undefined
        }))
      }, null, 2));
      
      const info = await transporter.sendMail(mailOptions);
      console.log('[EmailService] 邮件发送成功，响应:', info);

      return { success: true };
    } catch (error) {
      console.error('Error sending email:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }

  public async sendRfqToSupplier(
    supplierEmail: string,
    rfqData: {
      rfqNumber: string;
      issueDate: string;
      responseDeadline: string;
      items: Array<{
        product_name: string;
        description?: string;
        quantity: number;
        unit: string;
      }>;
      specialInstructions?: string;
      attachments?: Array<{
        name: string;
        path: string;
        type?: string;
        size?: number;
      }>;
    },
    templateOptions?: {
      companyName?: string;
      subject?: string;
      greeting?: string;
      intro?: string;
      closing?: string;
      signature?: string;
      footer?: string;
    }
  ): Promise<{ success: boolean; error?: string }> {
    console.log(`\n[EmailService.sendRfqToSupplier] 收到发送请求:`);
    console.log(`   supplierEmail参数: ${supplierEmail}`);
    console.log(`   RFQ编号: ${rfqData.rfqNumber}`);
    
    const { rfqNumber, issueDate, responseDeadline, items, specialInstructions, attachments } = rfqData;
    
    // Merge template settings with provided options
    const templateSettings = {
      ...this.templateSettings,
      ...templateOptions,
      subject: templateOptions?.subject || this.templateSettings.subject,
    };

    // Format items list
    const itemsHtml = items
      .map(
        (item) => `
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;">${item.product_name}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${item.description || '-'}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">${item.quantity} ${item.unit}</td>
        </tr>
      `
      )
      .join('');

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>${templateSettings.subject}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #f5f5f5; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #fff; }
          .footer { margin-top: 20px; padding: 10px; text-align: center; font-size: 12px; color: #777; }
          table { width: 100%; border-collapse: collapse; margin: 15px 0; }
          th { background-color: #f5f5f5; text-align: left; padding: 8px; border: 1px solid #ddd; }
          .signature { margin-top: 30px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${templateSettings.companyName}</h1>
          </div>
          
          <div class="content">
            <p>${templateSettings.greeting || 'Dear Supplier,'}</p>
            
            <p>${templateSettings.intro || 'We are pleased to request a quotation for the following items:'}</p>
            
            <p><strong>询价单号:</strong> ${rfqNumber}</p>
            <p><strong>发布日期:</strong> ${new Date(issueDate).toLocaleDateString('zh-CN')}</p>
            <p><strong>回复截止:</strong> ${new Date(responseDeadline).toLocaleDateString('zh-CN')}</p>
            
            <table>
              <thead>
                <tr>
                  <th>产品名称</th>
                  <th>产品描述</th>
                  <th>数量</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>
            
            ${specialInstructions ? `<p><strong>特殊要求:</strong><br>${specialInstructions}</p>` : ''}
            
            <p>${templateSettings.closing || 'Please provide your best quotation at your earliest convenience.'}</p>
            
            <div class="signature">
              <p>${templateSettings.signature || 'Best regards,'}</p>
              <p>${templateSettings.companyName}</p>
            </div>
          </div>
          
          <div class="footer">
            <p>${templateSettings.footer || 'This is an automated message, please do not reply to this email.'}</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // 准备附件
    const emailAttachments: EmailAttachment[] = [];
    
    if (attachments && attachments.length > 0) {
      console.log(`准备发送 ${attachments.length} 个附件`);
      
      for (const file of attachments) {
        try {
          // 确保每个附件都有必要的字段
          const attachment: EmailAttachment = {
            filename: file.name,
            path: file.path,
            type: file.type || this.getMimeType(file.name),
            size: file.size
          };
          
          console.log('添加附件:', {
            filename: attachment.filename,
            type: attachment.type,
            size: attachment.size,
            hasPath: !!attachment.path
          });
          
          emailAttachments.push(attachment);
        } catch (error) {
          console.error('处理附件时出错:', error);
        }
      }
    }

    return this.sendEmail({
      to: supplierEmail,
      subject: templateSettings.subject.replace('{rfq_number}', rfqNumber),
      html,
      attachments: emailAttachments,
    });
  }
}
