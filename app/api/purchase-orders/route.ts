import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;
    
    // 获取查询参数
    const rfqId = searchParams.get('rfq_id');
    const projectId = searchParams.get('project_id');
    const salesOrderId = searchParams.get('sales_order_id');
    const status = searchParams.get('status');
    const supplierId = searchParams.get('supplier_id');
    
    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 构建查询
    let query = supabase
      .from('purchase_orders')
      .select(`
        *,
        suppliers (
          id,
          name,
          email,
          phone,
          country,
          city
        ),
        rfqs!rfq_id (
          id,
          rfq_number,
          title,
          customer_id,
          project_id
        ),
        projects!project_id (
          id,
          name,
          project_number
        )
      `)
      .order('created_at', { ascending: false });

    // 应用过滤条件
    if (rfqId) {
      query = query.eq('rfq_id', rfqId);
    }
    
    if (projectId) {
      query = query.eq('project_id', projectId);
    }
    
    if (salesOrderId) {
      query = query.eq('sales_order_id', salesOrderId);
    }
    
    if (status) {
      query = query.eq('status', status);
    }
    
    if (supplierId) {
      query = query.eq('supplier_id', supplierId);
    }

    const { data: purchaseOrders, error } = await query;

    if (error) {
      console.error('Error fetching purchase orders:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(purchaseOrders || []);
  } catch (error: any) {
    console.error('Error in GET /api/purchase-orders:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    
    // 验证必填字段
    if (!body.supplier_id) {
      return NextResponse.json({ error: 'Supplier is required' }, { status: 400 });
    }

    // 创建采购订单
    const { data: purchaseOrder, error } = await supabase
      .from('purchase_orders')
      .insert({
        ...body,
        created_by: user.id,
      })
      .select(`
        *,
        suppliers (
          id,
          name,
          email,
          phone
        )
      `)
      .single();

    if (error) {
      console.error('Error creating purchase order:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // 🎯 自动生成任务（手动创建采购订单）
    try {
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
      fetch(`${baseUrl}/api/tasks/auto-generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trigger_event: 'po_created',
          ref_type: 'purchase_order',
          ref_id: purchaseOrder.id,
          ref_number: purchaseOrder.po_number,
          context: {
            po_number: purchaseOrder.po_number,
            supplier_name: purchaseOrder.suppliers?.name || purchaseOrder.supplier_name,
            po_id: purchaseOrder.id
          }
        })
      }).catch(err => console.error('⚠️ 任务生成失败:', err))
      
      console.log(`✅ 采购订单 ${purchaseOrder.po_number} 创建成功，已触发任务生成`)
    } catch (taskError) {
      console.error('⚠️ 任务生成失败:', taskError)
      // 不影响采购订单创建流程
    }

    return NextResponse.json(purchaseOrder);
  } catch (error: any) {
    console.error('Error in POST /api/purchase-orders:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
