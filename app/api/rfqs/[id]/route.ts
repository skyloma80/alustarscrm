import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// GET /api/rfqs/[id] - 获取单个RFQ详情
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('rfq_records')
      .select(`
        *,
        projects:project_id (
          project_number,
          name,
          customer_id,
          customer_name
        ),
        rfq_supplier_records (
          *,
          suppliers:supplier_id (
            supplier_number,
            name,
            name_cn,
            email,
            phone
          )
        )
      `)
      .eq('id', params.id)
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
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const updateData: any = {
      ...body,
      updated_at: new Date().toISOString(),
    };

    // 如果状态改为Sent，更新sent_at
    if (body.status === 'Sent' && body.status !== body.old_status) {
      updateData.sent_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from('rfq_records')
      .update(updateData)
      .eq('id', params.id)
      .select()
      .single();

    if (error) throw error;

    // 如果更新了供应商列表
    if (body.supplier_ids) {
      // 获取现有的供应商记录
      const { data: existingSuppliers } = await supabase
        .from('rfq_supplier_records')
        .select('supplier_id')
        .eq('rfq_id', params.id);

      const existingIds = existingSuppliers?.map((s: any) => s.supplier_id) || [];
      const newIds = body.supplier_ids;

      // 删除不在新列表中的供应商
      const toDelete = existingIds.filter((id: string) => !newIds.includes(id));
      if (toDelete.length > 0) {
        await supabase
          .from('rfq_supplier_records')
          .delete()
          .eq('rfq_id', params.id)
          .in('supplier_id', toDelete);
      }

      // 添加新的供应商
      const toAdd = newIds.filter((id: string) => !existingIds.includes(id));
      if (toAdd.length > 0) {
        const newRecords = toAdd.map((supplierId: string) => ({
          rfq_id: params.id,
          supplier_id: supplierId,
          send_status: body.status === 'Sent' ? 'Sent' : 'Pending',
          sent_at: body.status === 'Sent' ? new Date().toISOString() : null,
        }));

        await supabase
          .from('rfq_supplier_records')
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
      .from('rfq_records')
      .delete()
      .eq('id', params.id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting RFQ:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
