import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { EmailService } from '@/lib/services/email-service'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    
    // 验证用户登录
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: '未登录' }, { status: 401 })
    }

    const body = await request.json()
    const { 
      recipients,  // 收件人列表 [{email, name}]
      subject,
      content,
      serviceType,
      quotationId 
    } = body

    if (!recipients || recipients.length === 0) {
      return NextResponse.json({ error: '收件人不能为空' }, { status: 400 })
    }

    console.log('[询价邮件] 开始发送，收件人数:', recipients.length)
    
    // 加载用户的询价邮件模板设置
    const { data: userSettings } = await supabase
      .from('user_settings')
      .select('inquiry_email_company_name, inquiry_email_greeting, inquiry_email_closing, inquiry_email_signature, inquiry_email_footer')
      .eq('user_id', user.id)
      .single()

    // 如果有自定义模板，则使用模板格式化内容
    let finalContent = content
    if (userSettings && (userSettings.inquiry_email_greeting || userSettings.inquiry_email_closing)) {
      // 使用模板重新组织内容
      const lines = content.split('\n')
      const companyName = userSettings.inquiry_email_company_name || ''
      const greeting = userSettings.inquiry_email_greeting || lines[0] || ''
      const closing = userSettings.inquiry_email_closing || ''
      const signature = userSettings.inquiry_email_signature || ''
      const footer = userSettings.inquiry_email_footer || ''
      
      // 提取原始内容中的主体部分（跳过问候语和签名）
      const bodyStartIndex = lines.findIndex((line: string) => line.includes('【服务类型】'))
      const bodyEndIndex = lines.findIndex((line: string) => line.includes('此致') || line.includes('期待您的回复'))
      
      let body = content
      if (bodyStartIndex >= 0) {
        if (bodyEndIndex >= 0) {
          body = lines.slice(bodyStartIndex, bodyEndIndex).join('\n')
        } else {
          body = lines.slice(bodyStartIndex).join('\n')
        }
      }
      
      finalContent = `${greeting}

${body}

${closing}

${signature}

${footer}`
    }
    
    try {
      // 尝试使用EmailService发送邮件
      const emailService = await EmailService.getInstance()
      
      // 批量发送邮件
      const sendTasks = recipients.map(async (recipient: any) => {
        try {
          // 将纯文本内容转换为HTML格式
          const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="UTF-8">
              <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .content { padding: 20px; background-color: #fff; white-space: pre-wrap; }
                .company-name { font-size: 18px; font-weight: bold; margin-bottom: 20px; }
              </style>
            </head>
            <body>
              <div class="container">
                ${userSettings?.inquiry_email_company_name ? `<div class="company-name">${userSettings.inquiry_email_company_name}</div>` : ''}
                <div class="content">
${finalContent}
                </div>
              </div>
            </body>
            </html>
          `
          
          const result = await emailService.sendEmail({
            to: recipient.email,
            subject: subject,
            html: htmlContent
          })
          
          // 保存发送记录
          await supabase
            .from('service_inquiries')
            .insert({
              quotation_id: quotationId,
              service_type: serviceType,
              recipients: [recipient.email],
              subject: subject,
              content: content,
              status: result.success ? 'sent' : 'failed',
              error_message: result.error || null,
              created_by: user.id,
              sent_at: result.success ? new Date().toISOString() : null
            })
          
          return {
            email: recipient.email,
            name: recipient.name,
            success: result.success,
            error: result.error
          }
        } catch (error: any) {
          console.error(`[询价邮件] 发送到 ${recipient.email} 失败:`, error)
          
          // 记录失败
          await supabase
            .from('service_inquiries')
            .insert({
              quotation_id: quotationId,
              service_type: serviceType,
              recipients: [recipient.email],
              subject: subject,
              content: content,
              status: 'failed',
              error_message: error.message,
              created_by: user.id
            })
          
          return {
            email: recipient.email,
            name: recipient.name,
            success: false,
            error: error.message
          }
        }
      })
      
      const results = await Promise.all(sendTasks)
      
      const successCount = results.filter(r => r.success).length
      const failedCount = results.length - successCount
      
      console.log(`[询价邮件] 发送完成: 成功 ${successCount}, 失败 ${failedCount}`)
      
      return NextResponse.json({
        success: true,
        message: failedCount === 0 
          ? `成功发送 ${successCount} 封邮件`
          : `成功发送 ${successCount} 封邮件，${failedCount} 封失败`,
        results: results
      })
      
    } catch (emailError: any) {
      // 如果EmailService未配置，回退到mailto方式
      console.log('[询价邮件] SMTP未配置，使用mailto方式:', emailError.message)
      
      // 保存待发送记录
      const { data: inquiry } = await supabase
        .from('service_inquiries')
        .insert({
          quotation_id: quotationId,
          service_type: serviceType,
          recipients: recipients.map((r: any) => r.email),
          subject: subject,
          content: content,
          status: 'pending',
          created_by: user.id
        })
        .select()
        .single()
      
      return NextResponse.json({ 
        success: true,
        message: 'SMTP未配置，将使用邮件客户端发送',
        inquiry_id: inquiry?.id,
        use_mailto: true,
        smtp_error: emailError.message,
        mailto_links: recipients.map((recipient: any) => ({
          email: recipient.email,
          name: recipient.name,
          mailto: `mailto:${recipient.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(content)}`
        }))
      })
    }

  } catch (error: any) {
    console.error('[询价邮件] 发送失败:', error)
    return NextResponse.json(
      { error: '发送失败', details: error.message },
      { status: 500 }
    )
  }
}
