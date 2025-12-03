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

    // 如果状态改为sent，更新sent_at
    let rfqJustSent = false;
    if (body.status === 'sent' && body.status !== old_status) {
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

        // 如果要发送邮件，返回提示使用统一的send API
        console.log('[RFQ更新] 检测到sendEmail=true，请前端调用 POST /api/rfqs/[id]/send 进行邮件发送');
        // 不在这里发送邮件，让前端调用统一的send API
      } catch (mailErr) {
        console.error('[RFQ邮件] 邮件发送失败:', mailErr);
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
          send_status: body.status === 'sent' ? 'sent' : 'pending',
          sent_at: body.status === 'sent' ? new Date().toISOString() : null,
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

// PUT /api/rfqs/[id] - 完整更新RFQ（包括items和suppliers）
export async function PUT(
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

    // 1. 更新 RFQ 基本信息
    const rfqData: any = {
      title: body.title,
      description: body.description,
      project_id: body.project_id,
      issue_date: body.issue_date,
      response_deadline: body.response_deadline,
      currency: body.currency,
      incoterm: body.incoterm,
      payment_terms: body.payment_terms,
      port_of_loading: body.port_of_loading,
      port_of_destination: body.port_of_destination,
      special_instructions: body.special_instructions,
      updated_at: new Date().toISOString(),
    };

    // 只在有值时添加可选日期字段
    if (body.required_by_date) {
      rfqData.required_by_date = body.required_by_date;
    }
    if (body.expected_delivery_date) {
      rfqData.expected_delivery_date = body.expected_delivery_date;
    }

    // 处理附件：将文件路径数组保存到 attachments 字段
    if (body.attachments && Array.isArray(body.attachments)) {
      rfqData.attachments = body.attachments;
      console.log(`📎 更新附件列表: ${body.attachments.length} 个文件`);
    }

    const { error: rfqError } = await supabase
      .from('rfqs')
      .update(rfqData)
      .eq('id', id);

    if (rfqError) throw rfqError;

    // 2. 更新 RFQ Items（先删除旧的，再插入新的）
    if (body.items && Array.isArray(body.items)) {
      // 删除现有 items
      const { error: deleteItemsError } = await supabase
        .from('rfq_items')
        .delete()
        .eq('rfq_id', id);

      if (deleteItemsError) throw deleteItemsError;

      // 插入新 items
      if (body.items.length > 0) {
        const itemsToInsert = body.items.map((item: any, index: number) => ({
          rfq_id: id,
          product_id: item.product_id || null,
          product_name: item.product_name,
          product_name_cn: item.product_name_cn || null,
          description: item.description || null,
          sku: item.sku || null,
          part_number: item.part_number || null,
          quantity: item.quantity,
          unit: item.unit,
          target_price: item.target_price || null,
          currency: item.currency || body.currency,
          required_specs: item.required_specs || null,
          sort_order: index,
          remarks: item.remarks || null,
        }));

        const { error: insertItemsError } = await supabase
          .from('rfq_items')
          .insert(itemsToInsert);

        if (insertItemsError) throw insertItemsError;
      }
    }

    // 3. 更新 RFQ Suppliers
    if (body.supplier_ids && Array.isArray(body.supplier_ids)) {
      // 获取现有的供应商记录
      const { data: existingSuppliers } = await supabase
        .from('rfq_suppliers')
        .select('supplier_id')
        .eq('rfq_id', id);

      const existingIds = existingSuppliers?.map((s: any) => s.supplier_id) || [];
      const newIds = body.supplier_ids;

      // 删除不在新列表中的供应商
      const toDelete = existingIds.filter((supplierId: string) => !newIds.includes(supplierId));
      if (toDelete.length > 0) {
        await supabase
          .from('rfq_suppliers')
          .delete()
          .eq('rfq_id', id)
          .in('supplier_id', toDelete);
      }

      // 添加新的供应商
      const toAdd = newIds.filter((supplierId: string) => !existingIds.includes(supplierId));
      if (toAdd.length > 0) {
        const newRecords = toAdd.map((supplierId: string) => ({
          rfq_id: id,
          supplier_id: supplierId,
          send_status: 'pending',
          sent_at: null,
        }));

        await supabase
          .from('rfq_suppliers')
          .insert(newRecords);
      }
    }

    // 4. 返回更新后的完整数据
    const { data: updatedRFQ, error: fetchError } = await supabase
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
            email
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

    if (fetchError) throw fetchError;

    return NextResponse.json(updatedRFQ);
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
