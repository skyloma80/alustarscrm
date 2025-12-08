import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// GET /api/purchase-orders/[id] - 获取单个PO详情
export async function GET(
  request: Request,
  context: { params: { id: string } }
) {
  const params = await context.params;
  const id = params.id;
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('purchase_orders')
      .select(`
        *,
        projects:project_id (
          project_number,
          name,
          customer_id,
          customer_name
        ),
        rfqs:rfq_id (
          rfq_number
        ),
        suppliers:supplier_id (
          id,
          name,
          name_cn,
          email,
          phone,
          address,
          city,
          country,
          supplier_contacts (
            id,
            name,
            email,
            phone,
            is_primary
          )
        ),
        purchase_order_items (
          *
        )
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('❌ Supabase查询错误:', error);
      throw error;
    }

    // 检查记录是否存在
    if (!data) {
      return NextResponse.json(
        { error: '采购订单不存在', details: 'Purchase order not found' },
        { status: 404 }
      );
    }

    // 判断是否为混合采购（基于不同供应商数量）
    let is_mixed_procurement = false;
    if (data.rfq_id) {
      const { data: relatedOrders } = await supabase
        .from('purchase_orders')
        .select('supplier_id')
        .eq('rfq_id', data.rfq_id);
      
      if (relatedOrders) {
        const uniqueSuppliers = new Set(relatedOrders.map(o => o.supplier_id));
        is_mixed_procurement = uniqueSuppliers.size > 1;
      }
    }

    console.log('✅ 查询成功，PO数据:', {
      id: data.id,
      po_number: data.po_number,
      has_rfq: !!data.rfq_id,
      rfq_data: data.rfqs,
      is_mixed_procurement,
    });

    return NextResponse.json({
      ...data,
      is_mixed_procurement,
    });
  } catch (error: any) {
    console.error('❌ Error fetching purchase order:', {
      error: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code
    });
    return NextResponse.json({ 
      error: error.message || '获取采购订单失败',
      details: error.details,
      code: error.code
    }, { status: 500 });
  }
}

// PATCH /api/purchase-orders/[id] - 更新PO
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

    // 检查PO状态，只有草稿状态才能编辑
    const { data: existingPo, error: fetchError } = await supabase
      .from('purchase_orders')
      .select('status')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) throw fetchError;

    if (!existingPo) {
      return NextResponse.json({ error: '采购订单不存在' }, { status: 404 });
    }

    if (existingPo.status !== 'Draft') {
      return NextResponse.json(
        { error: '已发送的采购订单不能编辑' },
        { status: 400 }
      );
    }

    const updateData: any = {
      ...body,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('purchase_orders')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error updating purchase order:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/purchase-orders/[id] - 删除PO
export async function DELETE(
  request: Request,
  context: { params: { id: string } }
) {
  const params = await context.params;
  const id = params.id;
  try {
    const supabase = await createClient();

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 检查PO状态，只有草稿状态才能删除
    const { data: existingPo, error: fetchError } = await supabase
      .from('purchase_orders')
      .select('status')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) throw fetchError;

    if (!existingPo) {
      return NextResponse.json({ error: '采购订单不存在' }, { status: 404 });
    }

    if (existingPo.status !== 'Draft') {
      return NextResponse.json(
        { error: '已发送的采购订单不能删除' },
        { status: 400 }
      );
    }

    // 删除订单明细（级联删除应该自动处理，但为了安全还是先删除）
    const { error: itemsError } = await supabase
      .from('purchase_order_items')
      .delete()
      .eq('purchase_order_id', id);

    if (itemsError) throw itemsError;

    // 删除订单
    const { error } = await supabase
      .from('purchase_orders')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting purchase order:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

