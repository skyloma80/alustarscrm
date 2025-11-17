import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import { EmailService } from '@/lib/services/email-service';

/**
 * POST /api/cost-budgets/[id]/inquire
 * 发送费用询价请求
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const body = await request.json();

    const {
      budget_item_ids, // 需要询价的费用项ID列表
      inquiry_type, // 询价类型：EMAIL, WECHAT, PHONE
      supplier_type, // 供应商类型
      supplier_name,
      contact_person,
      contact_method, // 联系方式（邮箱、微信、电话）
      custom_message // 自定义询价内容
    } = body;

    // 验证必填字段
    if (!budget_item_ids || budget_item_ids.length === 0) {
      return NextResponse.json(
        { error: 'budget_item_ids is required' },
        { status: 400 }
      );
    }

    // 获取费用预算信息
    const { data: budget, error: budgetError } = await supabase
      .from('cost_budgets')
      .select('*')
      .eq('id', id)
      .single();

    if (budgetError || !budget) {
      return NextResponse.json(
        { error: 'Cost budget not found' },
        { status: 404 }
      );
    }

    // 获取需要询价的费用项
    const { data: budgetItems, error: itemsError } = await supabase
      .from('cost_budget_items')
      .select('*')
      .in('id', budget_item_ids);

    if (itemsError || !budgetItems || budgetItems.length === 0) {
      return NextResponse.json(
        { error: 'Budget items not found' },
        { status: 404 }
      );
    }

    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 准备询价内容
    const inquiryDetails = {
      incoterm: budget.incoterm,
      port_of_loading: budget.port_of_loading,
      port_of_discharge: budget.port_of_discharge,
      shipping_method: budget.shipping_method,
      container_type: budget.container_type,
      total_weight: budget.total_weight,
      total_volume: budget.total_volume,
      items: budgetItems.map(item => ({
        name: item.item_name,
        code: item.item_code,
        category: item.category,
        current_estimate: item.amount,
        currency: item.currency,
        notes: item.notes
      }))
    };

    // 创建询价记录
    const inquiryRecords = [];
    for (const item of budgetItems) {
      const { data: inquiry, error: inquiryError } = await supabase
        .from('cost_inquiry_records')
        .insert({
          budget_item_id: item.id,
          inquiry_type,
          supplier_type,
          supplier_name,
          contact_person,
          contact_method,
          inquiry_content: custom_message || generateInquiryContent(item, budget),
          inquiry_details: inquiryDetails,
          status: 'PENDING',
          created_by: user.id
        })
        .select()
        .single();

      if (inquiryError) {
        console.error('Error creating inquiry record:', inquiryError);
        continue;
      }

      inquiryRecords.push(inquiry);

      // 更新费用项状态为"已询价"
      await supabase
        .from('cost_budget_items')
        .update({ status: 'INQUIRED' })
        .eq('id', item.id);
    }

    // 如果是邮件询价，发送邮件
    if (inquiry_type === 'EMAIL' && contact_method) {
      try {
        const emailContent = generateInquiryEmailContent(budgetItems, budget, custom_message);
        
        const emailService = await EmailService.getInstance();
        await emailService.sendEmail({
          to: contact_method,
          subject: `费用询价 - ${supplier_type} - ${budget.reference_type}`,
          html: emailContent
        });

        console.log(`Inquiry email sent to ${contact_method}`);
      } catch (emailError) {
        console.error('Error sending inquiry email:', emailError);
        // 邮件发送失败不影响询价记录创建
      }
    }

    return NextResponse.json({
      success: true,
      data: inquiryRecords,
      message: `已创建 ${inquiryRecords.length} 条询价记录${inquiry_type === 'EMAIL' ? '，邮件已发送' : ''}`
    });

  } catch (error: any) {
    console.error('Error in POST /api/cost-budgets/[id]/inquire:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * 生成询价内容
 */
function generateInquiryContent(item: any, budget: any): string {
  return `
您好！

我们正在进行一个外贸出口项目的费用预算，需要询价以下费用：

费用项目：${item.item_name}
费用类别：${item.category}

项目信息：
- 贸易条款：${budget.incoterm}
- 装运港：${budget.port_of_loading}
- 目的港：${budget.port_of_discharge}
- 运输方式：${budget.shipping_method}
- 集装箱类型：${budget.container_type || '待定'}
- 总重量：${budget.total_weight} kg
- 总体积：${budget.total_volume} m³

请提供您的报价，包括：
1. 单价和总价
2. 计费单位
3. 有效期
4. 付款条件
5. 其他相关说明

期待您的回复，谢谢！
  `.trim();
}

/**
 * 生成询价邮件内容（HTML格式）
 */
function generateInquiryEmailContent(items: any[], budget: any, customMessage?: string): string {
  const itemsHtml = items.map(item => `
    <tr>
      <td style="padding: 8px; border: 1px solid #ddd;">${item.item_name}</td>
      <td style="padding: 8px; border: 1px solid #ddd;">${item.category}</td>
      <td style="padding: 8px; border: 1px solid #ddd;">${item.currency} ${item.amount || '-'}</td>
      <td style="padding: 8px; border: 1px solid #ddd;">${item.notes || '-'}</td>
    </tr>
  `).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 800px; margin: 0 auto; padding: 20px; }
        .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background-color: #f9fafb; }
        .info-table { width: 100%; border-collapse: collapse; margin: 15px 0; }
        .info-table th, .info-table td { padding: 8px; border: 1px solid #ddd; text-align: left; }
        .info-table th { background-color: #f3f4f6; font-weight: bold; }
        .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h2>费用询价请求</h2>
        </div>
        
        <div class="content">
          <p>您好！</p>
          
          ${customMessage ? `<p>${customMessage}</p>` : '<p>我们正在进行一个外贸出口项目的费用预算，需要询价以下费用项目：</p>'}
          
          <h3>项目基本信息</h3>
          <table class="info-table">
            <tr>
              <th>贸易条款</th>
              <td>${budget.incoterm || '-'}</td>
              <th>运输方式</th>
              <td>${budget.shipping_method || '-'}</td>
            </tr>
            <tr>
              <th>装运港</th>
              <td>${budget.port_of_loading || '-'}</td>
              <th>目的港</th>
              <td>${budget.port_of_discharge || '-'}</td>
            </tr>
            <tr>
              <th>总重量</th>
              <td>${budget.total_weight ? budget.total_weight + ' kg' : '-'}</td>
              <th>总体积</th>
              <td>${budget.total_volume ? budget.total_volume + ' m³' : '-'}</td>
            </tr>
            <tr>
              <th>集装箱类型</th>
              <td>${budget.container_type || '-'}</td>
              <th>货值</th>
              <td>${budget.currency || 'USD'} ${budget.total_value || '-'}</td>
            </tr>
          </table>
          
          <h3>需要询价的费用项</h3>
          <table class="info-table">
            <thead>
              <tr>
                <th>费用项目</th>
                <th>费用类别</th>
                <th>当前预估</th>
                <th>备注</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>
          
          <h3>请提供以下信息</h3>
          <ul>
            <li>详细报价（单价和总价）</li>
            <li>计费单位和计算方式</li>
            <li>报价有效期</li>
            <li>付款条件</li>
            <li>其他相关说明或条款</li>
          </ul>
          
          <p>请在收到邮件后尽快回复，感谢您的配合！</p>
        </div>
        
        <div class="footer">
          <p>此邮件由 WedoCRM 系统自动发送</p>
          <p>如有疑问，请联系发件人</p>
        </div>
      </div>
    </body>
    </html>
  `;
}
