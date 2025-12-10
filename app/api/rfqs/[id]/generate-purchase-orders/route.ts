import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { initializePODirectory } from '@/lib/utils/business-directory-hooks';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id: rfqId } = await params;
    const body = await request.json();
    const { aiAnalysis, planType = 'mixed' } = body;
    let singleSupplierId = body.singleSupplierId;

    console.log('📝 收到生成采购订单请求:', { rfqId, planType, singleSupplierId, hasAiAnalysis: !!aiAnalysis });

    // 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 🔒 防重复：检查该 RFQ 是否已经生成过采购订单
    const { data: existingPOs, error: checkError } = await supabase
      .from('purchase_orders')
      .select('id, po_number, supplier_name, created_at')
      .eq('rfq_id', rfqId)
      .order('created_at', { ascending: false });

    if (checkError) {
      console.error('检查已有采购订单时出错:', checkError);
    }

    if (existingPOs && existingPOs.length > 0) {
      console.log('⚠️ 该 RFQ 已有采购订单:', existingPOs.map(po => po.po_number).join(', '));
      return NextResponse.json({
        error: '该 RFQ 已生成采购订单',
        message: `该询价单已生成 ${existingPOs.length} 个采购订单，不能重复生成`,
        existing_orders: existingPOs.map(po => ({
          id: po.id,
          po_number: po.po_number,
          supplier_name: po.supplier_name,
          created_at: po.created_at,
        })),
      }, { status: 409 });
    }

    // 获取RFQ数据
    const { data: rfq, error: rfqError } = await supabase
      .from('rfqs')
      .select(`
        *,
        rfq_items (*),
        projects (
          id,
          name,
          customer_id
        )
      `)
      .eq('id', rfqId)
      .single();

    if (rfqError || !rfq) {
      return NextResponse.json({ error: 'RFQ not found' }, { status: 404 });
    }

    // 获取所有供应商的报价
    const { data: rfqQuotations } = await supabase
      .from('rfq_quotations')
      .select('*, rfq_quotation_items(*)')
      .eq('rfq_id', rfqId);

    const uniqueSupplierIds = [...new Set(rfqQuotations?.map((q: any) => q.supplier_id) || [])];
    
    console.log('📝 报价情况:', {
      quotations_count: rfqQuotations?.length || 0,
      unique_suppliers: uniqueSupplierIds.length
    });

    // 根据方案类型准备供应商产品映射
    const supplierProductsMap = new Map<string, any[]>();
    
    // 如果只有一家供应商报价，可以直接生成采购订单（不需要AI分析）
    if (uniqueSupplierIds.length === 1) {
      const singleSupplierId = uniqueSupplierIds[0];
      console.log('✅ 只有一家供应商报价，直接生成采购订单:', singleSupplierId);
      
      // 获取该供应商的所有报价产品
      const supplierQuotation = rfqQuotations?.find((q: any) => q.supplier_id === singleSupplierId);
      if (supplierQuotation && supplierQuotation.rfq_quotation_items) {
        const products = supplierQuotation.rfq_quotation_items.map((item: any) => {
          // 从 RFQ 原始数据中获取 SKU（rfq_quotation_items 可能没有 SKU）
          const rfqItem = rfq.rfq_items?.find((ri: any) => 
            ri.product_name === item.product_name || 
            ri.product_id === item.product_id
          );
          
          return {
            product_id: item.product_id || null,
            product_name: item.product_name,
            unit_price: item.unit_price,
            quantity: item.quantity,
            unit: item.unit || 'pcs',
            sku: item.sku || rfqItem?.sku || '',  // 优先使用报价的 SKU，回退到 RFQ 的 SKU
            part_number: item.part_number || rfqItem?.part_number || '',
          };
        });
        
        console.log('📝 单一供应商产品:', products.map((p: any) => `${p.product_name} (SKU: ${p.sku || 'N/A'})`).join(', '));
        
        supplierProductsMap.set(singleSupplierId, products);
      }
    } 
    // 如果有多家供应商，必须使用 AI 分析
    else if (uniqueSupplierIds.length > 1) {
      // 验证必需的数据
      if (!aiAnalysis || !aiAnalysis.item_recommendations) {
        return NextResponse.json(
          { error: '需要 AI 分析数据，请先进行 AI 智能分析' },
          { status: 400 }
        );
      }

      console.log('✅ 使用 AI 分析数据生成采购订单:', {
        items_count: aiAnalysis.item_recommendations.length,
        planType
      });
      
      if (planType === 'single') {
        // 单一供应商方案：使用 AI 分析找出总价最低的供应商
        if (!singleSupplierId) {
          // 如果没有指定供应商，从 AI 分析中找总价最低的
          const supplierTotals = new Map<string, number>();
          for (const rec of aiAnalysis.item_recommendations) {
            const rfqItem = rfq.rfq_items?.find((item: any) => 
              item.product_name === rec.item_name
            );
            const quantity = rfqItem?.quantity || 1;
            const total = rec.unit_price * quantity;
            supplierTotals.set(
              rec.best_supplier_id, 
              (supplierTotals.get(rec.best_supplier_id) || 0) + total
            );
          }
          
          // 找最低价的供应商
          let lowestTotal = Infinity;
          for (const [suppId, total] of supplierTotals.entries()) {
            if (total < lowestTotal) {
              lowestTotal = total;
              singleSupplierId = suppId;
            }
          }
        }

        // 使用该供应商的所有产品（从 AI 推荐中筛选）
        const products = aiAnalysis.item_recommendations
          .filter((rec: any) => rec.best_supplier_id === singleSupplierId)
          .map((rec: any) => {
            const rfqItem = rfq.rfq_items?.find((item: any) => 
              item.product_name === rec.item_name
            );
            return {
              product_id: rfqItem?.product_id || null,
              product_name: rec.item_name,
              unit_price: rec.unit_price,
              quantity: rfqItem?.quantity || 1,
              unit: rfqItem?.unit || 'pcs',
              sku: rfqItem?.sku || '',
            };
          });

        if (products.length === 0) {
          return NextResponse.json(
            { error: '该供应商没有报价产品' },
            { status: 400 }
          );
        }

        supplierProductsMap.set(singleSupplierId, products);
        
      } else {
        // 混合采购方案：按 AI 推荐从多个供应商采购
        for (const recommendation of aiAnalysis.item_recommendations) {
          const supplierId = recommendation.best_supplier_id;
          
          if (!supplierProductsMap.has(supplierId)) {
            supplierProductsMap.set(supplierId, []);
          }
          
          const rfqItem = rfq.rfq_items?.find((item: any) => 
            item.product_name === recommendation.item_name
          );
          
          supplierProductsMap.get(supplierId)!.push({
            product_id: rfqItem?.product_id || null,
            product_name: recommendation.item_name,
            unit_price: recommendation.unit_price,
            quantity: rfqItem?.quantity || 1,
            unit: rfqItem?.unit || 'pcs',
            sku: rfqItem?.sku || '',
          });
        }
      }
    } 
    // 如果没有供应商报价
    else {
      return NextResponse.json(
        { error: '没有供应商报价，无法生成采购订单' },
        { status: 400 }
      );
    }

    // 获取所有涉及的供应商信息
    const supplierIds = Array.from(supplierProductsMap.keys());
    const { data: suppliers } = await supabase
      .from('suppliers')
      .select('*')
      .in('id', supplierIds);

    if (!suppliers || suppliers.length === 0) {
      return NextResponse.json(
        { error: '无法找到供应商信息' },
        { status: 404 }
      );
    }

    // 为每个供应商创建采购订单
    const createdOrders = [];
    
    for (const [supplierId, products] of supplierProductsMap.entries()) {
      // 查找供应商信息
      const supplier = suppliers.find((s: any) => s.id === supplierId);
      
      if (!supplier) {
        console.warn(`⚠️ 未找到供应商 ${supplierId}，跳过`);
        continue;
      }

      // 生成PO编号
      const poNumber = await generatePONumber(supabase);

      // 计算订单金额
      const subtotal = products.reduce(
        (sum, item) => sum + item.unit_price * item.quantity,
        0
      );
      const taxRate = 0; // 默认税率0，可以根据需要调整
      const taxAmount = subtotal * (taxRate / 100);
      const grandTotal = subtotal + taxAmount;

      // 创建采购订单
      const { data: purchaseOrder, error: poError } = await supabase
        .from('purchase_orders')
        .insert({
          po_number: poNumber,
          rfq_id: rfqId, // ✅ 关联RFQ
          project_id: rfq.project_id,
          supplier_id: supplierId,
          supplier_name: supplier.name,
          supplier_address: {
            address: supplier.address,
            city: supplier.city,
            country: supplier.country,
          },
          supplier_contact: supplier.email || supplier.phone,
          order_date: new Date().toISOString(),
          expected_delivery_date: null, // 可以后续手动设置
          subtotal,
          tax_rate: taxRate,
          tax_amount: taxAmount,
          grand_total: grandTotal,
          currency: 'CNY', // ✅ 固定使用人民币（国内采购）
          status: 'draft',
          notes: uniqueSupplierIds.length === 1
            ? `由RFQ ${rfq.rfq_number} 自动生成\n\n采购方案：单一供应商报价\n供应商：${supplier.name}\n\n只有一家供应商报价，直接生成采购订单。`
            : (planType === 'single'
              ? `由RFQ ${rfq.rfq_number} 自动生成\n\n采购方案：单一供应商方案\n供应商：${supplier.name}\n\n采购所有RFQ中的产品。`
              : `由RFQ ${rfq.rfq_number} 的AI分析结果自动生成\n\n采购方案：组合采购方案（最优成本）\n${aiAnalysis?.item_recommendations
                  ?.filter((r: any) => r.best_supplier_id === supplierId)
                  ?.map((r: any) => `${r.item_name}: ${r.reason}`)
                  ?.join('\n') || ''}`),
          created_by: user.id,
        })
        .select()
        .single();

      if (poError) {
        console.error('Error creating purchase order:', poError);
        continue;
      }

      // 创建采购订单明细
      const orderItems = products.map((product, index) => ({
        purchase_order_id: purchaseOrder.id,
        product_id: product.product_id || null,
        product_name: product.product_name,
        sku: product.sku,
        part_number: product.part_number || '',
        quantity: product.quantity,
        unit: product.unit,
        unit_cost: product.unit_price,
        total: product.unit_price * product.quantity,
        sort_order: index,
      }));

      const { data: createdItems, error: itemsError } = await supabase
        .from('purchase_order_items')
        .insert(orderItems)
        .select();

      if (itemsError) {
        console.error('Error creating purchase order items:', itemsError);
        // 如果明细创建失败，删除订单
        await supabase
          .from('purchase_orders')
          .delete()
          .eq('id', purchaseOrder.id);
        continue;
      }

      // 🆕 记录产品成本历史
      await recordProductCostHistory(
        supabase,
        createdItems,
        purchaseOrder.id,
        supplierId,
        purchaseOrder.order_date,
        user.id,
        'CNY' // ✅ 固定使用人民币（产品成本统一CNY）
      );

      // 📁 初始化采购订单目录（新文件管理系统）
      try {
        // 查询项目和客户信息
        const { data: projectInfo } = await supabase
          .from('projects')
          .select(`
            name,
            customers!inner (
              name
            )
          `)
          .eq('id', rfq.project_id)
          .single()
        
        if (projectInfo && projectInfo.customers) {
          const customerName = (projectInfo.customers as any).name
          await initializePODirectory(
            customerName,
            projectInfo.name,
            poNumber
          )
          console.log(`📁 采购订单目录已创建: ${customerName}/${projectInfo.name}/purchase_orders/${poNumber}`)
        }
      } catch (dirError) {
        console.error('⚠️ 创建采购订单目录失败:', dirError)
        // 不影响采购订单创建流程
      }

      createdOrders.push({
        id: purchaseOrder.id,
        po_number: poNumber,
        supplier_name: supplier.name,
        grand_total: grandTotal,
        items_count: products.length,
      });
    }

    if (createdOrders.length === 0) {
      return NextResponse.json(
        { error: 'Failed to create any purchase orders' },
        { status: 500 }
      );
    }

    // 🎯 自动生成任务（为每个采购订单生成跟进任务）
    for (const order of createdOrders) {
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
      fetch(`${baseUrl}/api/tasks/auto-generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trigger_event: 'po_created',
          ref_type: 'purchase_order',
          ref_id: order.id,
          ref_number: order.po_number,
          context: {
            po_number: order.po_number,
            supplier_name: order.supplier_name,
            po_id: order.id
          }
        })
      }).catch(err => console.error('⚠️ 任务生成失败:', err))
      
      console.log(`✅ 采购订单 ${order.po_number} 创建成功，已触发任务生成`)
    }

    return NextResponse.json({
      success: true,
      orders: createdOrders,
      message: `成功创建 ${createdOrders.length} 个采购订单草稿`,
    });

  } catch (error: any) {
    console.error('Error generating purchase orders:', error);
    return NextResponse.json(
      {
        error: 'Failed to generate purchase orders',
        details: error.message || String(error),
      },
      { status: 500 }
    );
  }
}

// 生成PO编号
async function generatePONumber(supabase: any): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `PO-${year}-`;

  // 查询当年最大的PO编号
  const { data, error } = await supabase
    .from('purchase_orders')
    .select('po_number')
    .like('po_number', `${prefix}%`)
    .order('po_number', { ascending: false })
    .limit(1);

  if (error) {
    console.error('Error querying PO numbers:', error);
  }

  let nextNumber = 1;
  if (data && data.length > 0) {
    const lastNumber = data[0].po_number.split('-')[2];
    nextNumber = parseInt(lastNumber) + 1;
  }

  return `${prefix}${String(nextNumber).padStart(5, '0')}`;
}

// 记录产品成本历史
async function recordProductCostHistory(
  supabase: any,
  purchaseOrderItems: any[],
  purchaseOrderId: string,
  supplierId: string,
  orderDate: string,
  userId: string,
  currency: string = 'CNY' // ✅ 添加货币参数
) {
  try {
    console.log(`📊 开始记录成本历史，共 ${purchaseOrderItems.length} 个明细`);
    let recordedCount = 0;
    let skippedCount = 0;

    for (const item of purchaseOrderItems) {
      // 使用 SKU 作为关联键，如果没有 SKU 则跳过
      if (!item.sku) {
        console.warn(`⚠️ 跳过无SKU的明细: ${item.product_name} (原因: 该产品没有SKU)`);
        skippedCount++;
        continue;
      }

      console.log(`📝 记录产品成本: ${item.product_name} (SKU: ${item.sku})`);

      // 1. 将该产品（基于SKU）的旧成本记录设为非活跃
      const { error: updateError } = await supabase
        .from('product_cost_history')
        .update({ is_active: false })
        .eq('product_sku', item.sku)
        .eq('is_active', true);

      if (updateError) {
        console.error(`❌ 更新产品 SKU:${item.sku} 旧成本记录失败:`, updateError);
      }

      // 2. 插入新的成本记录（基于SKU）
      const { error: insertError } = await supabase
        .from('product_cost_history')
        .insert({
          product_sku: item.sku,
          product_name: item.product_name,
          product_id: item.product_id || null,
          supplier_id: supplierId,
          purchase_order_id: purchaseOrderId,
          purchase_order_item_id: item.id,
          unit_cost: item.unit_cost,
          currency: currency, // ✅ 使用传入的货币
          quantity: item.quantity,
          total_cost: item.total,
          tax_included: true, // 默认含税
          order_date: orderDate,
          is_active: true,
          created_by: userId,
          notes: `来自采购订单 ${purchaseOrderId.slice(0, 8)}..., 产品: ${item.product_name}`,
        });

      if (insertError) {
        console.error(`❌ 插入产品 SKU:${item.sku} 成本历史失败:`, insertError);
        console.error('插入数据:', {
          product_sku: item.sku,
          product_name: item.product_name,
          supplier_id: supplierId,
          unit_cost: item.unit_cost,
          quantity: item.quantity,
        });
      } else {
        console.log(`✅ 成功记录产品 ${item.product_name} 的成本历史: ¥${item.unit_cost} (SKU: ${item.sku})`);
        recordedCount++;
      }
    }

    console.log(`📊 成本记录完成: 成功 ${recordedCount} 个, 跳过 ${skippedCount} 个`);
  } catch (error) {
    console.error('❌ 记录成本历史时发生错误:', error);
    // 不中断主流程，只记录错误
  }
}
