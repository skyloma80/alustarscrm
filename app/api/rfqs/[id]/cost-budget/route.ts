import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/rfqs/[id]/cost-budget
 * 为RFQ创建费用预算
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();

    // 获取RFQ信息
    const { data: rfq, error: rfqError } = await supabase
      .from('rfq_records')
      .select(`
        *,
        rfq_items(*)
      `)
      .eq('id', id)
      .single();

    if (rfqError || !rfq) {
      return NextResponse.json(
        { error: 'RFQ not found' },
        { status: 404 }
      );
    }

    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 计算货物信息
    const totalWeight = rfq.rfq_items?.reduce((sum: number, item: any) => {
      // 假设每个产品有weight字段，需要从产品表获取
      return sum + ((item.weight || 0) * (item.quantity || 0));
    }, 0) || 0;

    const totalVolume = rfq.rfq_items?.reduce((sum: number, item: any) => {
      // 假设每个产品有volume字段
      return sum + ((item.volume || 0) * (item.quantity || 0));
    }, 0) || 0;

    const totalValue = rfq.rfq_items?.reduce((sum: number, item: any) => {
      return sum + ((item.estimated_price || 0) * (item.quantity || 0));
    }, 0) || 0;

    // 创建费用预算
    const { data: budget, error: budgetError } = await supabase
      .from('cost_budgets')
      .insert({
        reference_type: 'RFQ',
        reference_id: id,
        version: 1,
        status: 'DRAFT',
        incoterm: rfq.incoterm || 'FOB',
        port_of_loading: rfq.port_of_loading,
        port_of_discharge: rfq.port_of_discharge,
        shipping_method: rfq.shipping_method || 'SEA',
        container_type: rfq.container_type,
        total_weight: totalWeight,
        total_volume: totalVolume,
        total_value: totalValue,
        currency: rfq.currency || 'USD',
        created_by: user.id
      })
      .select()
      .single();

    if (budgetError) {
      console.error('Error creating cost budget:', budgetError);
      return NextResponse.json({ error: budgetError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      data: budget,
      message: '费用预算已创建'
    }, { status: 201 });

  } catch (error: any) {
    console.error('Error in POST /api/rfqs/[id]/cost-budget:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/rfqs/[id]/cost-budget
 * 获取RFQ的费用预算
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();

    // 查找RFQ的费用预算
    const { data, error } = await supabase
      .from('cost_budgets')
      .select(`
        *,
        cost_budget_items(*)
      `)
      .eq('reference_type', 'RFQ')
      .eq('reference_id', id)
      .order('version', { ascending: false })
      .limit(1);

    if (error) {
      console.error('Error fetching cost budget:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!data || data.length === 0) {
      return NextResponse.json({ data: null });
    }

    return NextResponse.json({ data: data[0] });

  } catch (error: any) {
    console.error('Error in GET /api/rfqs/[id]/cost-budget:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
