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

    // 验证状态值（必须小写，与数据库约束一致）
    const validStatuses = [
      'draft',      // 草稿
      'sent',       // 已发送
      'confirmed',  // 已确认
      'received',   // 已收货
      'cancelled'   // 已取消
    ];

    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { 
          error: '无效的状态值',
          details: `状态必须是以下之一: ${validStatuses.join(', ')}`
        },
        { status: 400 }
      );
    }

    // 更新状态
    const { data, error } = await supabase
      .from('purchase_orders')
      .update({
        status: status.toLowerCase(), // 确保小写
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
