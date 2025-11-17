import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/cost-budgets
 * 获取费用预算列表
 * 查询参数：
 * - reference_type: 关联类型（RFQ, SALES_ORDER等）
 * - reference_id: 关联ID
 * - status: 状态
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;
    
    const referenceType = searchParams.get('reference_type');
    const referenceId = searchParams.get('reference_id');
    const status = searchParams.get('status');

    let query = supabase
      .from('cost_budgets')
      .select(`
        *,
        cost_budget_items(
          id,
          item_name,
          category,
          amount,
          amount_cny,
          currency,
          status,
          source
        )
      `)
      .order('created_at', { ascending: false });

    if (referenceType) {
      query = query.eq('reference_type', referenceType);
    }
    if (referenceId) {
      query = query.eq('reference_id', referenceId);
    }
    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching cost budgets:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error: any) {
    console.error('Error in GET /api/cost-budgets:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/cost-budgets
 * 创建新的费用预算
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    const {
      reference_type,
      reference_id,
      incoterm,
      port_of_loading,
      port_of_discharge,
      shipping_method,
      container_type,
      total_weight,
      total_volume,
      total_value,
      currency,
      notes,
      items = []
    } = body;

    // 验证必填字段
    if (!reference_type || !reference_id) {
      return NextResponse.json(
        { error: 'reference_type and reference_id are required' },
        { status: 400 }
      );
    }

    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 创建费用预算
    const { data: budget, error: budgetError } = await supabase
      .from('cost_budgets')
      .insert({
        reference_type,
        reference_id,
        incoterm,
        port_of_loading,
        port_of_discharge,
        shipping_method,
        container_type,
        total_weight,
        total_volume,
        total_value,
        currency: currency || 'USD',
        notes,
        status: 'DRAFT',
        created_by: user.id
      })
      .select()
      .single();

    if (budgetError) {
      console.error('Error creating cost budget:', budgetError);
      return NextResponse.json({ error: budgetError.message }, { status: 500 });
    }

    // 如果有费用明细，插入明细
    if (items.length > 0) {
      const budgetItems = items.map((item: any) => ({
        budget_id: budget.id,
        cost_item_id: item.cost_item_id,
        item_name: item.item_name,
        item_code: item.item_code,
        category: item.category,
        quantity: item.quantity || 1,
        unit: item.unit,
        unit_price: item.unit_price,
        currency: item.currency || 'CNY',
        amount: item.amount,
        amount_cny: item.amount_cny,
        exchange_rate: item.exchange_rate || 1,
        source: item.source || 'MANUAL',
        status: item.status || 'ESTIMATED',
        notes: item.notes
      }));

      const { error: itemsError } = await supabase
        .from('cost_budget_items')
        .insert(budgetItems);

      if (itemsError) {
        console.error('Error creating budget items:', itemsError);
        // 回滚预算创建
        await supabase.from('cost_budgets').delete().eq('id', budget.id);
        return NextResponse.json({ error: itemsError.message }, { status: 500 });
      }

      // 重新获取完整数据
      const { data: fullBudget } = await supabase
        .from('cost_budgets')
        .select(`
          *,
          cost_budget_items(*)
        `)
        .eq('id', budget.id)
        .single();

      return NextResponse.json({ data: fullBudget }, { status: 201 });
    }

    return NextResponse.json({ data: budget }, { status: 201 });
  } catch (error: any) {
    console.error('Error in POST /api/cost-budgets:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
