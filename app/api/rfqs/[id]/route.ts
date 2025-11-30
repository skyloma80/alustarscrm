import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { EmailService } from '@/lib/services/email-service';

const SUPABASE_DOCS_BUCKET = 'documents';

// GET /api/rfqs/[id] - 获取单个RFQ详情
/**
 * Next.js App Router 动态 API 路由参数正确读取写法，直接 context.params.id
 */
export async function GET(
  request: Request,
  context: { params: { id: string } }
) {
  const params = await context.params;
  const id = params.id;
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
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
          *,
          suppliers:supplier_id (
            supplier_number,
            name,
            name_cn,
            email,
            phone
          )
        ),
        rfq_items (
          id,
          product_id,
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
      .eq('id', id)
      .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error fetching RFQ:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH /api/rfqs/[id] - 更新RFQ
export async function PATCH(
  request: Request,
  context: { params: { id: string } }
) {
  const params = await context.params;
  const id = params.id;
  try {
    const supabase = await createClient();
    const body = await request.json();

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 从body中移除old_status，它不是数据库字段
    const { old_status, ...updateFields } = body;
    
    const updateData: any = {
      ...updateFields,
      updated_at: new Date().toISOString(),
    };

    // 如果状态改为Sent，更新sent_at
    let rfqJustSent = false;
    if (body.status === 'Sent' && body.status !== old_status) {
      updateData.sent_at = new Date().toISOString();
      rfqJustSent = true;
    }

    const { data, error } = await supabase
      .from('rfqs')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // 【核心补充】当 RFQ 状态为Sent时，自动批量邮件通知供应商并附带附件
    /**
     * 若刚从 Draft → Sent，自动批量给所有供应商发邮件，并附全部附件
     */
    if (rfqJustSent) {
      try {
        /**
         * 读取 RFQ 供应商、项目信息、附件列表
         */
        const { data: rfqDetail, error: rfqDetailError } = await supabase
          .from('rfqs')
          .select(`*, projects:project_id (project_number, name), rfq_suppliers (*, suppliers:supplier_id (email, name, name_cn))`)
          .eq('id', id)
          .single();
        if (rfqDetailError || !rfqDetail) throw new Error('RFQ not found or failed to load suppliers');

        // 从body.attachments或rfqDetail.attachments读取附件
        let docList = Array.isArray(body.attachments) && body.attachments.length > 0 
          ? body.attachments 
          : (Array.isArray((rfqDetail as any).attachments) ? (rfqDetail as any).attachments : []);
        docList = docList.filter((a: any) => !!a && !!a.name && !!a.path && !!a.type);
        console.log('[RFQ PATCH][过滤后 attachments]', docList);
        /**
         * 后续流程与docList一致，严禁再fallback/db auto查找，
         * 附件链闭环由前端、表单决定
         */
        let attachments = [];
        for (const doc of docList) {
          if (!doc.path) {
            console.error('[RFQ邮件][下载前] 跳过无效附件', doc);
            continue;
          }
          if (!doc.path.startsWith('projects/')) {
            console.error('[RFQ邮件][下载前] 跳过非法路径附件:', doc.path);
            continue;
          }
          try {
            const { data: fileData, error: downloadErr } = await supabase.storage
              .from(SUPABASE_DOCS_BUCKET)
              .download(doc.path);

            if (downloadErr || !fileData) {
              console.error('[RFQ邮件][下载失败] 文件无法读取', {
                path: doc.path, bucket: SUPABASE_DOCS_BUCKET, error: downloadErr
              });
              continue;
            }
            const buffer = Buffer.from(await fileData.arrayBuffer());
            if (!buffer || buffer.length === 0) {
              console.error('[RFQ邮件][buffer无效] 跳过空文件buffer：', doc.name, doc.path);
              continue;
            }
            console.log('[RFQ邮件][下载成功] name:', doc.name, 'type:', doc.type, 'size:', buffer.length);
            attachments.push({
              filename: doc.name,
              content: buffer,
              contentType: doc.type || 'application/octet-stream',
            });
          } catch (e) {
            console.error('[RFQ邮件][下载异常] 单文件处理失败', doc, e);
          }
        }
        attachments = attachments.filter(a => !!a && !!a.filename && !!a.content && a.content.length > 0);
        console.log('[RFQ邮件][预发送] 组装attachments（长度=%d）：', attachments.length, attachments.map((a: any) => (a ? (a.filename + ',type:' + a.contentType + ',size:' + (a.content?.length || 0)) : a)));
        // 邮件发送前打印全部参数
        const sendTasks: Promise<any>[] = [];
        (rfqDetail.rfq_suppliers || []).forEach((rec: any) => {
          const supplier = rec.suppliers;
          if (!supplier?.email) return;
          const mailToSend = {
            to: supplier.email,
            subject: `[RFQ] ${rfqDetail.projects?.project_number || ''} ${rfqDetail.projects?.name || ''} 报价邀请`,
            html: `<div style=\"font-family:Arial;margin-bottom:20px;\">尊敬的${supplier.name_cn || supplier.name || '供应商'}，您好！<br><br>您被邀请为项目【${rfqDetail.projects?.project_number || ''} - ${rfqDetail.projects?.name || ''}】报价。<br>请查收邮件附件下载详细报价需求和资料。<br><br>如有疑问请联系采购人员，谢谢配合！</div>`,
            attachments
          };
          console.log('[RFQ邮件][即将调用sendEmail参数]:', JSON.stringify({to: mailToSend.to, subject: mailToSend.subject, attachments: mailToSend.attachments.map(a => a.filename)}));
          sendTasks.push(
            EmailService.getInstance().then(instance => instance.sendEmail(mailToSend))
          );
        });
        await Promise.all(sendTasks);
        console.log('[RFQ邮件] 所有供应商发送完成');
      } catch (mailErr) {
        console.error('[RFQ邮件] 供应商邮件批量发送失败:', mailErr);
      }
    }

    // 如果更新了供应商列表
    if (body.supplier_ids) {
      // 获取现有的供应商记录
      const { data: existingSuppliers } = await supabase
        .from('rfq_suppliers')
        .select('supplier_id')
        .eq('rfq_id', id);

      const existingIds = existingSuppliers?.map((s: any) => s.supplier_id) || [];
      const newIds = body.supplier_ids;

      // 删除不在新列表中的供应商
      const toDelete = existingIds.filter((id: string) => !newIds.includes(id));
      if (toDelete.length > 0) {
        await supabase
          .from('rfq_suppliers')
          .delete()
          .eq('rfq_id', id)
          .in('supplier_id', toDelete);
      }

      // 添加新的供应商
      const toAdd = newIds.filter((id: string) => !existingIds.includes(id));
      if (toAdd.length > 0) {
        const newRecords = toAdd.map((supplierId: string) => ({
          rfq_id: id,
          supplier_id: supplierId,
          send_status: body.status === 'Sent' ? 'Sent' : 'Pending',
          sent_at: body.status === 'Sent' ? new Date().toISOString() : null,
        }));

        await supabase
          .from('rfq_suppliers')
          .insert(newRecords);
      }
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error updating RFQ:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/rfqs/[id] - 删除RFQ
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient();

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { error } = await supabase
      .from('rfqs')
      .delete()
      .eq('id', params.id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting RFQ:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
