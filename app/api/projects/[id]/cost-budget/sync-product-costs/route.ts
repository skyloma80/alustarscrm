import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * POST /api/projects/[id]/cost-budget/sync-product-costs
 * 
 * 将产品成本明细同步到cost_budget_items表
 * 从采购计划获取产品明细，并为每个产品创建一条记录
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id: projectId } = await params;

    // 验证用户权限
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // 获取项目的费用预算
    const { data: budget, error: budgetError } = await supabase
      .from('cost_budgets')
      .select('id')
      .eq('project_id', projectId)
      .eq('is_default', true)
      .maybeSingle();

    if (budgetError) {
      return NextResponse.json(
        { error: '获取费用预算失败', details: budgetError.message },
        { status: 500 }
      );
    }

    if (!budget) {
      return NextResponse.json(
        { error: '费用预算不存在，请先创建费用预算' },
        { status: 404 }
      );
    }

    // 获取采购计划的产品成本数据
    const procurementResponse = await fetch(
      `${request.url.replace('/sync-product-costs', '')}/../../product-cost`,
      { headers: request.headers }
    );

    if (!procurementResponse.ok) {
      return NextResponse.json(
        { error: '获取采购计划数据失败' },
        { status: 500 }
      );
    }

    const procurementData = await procurementResponse.json();

    if (!procurementData.has_plan || !procurementData.items || procurementData.items.length === 0) {
      return NextResponse.json(
        { error: '暂无采购计划数据' },
        { status: 400 }
      );
    }

    // 删除现有的所有产品成本相关记录
    // 包括旧的PRODUCT_COST汇总项和所有产品明细项
    await supabase
      .from('cost_budget_items')
      .delete()
      .eq('budget_id', budget.id)
      .or('item_code.eq.PRODUCT_COST,is_product_cost.eq.true');

    // 为每个产品创建一条cost_budget_items记录
    const itemsToInsert = procurementData.items.map((item: any) => ({
      budget_id: budget.id,
      item_code: `PRODUCT_${item.product_id}`,
      item_name: item.product_name || '未知产品',
      category: 'PRODUCT_COST',
      quantity: item.required_quantity,
      unit_price: item.unit_cost,
      currency: item.currency || 'CNY',
      estimated_amount: item.total_cost,
      confirmed_amount: item.total_cost,
      source_type: 'PROCUREMENT_PLAN',
      status: 'ESTIMATED',
      is_product_cost: true,
      
      // 产品信息冗余字段（避免JOIN查询）
      product_id: item.product_id,
      product_name: item.product_name,
      sku: item.sku,
      part_number: item.part_number,
      supplier_name: item.supplier_name,
      
      // 保留metadata用于存储其他扩展信息
      metadata: {
        stock_sufficient: item.stock_sufficient,
        current_stock: item.current_stock,
        po_generated: item.po_generated,
      }
    }));

    const { data: insertedItems, error: insertError } = await supabase
      .from('cost_budget_items')
      .insert(itemsToInsert)
      .select();

    if (insertError) {
      console.error('插入产品成本明细失败:', insertError);
      return NextResponse.json(
        { error: '保存产品成本失败', details: insertError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `成功同步 ${insertedItems.length} 个产品成本明细`,
      items: insertedItems,
    });

  } catch (error: any) {
    console.error('同步产品成本失败:', error);
    return NextResponse.json(
      {
        error: '同步产品成本失败',
        details: error.message || String(error),
      },
      { status: 500 }
    );
  }
}
