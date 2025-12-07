import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// 临时调试接口：查看采购订单数据
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;
    const projectId = searchParams.get('project_id');

    // 1. 查询所有采购订单
    const { data: allPOs } = await supabase
      .from('purchase_orders')
      .select('po_number, project_id, rfq_id, status, created_at')
      .order('created_at', { ascending: false })
      .limit(20);

    // 2. 查询状态统计
    const { data: statusStats } = await supabase
      .from('purchase_orders')
      .select('status');

    const statusCount: Record<string, number> = {};
    statusStats?.forEach(po => {
      statusCount[po.status] = (statusCount[po.status] || 0) + 1;
    });

    // 3. 如果指定了 project_id，查询该项目的所有数据
    let projectData = null;
    if (projectId) {
      const [rfqsResult, posResult, ordersResult] = await Promise.all([
        supabase
          .from('rfqs')
          .select('rfq_number, id, project_id, status')
          .eq('project_id', projectId),
        supabase
          .from('purchase_orders')
          .select('po_number, id, project_id, rfq_id, status')
          .eq('project_id', projectId),
        supabase
          .from('orders')
          .select('order_number, id, project_id, status')
          .eq('project_id', projectId),
      ]);

      projectData = {
        project_id: projectId,
        rfqs: rfqsResult.data || [],
        purchase_orders: posResult.data || [],
        sales_orders: ordersResult.data || [],
      };
    }

    return NextResponse.json({
      summary: {
        total_purchase_orders: allPOs?.length || 0,
        status_breakdown: statusCount,
      },
      recent_purchase_orders: allPOs,
      project_data: projectData,
    });
  } catch (error: any) {
    console.error('Debug API error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
