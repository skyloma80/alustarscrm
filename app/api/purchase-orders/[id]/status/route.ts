import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

// PATCH /api/purchase-orders/[id]/status - 更新PO状态
export async function PATCH(
  request: Request,
  context: { params: { id: string } }
) {
  const params = await context.params;
  const id = params.id;
  
  try {
    const supabase = await createClient();
    const { status } = await request.json();

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 验证状态值
    const validStatuses = [
      'Draft',
      'Sent',
      'Confirmed',
      'Processing',
      'Shipped',
      'Delivered',
      'Completed',
      'Cancelled'
    ];

    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: '无效的状态值' },
        { status: 400 }
      );
    }

    // 更新状态
    const { data, error } = await supabase
      .from('purchase_orders')
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating PO status:', error);
      throw error;
    }

    if (!data) {
      return NextResponse.json({ error: '采购订单不存在' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: '状态更新成功',
      data,
    });
  } catch (error: any) {
    console.error('Error updating PO status:', error);
    return NextResponse.json(
      { error: error.message || '更新状态失败' },
      { status: 500 }
    );
  }
}
