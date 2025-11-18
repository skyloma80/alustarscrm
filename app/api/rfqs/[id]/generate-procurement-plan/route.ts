import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id: rfqId } = await params;
    const body = await request.json();
    const { aiAnalysis, planType = 'mixed', singleSupplierId } = body;

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 获取RFQ数据
    const { data: rfq, error: rfqError } = await supabase
      .from('rfq_records')
      .select(`
        *,
        projects (
          id,
          name
        ),
        rfq_supplier_records (
          *,
          suppliers (
            id,
            name,
            email,
            supplier_number
          )
        )
      `)
      .eq('id', rfqId)
      .single();

    if (rfqError || !rfq) {
      return NextResponse.json({ error: 'RFQ not found' }, { status: 404 });
    }

    // 检查是否已完成比价
    const { data: existingPlan } = await supabase
      .from('procurement_plans')
      .select('id, plan_number')
      .eq('rfq_id', rfqId)
      .single();

    let procurementPlan;
    let planNumber;

    if (existingPlan) {
      // 已存在，更新现有记录
      console.log(`✨ 发现已存在的采购计划 ${existingPlan.plan_number}，将更新记录`);
      
      planNumber = existingPlan.plan_number;
      
      // 删除旧的明细记录
      const { error: deleteItemsError } = await supabase
        .from('procurement_plan_items')
        .delete()
        .eq('plan_id', existingPlan.id);
      
      if (deleteItemsError) {
        console.error('删除旧明细记录失败:', deleteItemsError);
      }
      
      // 更新主记录
      const { data: updatedPlan, error: updateError } = await supabase
        .from('procurement_plans')
        .update({
          plan_name: `${rfq.rfq_number} 采购计划`,
          plan_type: planType === 'single' ? 'STANDARD' : 'STANDARD',
          plan_date: new Date().toISOString().split('T')[0],
          expected_delivery_date: rfq.required_by_date,
          notes: planType === 'single'
            ? `单一供应商采购方案（更新于 ${new Date().toLocaleString('zh-CN')}）`
            : `组合采购方案（AI推荐最优成本）\n更新于 ${new Date().toLocaleString('zh-CN')}\n\n${aiAnalysis?.overall_recommendation?.reason || ''}`,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingPlan.id)
        .select()
        .single();
      
      if (updateError) {
        console.error('更新采购计划失败:', updateError);
        return NextResponse.json(
          { error: 'Failed to update procurement plan', details: updateError.message },
          { status: 500 }
        );
      }
      
      procurementPlan = updatedPlan;
      
    } else {
      // 不存在，创建新记录
      planNumber = await generatePlanNumber(supabase);
      
      const { data: newPlan, error: planError } = await supabase
        .from('procurement_plans')
        .insert({
          plan_number: planNumber,
          plan_name: `${rfq.rfq_number} 采购计划`,
          project_id: rfq.project_id,
          rfq_id: rfqId,
          plan_type: planType === 'single' ? 'STANDARD' : 'STANDARD',
          plan_date: new Date().toISOString().split('T')[0],
          expected_delivery_date: rfq.required_by_date,
          notes: planType === 'single'
            ? `单一供应商采购方案`
            : `组合采购方案（AI推荐最优成本）\n\n${aiAnalysis?.overall_recommendation?.reason || ''}`,
          created_by: user.id,
        })
        .select()
        .single();

      if (planError) {
        console.error('Error creating procurement plan:', planError);
        return NextResponse.json(
          { error: 'Failed to create procurement plan', details: planError.message },
          { status: 500 }
        );
      }
      
      procurementPlan = newPlan;
    }

    // 准备采购计划明细
    const planItems = [];

    if (planType === 'single') {
      // ===== 单一供应商方案 =====
      if (!singleSupplierId) {
        return NextResponse.json(
          { error: 'Supplier ID is required for single supplier plan' },
          { status: 400 }
        );
      }

      const supplierRecord = rfq.rfq_supplier_records?.find(
        (r: any) => r.supplier_id === singleSupplierId
      );

      if (!supplierRecord || !supplierRecord.quotation) {
        return NextResponse.json(
          { error: 'Supplier quotation not found' },
          { status: 404 }
        );
      }

      const quotation = supplierRecord.quotation;
      const supplier = supplierRecord.suppliers;

      // 处理报价中的所有产品
      for (const quotedItem of quotation.items) {
        // 查找对应的RFQ项目以获取需求数量
        const rfqItem = rfq.items.find((item: any) => 
          item.product_name === quotedItem.product_name
        );

        // 检查当前库存
        const { data: inventoryData } = await supabase
          .from('inventory')
          .select('product_id, available_quantity')
          .eq('product_id', rfqItem?.product_id || '')
          .maybeSingle();

        const currentStock = inventoryData?.available_quantity || 0;
        const requiredQty = rfqItem?.quantity || quotedItem.quantity;
        const stockSufficient = currentStock >= requiredQty;

        // 暂存产品名称，用于后续创建产品成本记录
        const productName = quotedItem.product_name || rfqItem?.product_name || '未知产品';
        
        planItems.push({
          plan_id: procurementPlan.id,
          product_id: rfqItem?.product_id || null,
          // product_name 不存储在数据库，只用于内存处理
          _product_name: productName, // 临时字段，不会插入数据库
          required_quantity: requiredQty,
          planned_quantity: requiredQty, // 单一供应商方案：计划数量=需求数量
          selected_supplier_id: singleSupplierId,
          selected_supplier_name: supplier.name,
          unit_cost: quotedItem.unit_price,
          total_cost: quotedItem.unit_price * requiredQty,
          currency: quotation.currency || 'CNY',
          quotations: JSON.stringify([{
            supplier_id: singleSupplierId,
            supplier_name: supplier.name,
            unit_price: quotedItem.unit_price,
            total_price: quotedItem.unit_price * requiredQty,
            lead_time: quotation.lead_time_days || null,
            notes: quotedItem.notes || '',
          }]),
          current_stock: currentStock,
          stock_sufficient: stockSufficient,
          procurement_recommendation: stockSufficient
            ? `库存充足（${currentStock}个），建议使用库存`
            : `库存不足（仅${currentStock}个），需要采购${requiredQty - currentStock}个`,
        });
      }

    } else {
      // ===== 组合采购方案（AI推荐）=====
      if (!aiAnalysis || !aiAnalysis.item_recommendations) {
        return NextResponse.json(
          { error: 'AI analysis is required for mixed plan' },
          { status: 400 }
        );
      }

      for (const recommendation of aiAnalysis.item_recommendations) {
        const rfqItem = rfq.items.find((item: any) =>
          item.product_name === recommendation.item_name
        );

        const supplierId = recommendation.best_supplier_id;
        const supplierRecord = rfq.rfq_supplier_records?.find(
          (r: any) => r.supplier_id === supplierId
        );

        if (!supplierRecord) continue;

        // 收集所有供应商的报价（用于比价记录）
        const allQuotations = rfq.rfq_supplier_records
          .filter((r: any) => r.quotation && r.reply_status === 'Replied')
          .map((r: any) => {
            const quotedItem = r.quotation.items?.find(
              (item: any) => item.product_name === recommendation.item_name
            );
            return quotedItem ? {
              supplier_id: r.supplier_id,
              supplier_name: r.suppliers.name,
              unit_price: quotedItem.unit_price,
              total_price: quotedItem.unit_price * (rfqItem?.quantity || quotedItem.quantity),
              lead_time: r.quotation.lead_time_days || null,
              notes: quotedItem.notes || '',
            } : null;
          })
          .filter(Boolean);

        // 检查当前库存
        const { data: inventoryData } = await supabase
          .from('inventory')
          .select('product_id, available_quantity')
          .eq('product_id', rfqItem?.product_id || '')
          .maybeSingle();

        const currentStock = inventoryData?.available_quantity || 0;
        const requiredQty = rfqItem?.quantity || 1;
        const stockSufficient = currentStock >= requiredQty;

        // 暂存产品名称，用于后续创建产品成本记录
        const productName = recommendation.item_name || rfqItem?.product_name || '未知产品';
        
        planItems.push({
          plan_id: procurementPlan.id,
          product_id: rfqItem?.product_id || null,
          // product_name 不存储在数据库，只用于内存处理
          _product_name: productName, // 临时字段，不会插入数据库
          required_quantity: requiredQty,
          planned_quantity: requiredQty, // 可以后续手动调整含备货数量
          selected_supplier_id: supplierId,
          selected_supplier_name: supplierRecord.suppliers.name,
          unit_cost: recommendation.unit_price,
          total_cost: recommendation.unit_price * requiredQty,
          currency: rfq.currency || 'CNY',
          quotations: JSON.stringify(allQuotations),
          current_stock: currentStock,
          stock_sufficient: stockSufficient,
          procurement_recommendation: stockSufficient
            ? `库存充足（${currentStock}个），建议使用库存`
            : `${recommendation.reason}`,
          alternative_suppliers: recommendation.alternatives 
            ? JSON.stringify(recommendation.alternatives)
            : null,
        });
      }
    }

    // 批量插入采购计划明细（移除临时字段）
    const planItemsForDB = planItems.map(({ _product_name, ...item }) => item);
    const { error: itemsError } = await supabase
      .from('procurement_plan_items')
      .insert(planItemsForDB);

    if (itemsError) {
      console.error('Error creating plan items:', itemsError);
      // 如果明细创建失败，删除计划主记录
      await supabase
        .from('procurement_plans')
        .delete()
        .eq('id', procurementPlan.id);
      
      return NextResponse.json(
        { error: 'Failed to create plan items', details: itemsError.message },
        { status: 500 }
      );
    }

    // ===== 同时创建产品成本记录（供费用预算使用）=====
    try {
      // 获取或创建项目的费用预算
      let { data: costBudget } = await supabase
        .from('cost_budgets')
        .select('id')
        .eq('project_id', rfq.project_id)
        .maybeSingle();

      // 如果项目还没有费用预算，创建一个
      if (!costBudget) {
        const { data: newBudget, error: budgetError } = await supabase
          .from('cost_budgets')
          .insert({
            project_id: rfq.project_id,
            version: 1,
            status: 'DRAFT',
            currency: rfq.currency || 'CNY',
            incoterm: rfq.incoterm || 'FOB',
            created_by: user.id,
          })
          .select('id')
          .single();

        if (budgetError) {
          console.error('创建费用预算失败:', budgetError);
        } else {
          costBudget = newBudget;
          console.log('✅ 成功创建费用预算:', costBudget.id);
        }
      }

      // 创建产品成本项
      if (costBudget) {
        // 🆕 先检查并删除该RFQ已有的产品成本记录（避免重复）
        const { data: existingCostItems } = await supabase
          .from('cost_budget_items')
          .select('id, metadata')
          .eq('budget_id', costBudget.id)
          .eq('is_product_cost', true);

        // 找出来自当前RFQ的记录
        const itemsFromThisRFQ = (existingCostItems || []).filter(
          (item: any) => item.metadata?.rfq_id === rfqId
        );

        if (itemsFromThisRFQ.length > 0) {
          // 删除旧的产品成本记录
          const itemIds = itemsFromThisRFQ.map((item: any) => item.id);
          await supabase
            .from('cost_budget_items')
            .delete()
            .in('id', itemIds);
          
          console.log(`🗑️ 删除了 ${itemsFromThisRFQ.length} 个旧的产品成本记录`);
        }

        // 创建新的产品成本记录（每个产品一条记录）
        const productCostItems = planItems.map(item => ({
          budget_id: costBudget.id,
          item_code: `PRODUCT_${item.product_id}`, // 使用产品ID作为唯一标识
          item_name: item._product_name || '未知产品', // ✅ 使用真实产品名称（从临时字段）
          category: 'PRODUCT_COST',
          is_product_cost: true,
          quantity: item.required_quantity, // 数量字段
          unit_price: item.unit_cost, // 单价字段
          estimated_amount: item.total_cost,
          quoted_amount: item.total_cost,
          confirmed_amount: item.total_cost, // ✅ 使用 confirmed_amount 而不是 actual_amount
          currency: item.currency,
          status: 'CONFIRMED', // 设置状态为已确认
          source_type: 'PROCUREMENT_PLAN', // 标记来源
          notes: `从采购计划 ${planNumber} 导入\n产品: ${item._product_name}\n供应商: ${item.selected_supplier_name}\n单价: ${item.unit_cost}\n数量: ${item.required_quantity}`,
          // 存储关联信息，方便后续追溯和去重
          metadata: {
            procurement_plan_id: procurementPlan.id,
            product_id: item.product_id,
            product_name: item._product_name, // ✅ 真实产品名称（从临时字段）
            supplier_id: item.selected_supplier_id,
            supplier_name: item.selected_supplier_name,
            quantity: item.required_quantity,
            unit_cost: item.unit_cost,
            rfq_id: rfqId, // 用于识别记录来源
          }
        }));

        const { error: costItemsError } = await supabase
          .from('cost_budget_items')
          .insert(productCostItems);

        if (costItemsError) {
          console.error('创建产品成本记录失败:', costItemsError);
          // 不阻断流程，只记录错误
        } else {
          console.log(`✅ 成功创建 ${productCostItems.length} 个产品成本记录`);
        }
      }
    } catch (costError) {
      console.error('产品成本创建过程出错:', costError);
      // 不阻断主流程
    }

    // 统计信息
    const totalCost = planItems.reduce((sum, item) => sum + item.total_cost, 0);
    const supplierCount = new Set(planItems.map(item => item.selected_supplier_id)).size;
    const stockSufficientCount = planItems.filter(item => item.stock_sufficient).length;

    // 准备产品成本数据返回给前端
    const productCostsForDisplay = planItems.map(item => ({
      item_name: item._product_name || `产品-${item.product_id || 'Unknown'}`,
      supplier_name: item.selected_supplier_name,
      quantity: item.required_quantity,
      unit_cost: item.unit_cost,
      estimated_amount: item.total_cost,
      currency: item.currency,
    }));

    // 准备采购计划明细数据（包含完整信息）
    const planItemsForDisplay = planItems.map(item => ({
      product_id: item.product_id,
      product_name: item._product_name || `产品-${item.product_id}`,
      required_quantity: item.required_quantity,
      planned_quantity: item.planned_quantity,
      selected_supplier_id: item.selected_supplier_id,
      selected_supplier_name: item.selected_supplier_name,
      unit_cost: item.unit_cost,
      total_cost: item.total_cost,
      currency: item.currency,
      current_stock: item.current_stock,
      stock_sufficient: item.stock_sufficient,
      procurement_recommendation: item.procurement_recommendation,
    }));

    return NextResponse.json({
      success: true,
      plan: {
        id: procurementPlan.id,
        plan_number: planNumber,
        plan_name: procurementPlan.plan_name,
      },
      summary: {
        product_count: planItems.length,
        supplier_count: supplierCount,
        total_cost: totalCost,
        currency: rfq.currency || 'CNY',
        stock_sufficient_count: stockSufficientCount,
        need_purchase_count: planItems.length - stockSufficientCount,
      },
      productCosts: productCostsForDisplay,  // 返回产品成本数据
      planItems: planItemsForDisplay,  // 🆕 返回采购计划明细
      message: existingPlan ? `比价完成（已更新）` : `比价完成`,
      isUpdate: !!existingPlan,  // 标记是否为更新操作
    });

  } catch (error: any) {
    console.error('Error generating procurement plan:', error);
    return NextResponse.json(
      {
        error: 'Failed to generate procurement plan',
        details: error.message || String(error),
      },
      { status: 500 }
    );
  }
}

// 生成采购计划编号
async function generatePlanNumber(supabase: any): Promise<string> {
  const today = new Date();
  const dateStr = today.toISOString().split('T')[0].replace(/-/g, ''); // YYYYMMDD
  const prefix = `PP-${dateStr}-`;

  // 查询当天最大的计划编号
  const { data, error } = await supabase
    .from('procurement_plans')
    .select('plan_number')
    .like('plan_number', `${prefix}%`)
    .order('plan_number', { ascending: false })
    .limit(1);

  if (error) {
    console.error('Error querying plan numbers:', error);
  }

  let nextNumber = 1;
  if (data && data.length > 0) {
    const lastNumber = data[0].plan_number.split('-')[2];
    nextNumber = parseInt(lastNumber) + 1;
  }

  return `${prefix}${String(nextNumber).padStart(3, '0')}`;
}
