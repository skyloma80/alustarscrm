import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { EmailService } from '@/lib/services/email-service';

/**
 * POST /api/rfqs/[id]/send
 * 统一的RFQ邮件发送API
 * 
 * 用途：
 * 1. 创建RFQ后发送
 * 2. 详情页重新发送
 */
export async function POST(
  request: Request,
  context: { params: { id: string } }
) {
  const params = await context.params;
  const rfqId = params.id;

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // 1. 查询RFQ详情（包含供应商联系人）
    const { data: rfq, error: rfqError } = await supabase
      .from('rfqs')
      .select(`
        *,
        projects:project_id (
          project_number,
          name,
          customer_id,
          customer_name
        ),
        rfq_suppliers (
          id,
          supplier_id,
          send_status,
          sent_at,
          suppliers:supplier_id (
            id,
            supplier_number,
            name,
            name_cn,
            email,
            phone,
            supplier_contacts (
              id,
              name,
              email,
              phone,
              is_primary
            )
          )
        ),
        rfq_items (
          id,
          product_name,
          product_name_cn,
          description,
          sku,
          part_number,
          quantity,
          unit,
          target_price,
          currency,
          required_specs,
          sort_order,
          remarks
        )
      `)
      .eq('id', rfqId)
      .single();

    if (rfqError) throw rfqError;
    if (!rfq) {
      return NextResponse.json(
        { error: 'RFQ not found' },
        { status: 404 }
      );
    }

    // 2. 获取用户邮件模板设置
    const { data: userSettings } = await supabase
      .from('user_settings')
      .select('rfq_email_subject, rfq_email_company_name, rfq_email_greeting, rfq_email_intro, rfq_email_closing, rfq_email_signature, rfq_email_footer')
      .eq('user_id', user.id)
      .single();

    // 3. 处理附件（下载）
    const attachments: any[] = [];
    const attachmentPaths = rfq.attachments || [];
    
    console.log(`📎 [发送API] RFQ附件字段:`, {
      attachments: rfq.attachments,
      isArray: Array.isArray(rfq.attachments),
      length: attachmentPaths.length,
      paths: attachmentPaths
    });
    
    for (const path of attachmentPaths) {
      try {
        if (!path) continue;
        
        // 从路径中提取文件名
        const fileName = path.split('/').pop() || 'attachment';
        
        const { data: fileData, error: downloadError } = await supabase.storage
          .from('documents')
          .download(path);

        if (downloadError) {
          console.error('[发送API] 下载附件失败:', fileName, downloadError);
          continue;
        }

        if (fileData) {
          const buffer = Buffer.from(await fileData.arrayBuffer());
          
          // 根据文件扩展名推断 MIME 类型
          const ext = fileName.split('.').pop()?.toLowerCase() || '';
          const mimeTypes: Record<string, string> = {
            'pdf': 'application/pdf',
            'doc': 'application/msword',
            'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'xls': 'application/vnd.ms-excel',
            'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'png': 'image/png',
            'jpg': 'image/jpeg',
            'jpeg': 'image/jpeg',
            'gif': 'image/gif',
          };
          const contentType = mimeTypes[ext] || 'application/octet-stream';
          
          attachments.push({
            filename: fileName,
            content: buffer,
            contentType,
          });
          
          console.log(`✅ [发送API] 附件下载成功: ${fileName} (${buffer.length} bytes, ${contentType})`);
        }
      } catch (e) {
        console.error('[发送API] 处理附件异常:', path, e);
      }
    }

    // 4. 准备产品数据
    const rfqItems = (rfq.rfq_items || []).map((item: any) => ({
      product_name: item.product_name,
      description: item.description,
      quantity: item.quantity,
      unit: item.unit || 'PCS'
    }));

    // 5. 获取EmailService实例
    const emailService = await EmailService.getInstance();

    // 6. 遍历供应商发送邮件
    const results: Array<{ supplierId: string; supplierName: string; email: string; success: boolean; error?: string }> = [];

    for (const rec of (rfq.rfq_suppliers || [])) {
      const supplier = rec.suppliers;
      if (!supplier) continue;

      // 获取邮箱地址（优先联系人邮箱）
      let recipientEmail = '';
      let emailSource = '';
      const contacts = supplier.supplier_contacts || [];

      // 1️⃣ 优先使用主要联系人邮箱
      const primaryContact = contacts.find((c: any) => c.is_primary && c.email);
      if (primaryContact?.email) {
        recipientEmail = primaryContact.email;
        emailSource = 'primary_contact';
        console.log(`📧 [统一发送API] [供应商 ${supplier.name}] 使用主要联系人邮箱: ${recipientEmail}`);
      }
      // 2️⃣ 如果没有主要联系人，使用任意联系人邮箱
      else {
        const contactWithEmail = contacts.find((c: any) => c.email);
        if (contactWithEmail?.email) {
          recipientEmail = contactWithEmail.email;
          emailSource = 'contact';
          console.log(`📧 [统一发送API] [供应商 ${supplier.name}] 使用联系人邮箱: ${recipientEmail}`);
        }
        // ❌ 不再使用公司邮箱
        else {
          console.warn(`⚠️ [统一发送API] [供应商 ${supplier.name}] 没有联系人邮箱，跳过发送`);
          results.push({
            supplierId: supplier.id,
            supplierName: supplier.name,
            email: '',
            success: false,
            error: '没有联系人邮箱'
          });
          continue;
        }
      }

      if (!recipientEmail) {
        results.push({
          supplierId: supplier.id,
          supplierName: supplier.name,
          email: '',
          success: false,
          error: '没有有效邮箱'
        });
        continue;
      }

      // 7. 生成邮件HTML
      const greeting = userSettings?.rfq_email_greeting || `尊敬的 {supplier_name}，您好！`;
      const intro = userSettings?.rfq_email_intro || `我们诚挚邀请贵公司为我们提供以下产品的报价。`;
      const closing = userSettings?.rfq_email_closing || `如有任何疑问，请随时与我们联系。期待您的回复！`;
      const signature = userSettings?.rfq_email_signature || `此致\n敬礼`;
      const footer = userSettings?.rfq_email_footer || ``;
      const companyName = userSettings?.rfq_email_company_name || '贵公司';
      
      const itemsHtml = rfqItems.map((item: any) => `
        <tr>
          <td style="padding: 8px; border: 1px solid #ddd;">${item.product_name}</td>
          <td style="padding: 8px; border: 1px solid #ddd;">${item.description || '-'}</td>
          <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">${item.quantity} ${item.unit}</td>
        </tr>
      `).join('');
      
      const emailHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <div style="max-width: 800px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #2c3e50; border-bottom: 2px solid #3498db; padding-bottom: 10px;">
              RFQ ${rfq.rfq_number}
            </h2>
            
            <p>${greeting.replace('{supplier_name}', supplier.name_cn || supplier.name || '供应商').replace('{company_name}', companyName)}</p>
            <p>${intro}</p>
            
            <div style="margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse;">
                <tr style="background-color: #f8f9fa;">
                  <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">RFQ标题</td>
                  <td style="padding: 8px; border: 1px solid #ddd;">${rfq.title || rfq.rfq_number}</td>
                </tr>
                ${rfq.description ? `
                <tr>
                  <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">项目描述</td>
                  <td style="padding: 8px; border: 1px solid #ddd; white-space: pre-line;">${rfq.description}</td>
                </tr>
                ` : ''}
                <tr style="background-color: #f8f9fa;">
                  <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">发布日期</td>
                  <td style="padding: 8px; border: 1px solid #ddd;">${rfq.issue_date}</td>
                </tr>
                <tr>
                  <td style="padding: 8px; border: 1px solid #ddd; font-weight: bold;">回复截止日期</td>
                  <td style="padding: 8px; border: 1px solid #ddd;">${rfq.response_deadline}</td>
                </tr>
              </table>
            </div>
            
            <h3 style="color: #2c3e50;">产品清单</h3>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <thead>
                <tr style="background-color: #3498db; color: white;">
                  <th style="padding: 10px; border: 1px solid #ddd; text-align: left;">产品名称</th>
                  <th style="padding: 10px; border: 1px solid #ddd; text-align: left;">描述</th>
                  <th style="padding: 10px; border: 1px solid #ddd; text-align: right;">数量</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>
            
            ${rfq.special_instructions ? `
            <div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
              <h4 style="margin-top: 0; color: #856404;">特殊说明</h4>
              <p style="margin-bottom: 0;">${rfq.special_instructions}</p>
            </div>
            ` : ''}
            
            <p>${closing}</p>
            <p style="white-space: pre-line;">${signature}</p>
            
            ${footer ? `<div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 12px;">${footer}</div>` : ''}
          </div>
        </body>
        </html>
      `;
      
      // 8. 生成邮件主题
      const subject = (userSettings?.rfq_email_subject || '报价邀请函: {rfq_number}')
        .replace('{rfq_number}', rfq.rfq_number)
        .replace('{project_number}', rfq.projects?.project_number || '')
        .replace('{project_name}', rfq.projects?.name || '');
      
      // 9. 发送邮件
      try {
        console.log(`[统一发送API] 发送邮件给 ${supplier.name} (${recipientEmail}, 来源: ${emailSource})`);

        const result = await emailService.sendEmail({
          to: recipientEmail,
          subject: `[RFQ] ${subject}`,
          html: emailHtml,
          attachments
        });

        // 8. 更新发送状态
        if (result.success) {
          console.log(`✅ [统一发送API] [供应商 ${supplier.name}] 邮件发送成功`);
          await supabase
            .from('rfq_suppliers')
            .update({
              send_status: 'sent',
              sent_at: new Date().toISOString(),
            })
            .eq('rfq_id', rfqId)
            .eq('supplier_id', supplier.id);

          results.push({
            supplierId: supplier.id,
            supplierName: supplier.name,
            email: recipientEmail,
            success: true
          });
        } else {
          console.error(`❌ [统一发送API] [供应商 ${supplier.name}] 邮件发送失败: ${result.error}`);
          await supabase
            .from('rfq_suppliers')
            .update({
              send_status: 'failed',
              sent_at: null,
              notes: result.error || 'Failed to send email',
            })
            .eq('rfq_id', rfqId)
            .eq('supplier_id', supplier.id);

          results.push({
            supplierId: supplier.id,
            supplierName: supplier.name,
            email: recipientEmail,
            success: false,
            error: result.error
          });
        }
      } catch (error: any) {
        console.error(`❌ [统一发送API] [供应商 ${supplier.name}] 发送异常:`, error);
        
        await supabase
          .from('rfq_suppliers')
          .update({
            send_status: 'failed',
            sent_at: null,
            notes: error.message || 'Error sending email',
          })
          .eq('rfq_id', rfqId)
          .eq('supplier_id', supplier.id);

        results.push({
          supplierId: supplier.id,
          supplierName: supplier.name,
          email: recipientEmail,
          success: false,
          error: error.message
        });
      }
    }

    // 9. 更新 RFQ 状态
    const successCount = results.filter(r => r.success).length;
    const failedCount = results.filter(r => !r.success).length;

    // 如果至少有一封邮件发送成功，更新 RFQ 状态为 'sent'
    if (successCount > 0) {
      const { error: updateError } = await supabase
        .from('rfqs')
        .update({ 
          status: 'sent',
          sent_at: new Date().toISOString()
        })
        .eq('id', rfqId);

      if (updateError) {
        console.error('❌ 更新RFQ状态失败:', updateError);
      } else {
        console.log('✅ RFQ状态已更新为 sent');
      }
    }

    console.log(`[统一发送API] 发送完成: 成功 ${successCount}, 失败 ${failedCount}`);

    return NextResponse.json({
      success: true,
      message: `已发送 ${successCount} 封邮件，${failedCount} 封失败`,
      results,
      summary: {
        total: results.length,
        success: successCount,
        failed: failedCount
      }
    });

  } catch (error: any) {
    console.error('[统一发送API] 错误:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send emails' },
      { status: 500 }
    );
  }
}
