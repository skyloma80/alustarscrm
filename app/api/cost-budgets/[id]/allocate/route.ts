import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/cost-budgets/[id]/allocate
 * 将费用分摊到产品价格上
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const body = await request.json();

    const {
      allocation_method = 'PROPORTIONAL', // 分摊方式：PROPORTIONAL按比例, EQUAL平均, WEIGHT按重量, VOLUME按体积
      target_type = 'PRODUCT', // 分摊目标：PRODUCT产品, ORDER_ITEM订单项
      target_items // 目标项列表，如[{id, name, quantity, weight, volume, value}]
    } = body;

    // 获取费用预算
    const { data: budget, error: budgetError } = await supabase
      .from('cost_budgets')
      .select(`
        *,
        cost_budget_items(*)
      `)
      .eq('id', id)
      .single();

    if (budgetError || !budget) {
      return NextResponse.json(
        { error: 'Cost budget not found' },
        { status: 404 }
      );
    }

    if (!target_items || target_items.length === 0) {
      return NextResponse.json(
        { error: 'target_items is required' },
        { status: 400 }
      );
    }

    // 计算总费用（人民币）
    const totalCost = budget.cost_budget_items?.reduce(
      (sum: number, item: any) => sum + (item.amount_cny || 0),
      0
    ) || 0;

    // 根据分摊方式计算每个目标项的分摊金额
    let allocations: any[] = [];

    switch (allocation_method) {
      case 'EQUAL':
        // 平均分摊
        const avgCost = totalCost / target_items.length;
        allocations = target_items.map((item: any) => ({
          target_id: item.id,
          target_name: item.name,
          allocated_cost: avgCost,
          allocation_method: 'EQUAL',
          allocation_factor: 1 / target_items.length
        }));
        break;

      case 'WEIGHT':
        // 按重量分摊
        const totalWeight = target_items.reduce((sum: number, item: any) => 
          sum + (item.weight || 0) * (item.quantity || 1), 0
        );
        if (totalWeight === 0) {
          return NextResponse.json(
            { error: 'Total weight is zero, cannot allocate by weight' },
            { status: 400 }
          );
        }
        allocations = target_items.map((item: any) => {
          const itemWeight = (item.weight || 0) * (item.quantity || 1);
          const factor = itemWeight / totalWeight;
          return {
            target_id: item.id,
            target_name: item.name,
            allocated_cost: totalCost * factor,
            allocation_method: 'WEIGHT',
            allocation_factor: factor,
            weight: itemWeight
          };
        });
        break;

      case 'VOLUME':
        // 按体积分摊
        const totalVolume = target_items.reduce((sum: number, item: any) => 
          sum + (item.volume || 0) * (item.quantity || 1), 0
        );
        if (totalVolume === 0) {
          return NextResponse.json(
            { error: 'Total volume is zero, cannot allocate by volume' },
            { status: 400 }
          );
        }
        allocations = target_items.map((item: any) => {
          const itemVolume = (item.volume || 0) * (item.quantity || 1);
          const factor = itemVolume / totalVolume;
          return {
            target_id: item.id,
            target_name: item.name,
            allocated_cost: totalCost * factor,
            allocation_method: 'VOLUME',
            allocation_factor: factor,
            volume: itemVolume
          };
        });
        break;

      case 'PROPORTIONAL':
      default:
        // 按价值比例分摊
        const totalValue = target_items.reduce((sum: number, item: any) => 
          sum + (item.value || 0), 0
        );
        if (totalValue === 0) {
          return NextResponse.json(
            { error: 'Total value is zero, cannot allocate proportionally' },
            { status: 400 }
          );
        }
        allocations = target_items.map((item: any) => {
          const factor = (item.value || 0) / totalValue;
          return {
            target_id: item.id,
            target_name: item.name,
            allocated_cost: totalCost * factor,
            allocation_method: 'PROPORTIONAL',
            allocation_factor: factor,
            original_value: item.value
          };
        });
        break;
    }

    // 计算每个目标项的成本增加和新价格
    const results = allocations.map(allocation => {
      const targetItem = target_items.find((item: any) => item.id === allocation.target_id);
      const quantity = targetItem?.quantity || 1;
      const originalPrice = targetItem?.price || 0;
      const costPerUnit = allocation.allocated_cost / quantity;
      const newPrice = originalPrice + costPerUnit;
      const priceIncrease = costPerUnit;
      const priceIncreasePercent = originalPrice > 0 ? (priceIncrease / originalPrice) * 100 : 0;

      return {
        ...allocation,
        quantity,
        original_price: originalPrice,
        cost_per_unit: costPerUnit,
        new_price: newPrice,
        price_increase: priceIncrease,
        price_increase_percent: priceIncreasePercent
      };
    });

    // 计算汇总统计
    const summary = {
      total_cost: totalCost,
      total_items: target_items.length,
      allocation_method,
      total_allocated: results.reduce((sum, r) => sum + r.allocated_cost, 0),
      average_cost_per_item: totalCost / target_items.length,
      min_allocated: Math.min(...results.map(r => r.allocated_cost)),
      max_allocated: Math.max(...results.map(r => r.allocated_cost))
    };

    return NextResponse.json({
      success: true,
      data: {
        allocations: results,
        summary,
        budget_id: id
      }
    });

  } catch (error: any) {
    console.error('Error in POST /api/cost-budgets/[id]/allocate:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
