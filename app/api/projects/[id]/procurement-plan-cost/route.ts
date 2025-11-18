import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * 获取项目的采购计划产品成本
 * 用于费用预算的产品成本估算
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id: projectId } = await params;

    console.log('📊 获取项目采购计划, projectId:', projectId);

    // 验证用户权限
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized', details: 'User not authenticated' },
        { status: 401 }
      );
    }

    // 获取项目最新的采购计划
    const { data: plan, error: planError } = await supabase
      .from('procurement_plans')
      .select(`
        id,
        plan_number,
        plan_name,
        plan_type,
        plan_date,
        procurement_plan_items (
          id,
          product_id,
          required_quantity,
          planned_quantity,
          selected_supplier_id,
          selected_supplier_name,
          unit_cost,
          total_cost,
          currency,
          current_stock,
          stock_sufficient,
          quotations,
          po_generated,
          po_id,
          products (
            id,
            name,
            sku,
            part_number
          )
        )
      `)
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (planError) {
      console.error('❌ 查询采购计划失败:', planError);
      return NextResponse.json(
        { error: 'Failed to fetch procurement plan', details: planError.message },
        { status: 500 }
      );
    }

    console.log('✅ 查询采购计划成功, plan:', plan ? plan.plan_number : 'null');

    // 如果没有采购计划，返回空数据
    if (!plan || !plan.procurement_plan_items) {
      return NextResponse.json({
        has_plan: false,
        total_cost: 0,
        currency: 'CNY',
        items: [],
        message: '尚未创建采购计划，请先进行RFQ询价并生成采购计划',
      });
    }

    // 计算总成本（使用需求数量，不含备货）
    const totalCost = plan.procurement_plan_items.reduce((sum, item) => {
      return sum + (item.required_quantity * item.unit_cost);
    }, 0);

    // 统计供应商数量
    const supplierCount = new Set(
      plan.procurement_plan_items.map(item => item.selected_supplier_id)
    ).size;

    // 统计库存情况
    const stockSufficientCount = plan.procurement_plan_items.filter(
      item => item.stock_sufficient
    ).length;

    const needPurchaseCount = plan.procurement_plan_items.length - stockSufficientCount;

    // 按供应商分组产品
    const supplierGroups = plan.procurement_plan_items.reduce((acc, item) => {
      const supplierId = item.selected_supplier_id;
      if (!acc[supplierId]) {
        acc[supplierId] = {
          supplier_id: supplierId,
          supplier_name: item.selected_supplier_name,
          products: [],
          total_cost: 0,
          po_generated: item.po_generated || false,
          po_id: item.po_id,
        };
      }
      
      const product = item.products as any;
      acc[supplierId].products.push({
        product_id: item.product_id,
        product_name: product?.name || '未知产品',
        sku: product?.sku,
        part_number: product?.part_number,
        quantity: item.required_quantity,
        unit_cost: item.unit_cost,
        total: item.required_quantity * item.unit_cost,
        stock_sufficient: item.stock_sufficient,
        current_stock: item.current_stock,
      });
      
      acc[supplierId].total_cost += item.required_quantity * item.unit_cost;
      
      return acc;
    }, {} as Record<string, any>);

    return NextResponse.json({
      has_plan: true,
      plan_info: {
        id: plan.id,
        plan_number: plan.plan_number,
        plan_name: plan.plan_name,
        plan_type: plan.plan_type,
        plan_date: plan.plan_date,
      },
      total_cost: totalCost,
      currency: plan.procurement_plan_items[0]?.currency || 'CNY',
      product_count: plan.procurement_plan_items.length,
      supplier_count: supplierCount,
      stock_sufficient_count: stockSufficientCount,
      need_purchase_count: needPurchaseCount,
      supplier_groups: Object.values(supplierGroups),
      items: plan.procurement_plan_items.map(item => {
        const product = item.products as any;
        return {
          product_id: item.product_id,
          product_name: product?.name || '未知产品',
          sku: product?.sku,
          part_number: product?.part_number,
          required_quantity: item.required_quantity,
          planned_quantity: item.planned_quantity,
          supplier_name: item.selected_supplier_name,
          unit_cost: item.unit_cost,
          total_cost: item.required_quantity * item.unit_cost,
          stock_sufficient: item.stock_sufficient,
          current_stock: item.current_stock,
          po_generated: item.po_generated,
        };
      }),
    });

  } catch (error: any) {
    console.error('Error getting procurement plan cost:', error);
    return NextResponse.json(
      {
        error: 'Failed to get procurement plan cost',
        details: error.message || String(error),
      },
      { status: 500 }
    );
  }
}
