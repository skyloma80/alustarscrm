import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * 更新费用预算项
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; itemId: string }> }
) {
  try {
    const supabase = await createClient();
    const { id: projectId, itemId } = await params;
    const updates = await request.json();

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 更新费用项
    const { data: item, error } = await supabase
      .from('cost_budget_items')
      .update({
        estimated_amount: updates.estimated_amount,
        quoted_amount: updates.quoted_amount,
        confirmed_amount: updates.confirmed_amount,
        quantity: updates.quantity,
        unit_price: updates.unit_price,
        notes: updates.notes,
        status: updates.status || 'PENDING',
        updated_at: new Date().toISOString(),
      })
      .eq('id', itemId)
      .select()
      .single();

    if (error) {
      console.error('Error updating cost budget item:', error);
      return NextResponse.json(
        { error: 'Failed to update cost budget item', details: error.message },
        { status: 500 }
      );
    }

    // 重新计算费用预算总额
    const { data: allItems } = await supabase
      .from('cost_budget_items')
      .select('confirmed_amount, is_product_cost')
      .eq('budget_id', item.budget_id);

    if (allItems) {
      const productCost = allItems
        .filter(i => i.is_product_cost)
        .reduce((sum, i) => sum + (i.confirmed_amount || 0), 0);
      
      const otherCosts = allItems
        .filter(i => !i.is_product_cost)
        .reduce((sum, i) => sum + (i.confirmed_amount || 0), 0);

      const totalCost = productCost + otherCosts;

      // 更新费用预算主表
      await supabase
        .from('cost_budgets')
        .update({
          product_cost: productCost,
          other_costs: otherCosts,
          total_cost: totalCost,
          updated_at: new Date().toISOString(),
        })
        .eq('id', item.budget_id);
    }

    return NextResponse.json({
      success: true,
      item,
      message: '费用项更新成功',
    });

  } catch (error: any) {
    console.error('Error updating cost budget item:', error);
    return NextResponse.json(
      {
        error: 'Failed to update cost budget item',
        details: error.message || String(error),
      },
      { status: 500 }
    );
  }
}
