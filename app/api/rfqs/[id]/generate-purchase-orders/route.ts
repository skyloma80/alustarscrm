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
          name,
          customer_id
        ),
        rfq_supplier_records (
          *,
          suppliers (
            id,
            name,
            email,
            phone,
            address,
            city,
            country
          )
        )
      `)
      .eq('id', rfqId)
      .single();

    if (rfqError || !rfq) {
      return NextResponse.json({ error: 'RFQ not found' }, { status: 404 });
    }

    if (!aiAnalysis || !aiAnalysis.item_recommendations) {
      return NextResponse.json(
        { error: 'AI analysis data is required' },
        { status: 400 }
      );
    }

    // 根据方案类型准备供应商产品映射
    const supplierProductsMap = new Map<string, any[]>();
    
    if (planType === 'single') {
      // 单一供应商方案：从指定供应商采购所有产品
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

      // 使用该供应商报价中的所有产品
      const products = supplierRecord.quotation.items.map((item: any) => ({
        product_name: item.product_name,
        unit_price: item.unit_price,
        quantity: item.quantity,
        unit: item.unit,
        sku: item.sku || '',
      }));

      supplierProductsMap.set(singleSupplierId, products);
      
    } else {
      // 组合采购方案：按AI推荐从多个供应商采购
      for (const recommendation of aiAnalysis.item_recommendations) {
        const supplierId = recommendation.best_supplier_id;
        
        if (!supplierProductsMap.has(supplierId)) {
          supplierProductsMap.set(supplierId, []);
        }
        
        supplierProductsMap.get(supplierId)!.push({
          product_name: recommendation.item_name,
          unit_price: recommendation.unit_price,
          quantity: rfq.items.find((item: any) => 
            item.product_name === recommendation.item_name
          )?.quantity || 1,
          unit: rfq.items.find((item: any) => 
            item.product_name === recommendation.item_name
          )?.unit || 'pcs',
          sku: rfq.items.find((item: any) => 
            item.product_name === recommendation.item_name
          )?.sku || '',
        });
      }
    }

    // 为每个供应商创建采购订单
    const createdOrders = [];
    
    for (const [supplierId, products] of supplierProductsMap.entries()) {
      // 查找供应商信息
      const supplierRecord = rfq.rfq_supplier_records?.find(
        (r: any) => r.supplier_id === supplierId
      );
      
      if (!supplierRecord || !supplierRecord.suppliers) {
        continue;
      }

      const supplier = supplierRecord.suppliers;
      const quotation = supplierRecord.quotation;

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
          expected_delivery_date: quotation?.lead_time_days
            ? new Date(Date.now() + quotation.lead_time_days * 24 * 60 * 60 * 1000).toISOString()
            : null,
          subtotal,
          tax_rate: taxRate,
          tax_amount: taxAmount,
          grand_total: grandTotal,
          status: 'Draft',
          notes: planType === 'single'
            ? `由RFQ ${rfq.rfq_number} 自动生成\n\n采购方案：单一供应商方案\n供应商：${supplier.name}\n\n采购所有RFQ中的产品。`
            : `由RFQ ${rfq.rfq_number} 的AI分析结果自动生成\n\n采购方案：组合采购方案（最优成本）\n${aiAnalysis.item_recommendations
                .filter((r: any) => r.best_supplier_id === supplierId)
                .map((r: any) => `${r.item_name}: ${r.reason}`)
                .join('\n')}`,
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
        product_name: product.product_name,
        sku: product.sku,
        quantity: product.quantity,
        unit: product.unit,
        unit_cost: product.unit_price,
        total: product.unit_price * product.quantity,
        sort_order: index,
      }));

      const { error: itemsError } = await supabase
        .from('purchase_order_items')
        .insert(orderItems);

      if (itemsError) {
        console.error('Error creating purchase order items:', itemsError);
        // 如果明细创建失败，删除订单
        await supabase
          .from('purchase_orders')
          .delete()
          .eq('id', purchaseOrder.id);
        continue;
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
