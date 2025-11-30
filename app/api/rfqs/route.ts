import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { EmailService } from '@/lib/services/email-service';

interface Contact {
  id: string;
  email: string | null;
  is_primary: boolean;
}

interface SupplierInfo {
  id: string;
  name: string;
  email?: string | null;
  contacts?: Contact[];
  primary_contact_id?: string | null;
}

interface SupplierWithEmail {
  id: string;
  name: string;
  name_en?: string;
  supplier_number?: string;
  email: string;
}

// GET /api/rfqs - 获取RFQ列表
export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    
    const project_id = searchParams.get('project_id');
    const status = searchParams.get('status');

    let query = supabase
      .from('rfqs')
      .select(`
        *,
        projects:project_id (
          project_number,
          name,
          customer_name
        )
      `)
      .order('created_at', { ascending: false });

    if (project_id) {
      query = query.eq('project_id', project_id);
    }

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error fetching RFQs:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/rfqs - 创建新RFQ
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    
    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    // 检查 Content-Type 是否为 multipart/form-data
    const contentType = request.headers.get('content-type');
    let body: any = {};
    
    if (contentType && contentType.includes('multipart/form-data')) {
      // 处理 FormData
      const formData = await request.formData();
      body = Object.fromEntries(formData.entries());
      
      // 处理数组字段
      if (formData.getAll('supplier_ids[]').length > 0) {
        body.supplier_ids = formData.getAll('supplier_ids[]');
      }
      
      // 处理项目（完整字段）
      const items = [];
      let index = 0;
      while (formData.has(`items[${index}][product_name]`)) {
        const targetPrice = formData.get(`items[${index}][target_price]`);
        items.push({
          product_name: formData.get(`items[${index}][product_name]`),
          product_name_cn: formData.get(`items[${index}][product_name_cn]`) || '',
          description: formData.get(`items[${index}][description]`) || '',
          sku: formData.get(`items[${index}][sku]`) || '',
          part_number: formData.get(`items[${index}][part_number]`) || '',
          quantity: parseInt(formData.get(`items[${index}][quantity]`) as string) || 0,
          unit: formData.get(`items[${index}][unit]`) || 'PCS',
          target_price: targetPrice ? parseFloat(targetPrice as string) : null,
          currency: formData.get(`items[${index}][currency]`) || 'USD',
          remarks: formData.get(`items[${index}][remarks]`) || ''
        });
        index++;
      }
      if (items.length > 0) {
        body.items = items;
      }

      // 🔍 LOG: FormData 中解析的产品明细
      console.log('\n========== RFQ 创建 - FormData 解析结果 ==========');
      console.log('产品明细数量:', items.length);
      console.log('产品明细内容:', JSON.stringify(items, null, 2));
      console.log('==================================================\n');
      
      // 处理文件
      const files = formData.getAll('files') as File[];
      if (files.length > 0) {
        body.files = files;
      }
      
      // 处理 Supabase 文件
      const supabaseFiles = formData.getAll('supabaseFiles');
      if (supabaseFiles.length > 0) {
        try {
          const parsedFiles = [];
          for (const file of supabaseFiles) {
            try {
              let content: string;
              if (typeof file === 'string') {
                content = file;
              } else if (file instanceof File) {
                content = await file.text();
              } else {
                continue;
              }
              parsedFiles.push(JSON.parse(content));
            } catch (e) {
              console.error('解析 Supabase 文件数据失败:', e);
            }
          }
          body.supabaseFiles = parsedFiles.flat();
        } catch (e) {
          console.error('处理 Supabase 文件时出错:', e);
          body.supabaseFiles = [];
        }
      }
    } else {
      // 处理 JSON 请求
      body = await request.json();
    }

    // 生成RFQ编号 (格式: RFQ-YYYY-NNNNN) - 带重复检查和重试
    const currentYear = new Date().getFullYear();
    let rfqNumber: string = '';
    
    // 首先查询当年最大的 RFQ 编号
    const { data: lastRfqs, error: queryError } = await supabase
      .from('rfqs')
      .select('rfq_number')
      .like('rfq_number', `RFQ-${currentYear}-%`)
      .order('rfq_number', { ascending: false })
      .limit(1);

    let startNum = 1;
    
    if (queryError) {
      console.error('Error querying last RFQ:', queryError);
      // 如果查询失败，使用随机起始数
      startNum = Math.floor(Math.random() * 90000) + 10000;
    } else if (lastRfqs && lastRfqs.length > 0) {
      // 从最后一个编号中提取序号
      const match = lastRfqs[0].rfq_number.match(/RFQ-(\d{4})-(\d{5})/);
      if (match) {
        startNum = parseInt(match[2]) + 1;
      }
    }

    // 尝试生成唯一编号，最多尝试 20 次
    const maxAttempts = 20;
    for (let attempts = 0; attempts < maxAttempts; attempts++) {
      const currentNum = startNum + attempts;
      const candidateNumber = `RFQ-${currentYear}-${String(currentNum).padStart(5, '0')}`;
      
      // 检查编号是否已存在
      const { data: existingRfq, error: checkError } = await supabase
        .from('rfqs')
        .select('rfq_number')
        .eq('rfq_number', candidateNumber)
        .maybeSingle();

      if (checkError) {
        console.error('Error checking RFQ number:', checkError);
        continue; // 跳过这次，尝试下一个编号
      }

      if (!existingRfq) {
        // 编号不存在，可以使用
        rfqNumber = candidateNumber;
        console.log(`🔢 生成 RFQ 编号: ${rfqNumber} (尝试 ${attempts + 1} 次)`);
        break;
      } else {
        // 编号已存在，继续尝试下一个编号
        if (attempts < 5) {
          console.warn(`⚠️  RFQ 编号 ${candidateNumber} 已存在，尝试下一个... (${attempts + 1}/${maxAttempts})`);
        }
      }
    }

    if (!rfqNumber) {
      throw new Error(`无法生成唯一的 RFQ 编号（已尝试 ${maxAttempts} 次），请稍后重试`);
    }

    // 处理附件 - 上传本地文件到 Supabase 存储
    const attachmentUrls: string[] = [];
    if (body.files && body.files.length > 0) {
      for (const file of body.files) {
        try {
          const fileExt = file.name.split('.').pop();
          const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
          const filePath = `rfq_attachments/${body.project_id}/${fileName}`;

          // 上传文件到存储
          const { error: uploadError } = await supabase.storage
            .from('documents')
            .upload(filePath, file);

          if (uploadError) {
            console.error('Error uploading file:', uploadError);
            continue;
          }

          // 获取公共 URL
          const { data: { publicUrl } } = supabase.storage
            .from('documents')
            .getPublicUrl(filePath);

          attachmentUrls.push(publicUrl);
        } catch (error) {
          console.error('Error processing uploaded file:', error);
        }
      }
    }

    // 准备附件列表用于邮件发送
    const emailAttachments: Array<{
      name: string;
      path: string;
      type: string;
      size: number;
    }> = [];
    
    // 添加 Supabase 文件
    if (body.supabaseFiles && body.supabaseFiles.length > 0) {
      for (const file of body.supabaseFiles) {
        emailAttachments.push({
          name: file.name,
          path: file.path,
          type: file.type || 'application/octet-stream',
          size: file.size || 0
        });
      }
    }

    // Create RFQ record with initial status as 'draft' if status is 'sent'
    // We'll update it to 'sent' only after emails are successfully sent
    const initialStatus = body.status === 'sent' ? 'draft' : (body.status || 'draft');
    
    const rfqData = {
      project_id: body.project_id,
      rfq_number: rfqNumber,
      title: body.title,
      description: body.description,
      issue_date: body.issue_date || new Date().toISOString().split('T')[0],
      response_deadline: body.response_deadline,
      required_by_date: body.required_by_date,
      expected_delivery_date: body.expected_delivery_date,
      // items 字段已移除，产品明细存储在 rfq_items 表中
      currency: body.currency || 'USD',
      incoterm: body.incoterm,
      payment_terms: body.payment_terms,
      port_of_loading: body.port_of_loading,
      port_of_destination: body.port_of_destination,
      special_instructions: body.special_instructions,
      attachments: [...attachmentUrls, ...(body.attachments || [])],
      status: initialStatus,
      created_by: user.id,
      sent_at: null, // Will be set after successful email sending
    };

    // 🔍 LOG: 准备保存 RFQ 主记录
    console.log('\n========== 保存 RFQ 主记录 ==========');
    console.log('RFQ 编号:', rfqNumber);
    console.log('标题:', body.title);
    console.log('产品明细数量:', body.items?.length || 0);
    console.log('=====================================\n');

    const { data: rfq, error: rfqError } = await supabase
      .from('rfqs')
      .insert(rfqData)
      .select()
      .single();

    if (rfqError) {
      console.error('\n❌ Error creating RFQ record:', rfqError);
      throw rfqError;
    }

    console.log('✅ RFQ 主记录保存成功, ID:', rfq.id, '\n');

    // 创建 rfq_items 表记录（关系型数据，包含完整的 SKU 和 Part Number）
    if (body.items && body.items.length > 0) {
      const rfqItems = body.items.map((item: any, index: number) => ({
        rfq_id: rfq.id,
        product_id: item.product_id || null,
        product_name: item.product_name,
        product_name_cn: item.product_name_cn || null,
        description: item.description || null,
        sku: item.sku || null,
        part_number: item.part_number || null,
        quantity: item.quantity,
        unit: item.unit || 'PCS',
        target_price: item.target_price || null,
        currency: item.currency || body.currency || 'USD',
        required_specs: item.required_specs || null,
        sort_order: index,
        remarks: item.remarks || null,
      }));

      // 🔍 LOG: 准备插入 rfq_items 表
      console.log('\n========== 保存产品明细到 rfq_items 表 ==========');
      console.log('RFQ ID:', rfq.id);
      console.log('产品记录数量:', rfqItems.length);
      console.log('产品记录详情:');
      rfqItems.forEach((item: any, idx: number) => {
        console.log(`  [${idx + 1}] ${item.product_name}`);
        console.log(`      - SKU: ${item.sku || '(空)'}`);
        console.log(`      - Part Number: ${item.part_number || '(空)'}`);
        console.log(`      - 数量: ${item.quantity} ${item.unit}`);
      });
      console.log('================================================\n');

      const { error: itemsError } = await supabase
        .from('rfq_items')
        .insert(rfqItems);

      if (itemsError) {
        console.error('\n❌ Error creating RFQ items:', itemsError);
        // 如果产品明细创建失败，删除已创建的 RFQ 记录以保持数据一致性
        await supabase.from('rfqs').delete().eq('id', rfq.id);
        throw new Error('Failed to create RFQ items: ' + itemsError.message);
      }

      // 🔍 LOG: 产品明细保存成功
      console.log('\n✅ 产品明细保存成功');
      console.log(`   已保存 ${rfqItems.length} 条产品记录到 rfq_items 表\n`);
    } else {
      // 🔍 LOG: 没有产品明细
      console.log('\n⚠️  警告: 没有产品明细数据');
      console.log('   body.items:', body.items);
      console.log('');
    }

    // 获取供应商信息（包含邮箱）- 无论状态如何都应该创建供应商关联记录
    interface SupplierWithEmail {
      id: string;
      name: string;
      name_en: string;
      supplier_number: string;
      email: string;
    }

    let suppliers: SupplierWithEmail[] = [];
    let allSupplierIds: string[] = [];

    // 无论状态如何，只要有supplier_ids就创建关联记录
    if (body.supplier_ids && body.supplier_ids.length > 0) {
      allSupplierIds = body.supplier_ids;
      
      const { data: supplierData, error: supplierError } = await supabase
        .from('suppliers')
        .select(`
          id, 
          name,
          name_cn,
          email,
          supplier_number,
          supplier_contacts (
            id,
            name,
            email,
            phone,
            is_primary
          )
        `)
        .in('id', body.supplier_ids);

      if (supplierError) {
        console.error('Error fetching suppliers:', supplierError);
        throw supplierError;
      }

      // 处理供应商数据，获取最佳可用邮箱
      suppliers = (supplierData || []).map(supplier => {
        const supplierId = supplier.id;
        const contacts = supplier.supplier_contacts || [];
        
        // 首先尝试获取主要联系人的邮箱
        const primaryContact = contacts.find(c => c.is_primary);
        if (primaryContact?.email) {
          return {
            id: supplierId,
            name: supplier.name_cn || supplier.name,
            name_en: supplier.name,
            supplier_number: supplier.supplier_number,
            email: primaryContact.email
          };
        }
        
        // 如果没有主要联系人或主要联系人没有邮箱，则尝试获取任何有邮箱的联系人
        const contactWithEmail = contacts.find(c => c.email);
        if (contactWithEmail?.email) {
          return {
            id: supplierId,
            name: supplier.name_cn || supplier.name,
            name_en: supplier.name,
            supplier_number: supplier.supplier_number,
            email: contactWithEmail.email
          };
        }
        
        // 最后回退到供应商自己的邮箱（如果存在）
        return {
          id: supplierId,
          name: supplier.name_cn || supplier.name,
          name_en: supplier.name,
          supplier_number: supplier.supplier_number,
          email: supplier.email || ''
        };
      }).filter((supplier): supplier is SupplierWithEmail => !!supplier.email); // 过滤掉没有邮箱的供应商

      // 为所有供应商创建关联记录，无论RFQ状态如何
      const supplierRecords = allSupplierIds.map((supplierId) => ({
        rfq_id: rfq.id,
        supplier_id: supplierId,
        send_status: 'pending',
        sent_at: null,
      }));

      const { error: supplierRecordError } = await supabase
        .from('rfq_suppliers')
        .insert(supplierRecords);

      if (supplierRecordError) {
        console.error('Error creating supplier records:', supplierRecordError);
        throw supplierRecordError;
      }
    }

    // If status is 'sent', send emails to all suppliers
    if (body.status === 'sent' && suppliers.length > 0) {
      try {
        const emailService = await EmailService.getInstance();
        const { data: userSettings } = await supabase
          .from('user_settings')
          .select('rfq_email_subject, rfq_email_company_name, rfq_email_greeting, rfq_email_intro, rfq_email_closing, rfq_email_signature, rfq_email_footer')
          .eq('user_id', user.id)
          .single();

        // 获取 RFQ 产品明细
        const { data: rfqItems } = await supabase
          .from('rfq_items')
          .select('*')
          .eq('rfq_id', rfq.id)
          .order('sort_order');

        // Send emails to each supplier
        const emailPromises = suppliers.map(async (supplier) => {
          try {
            // Send email using the email service
            const result = await emailService.sendRfqToSupplier(
              supplier.email,
              {
                rfqNumber: rfq.rfq_number,
                issueDate: rfq.issue_date,
                responseDeadline: rfq.response_deadline,
                items: rfqItems || [],
                specialInstructions: rfq.special_instructions,
                attachments: emailAttachments,
              },
              {
                companyName: userSettings?.rfq_email_company_name || '贵公司',
                subject: userSettings?.rfq_email_subject || '报价邀请函: {rfq_number}',
                greeting: userSettings?.rfq_email_greeting,
                intro: userSettings?.rfq_email_intro,
                closing: userSettings?.rfq_email_closing,
                signature: userSettings?.rfq_email_signature,
                footer: userSettings?.rfq_email_footer,
              }
            );

            // Update supplier record based on email sending result
            const updateData: any = {
              send_status: result.success ? 'sent' : 'failed',
              sent_at: result.success ? new Date().toISOString() : null,
            };

            if (!result.success) {
              updateData.notes = result.error || 'Failed to send email';
            }

            await supabase
              .from('rfq_suppliers')
              .update(updateData)
              .eq('rfq_id', rfq.id)
              .eq('supplier_id', supplier.id);

            return { success: result.success, supplierId: supplier.id, error: result.error };
          } catch (error: any) {
            console.error(`Error sending email to ${supplier.email}:`, error);
            
            // Update supplier record with error
            await supabase
              .from('rfq_suppliers')
              .update({
                send_status: 'failed',
                notes: error.message || 'Error sending email',
              })
              .eq('rfq_id', rfq.id)
              .eq('supplier_id', supplier.id);

            return { success: false, supplierId: supplier.id, error: error.message };
          }
        });

        // Wait for all emails to be sent
        const results = await Promise.all(emailPromises);
        const failedEmails = results.filter(r => !r.success);

        // Update RFQ status based on email sending results
        if (failedEmails.length === 0) {
          // All emails sent successfully
          await supabase
            .from('rfqs')
            .update({ 
              status: 'sent',
              sent_at: new Date().toISOString()
            })
            .eq('id', rfq.id);
        } else if (failedEmails.length === results.length) {
          // All emails failed
          await supabase
            .from('rfqs')
            .update({ 
              status: 'draft',
              sent_at: null
            })
            .eq('id', rfq.id);
          
          throw new Error('Failed to send emails to all suppliers');
        } else {
          // Some emails failed, some succeeded - keep as 'sent' since at least one succeeded
          await supabase
            .from('rfqs')
            .update({ 
              status: 'sent',
              sent_at: new Date().toISOString()
            })
            .eq('id', rfq.id);
          
          console.warn('Some emails failed to send:', failedEmails);
        }
      } catch (error: any) {
        console.error('Error in email sending process:', error);
        // Don't throw the error here, we've already updated the status
      }
    }

    console.log('Successfully created RFQ:', rfq.id);
    return NextResponse.json(rfq, { status: 201 });
  } catch (error: any) {
    console.error('Error in RFQ creation process:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
      ...(error.response && { response: error.response })
    });
    return NextResponse.json({ 
      error: error.message || 'Failed to create RFQ',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500 });
  }
}
