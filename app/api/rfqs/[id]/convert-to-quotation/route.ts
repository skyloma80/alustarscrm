import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();

  try {
    const { id: rfqId } = await params;
    
    // 获取请求体参数
    const body = await request.json().catch(() => ({}));
    const defaultProfitMargin = body.profit_margin || 0.20; // 默认20%利润率
    
    console.log('📊 使用利润率:', (defaultProfitMargin * 100).toFixed(0) + '%');

    // 1. 获取当前用户
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    // 2. 获取 RFQ 数据
    const { data: rfq, error: rfqError } = await supabase
      .from('rfqs')
      .select('*')
      .eq('id', rfqId)
      .single();

    if (rfqError || !rfq) {
      return NextResponse.json({ error: 'RFQ 不存在' }, { status: 404 });
    }

    // 3. 获取客户ID（优先使用RFQ直接关联的，否则从项目获取）
    let customerId = rfq.customer_id;
    let customerName = '';

    if (!customerId && rfq.project_id) {
      // 从项目获取客户ID
      const { data: project, error: projectError } = await supabase
        .from('projects')
        .select('customer_id, customer_name')
        .eq('id', rfq.project_id)
        .single();

      if (project?.customer_id) {
        customerId = project.customer_id;
        customerName = project.customer_name || '';
      }
    }

    if (!customerId) {
      return NextResponse.json({ error: 'RFQ 未关联客户，无法创建报价单' }, { status: 400 });
    }

    // 4. 获取客户信息（名称和默认货币）
    let customerCurrency = 'USD'; // 默认货币
    if (!customerName) {
      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .select('name, currency')
        .eq('id', customerId)
        .single();

      if (customerError || !customer) {
        return NextResponse.json({ error: '客户不存在' }, { status: 404 });
      }
      
      customerName = customer.name;
      customerCurrency = customer.currency || 'USD';
    } else {
      // 如果已有客户名称，仍需获取客户货币
      const { data: customer } = await supabase
        .from('customers')
        .select('currency')
        .eq('id', customerId)
        .single();
      
      if (customer) {
        customerCurrency = customer.currency || 'USD';
      }
    }

    // 5. 获取 RFQ 产品明细
    const { data: rfqItems, error: itemsError } = await supabase
      .from('rfq_items')
      .select('*')
      .eq('rfq_id', rfqId)
      .order('sort_order');

    if (itemsError) {
      return NextResponse.json({ error: '获取产品明细失败' }, { status: 500 });
    }

    if (!rfqItems || rfqItems.length === 0) {
      return NextResponse.json({ error: 'RFQ 没有产品明细，无法创建报价单' }, { status: 400 });
    }

    // 6. 生成报价单编号
    const quotationNumber = await generateQuotationNumber(supabase);

    // 7. 计算有效期
    const validityDays = 30;
    const expiredAt = new Date();
    expiredAt.setDate(expiredAt.getDate() + validityDays);

    // 8. 创建报价单（使用客户默认货币）
    const { data: quotation, error: quotationError } = await supabase
      .from('quotations')
      .insert({
        quotation_number: quotationNumber,
        project_id: rfq.project_id,
        customer_id: customerId,
        customer_name: customerName,
        currency: customerCurrency, // ✅ 使用客户的货币（对外报价），RFQ的CNY仅用于国内采购
        incoterm: rfq.incoterm || 'FOB',
        payment_term: rfq.payment_terms || 'T/T',
        port_of_loading: rfq.port_of_loading,
        port_of_destination: rfq.port_of_destination,
        validity_days: validityDays,
        delivery_days: 30,
        status: 'draft',
        total_amount: 0,
        discount: 0,
        final_amount: 0,
        prepared_by: user.id,
        expired_at: expiredAt.toISOString(),
        notes: `基于 RFQ ${rfq.rfq_number} 创建${rfq.description ? `\n${rfq.description}` : ''}`,
      })
      .select()
      .single();

    if (quotationError || !quotation) {
      console.error('创建报价单失败:', quotationError);
      return NextResponse.json({ error: '创建报价单失败' }, { status: 500 });
    }

    // 9. 转换产品明细并获取成本信息
    let totalAmount = 0;
    const quotationItems = [];

    for (let index = 0; index < rfqItems.length; index++) {
      const item = rfqItems[index];
      
      // 查询产品的最新成本（基于 SKU）
      let unitPrice = item.target_price || 0;
      let costInfo: any = {};

      if (item.sku) {
        // 尝试从成本历史表获取最新成本（基于 SKU）
        const { data: costRecord } = await supabase
          .from('product_cost_history')
          .select(`
            unit_cost,
            currency,
            supplier_id,
            suppliers (name)
          `)
          .eq('product_sku', item.sku)
          .eq('is_active', true)
          .maybeSingle();

        if (costRecord) {
          // 有采购历史，使用真实成本 + 利润率
          const cost = costRecord.unit_cost;
          const profitMargin = defaultProfitMargin; // 使用传入的利润率
          
          // ⚠️ 注意：成本是CNY（国内采购统一CNY），报价单可能是其他货币（如EUR/USD）
          // 如果报价单货币 != CNY，需要用户手动调整价格或应用汇率
          // 这里仅做数值计算，不做货币转换
          unitPrice = cost * (1 + profitMargin);
          
          const supplier = costRecord.suppliers as any;
          
          costInfo = {
            cost_price: cost,  // 使用cost_price字段名保持一致
            currency: costRecord.currency,
            supplier_id: costRecord.supplier_id,
            supplier_name: supplier?.name || null,
            profit_margin: profitMargin,
            calculated_from: 'cost_history',
            sku: item.sku,
          };
        } else {
          // 无采购历史，使用目标价格
          if (item.target_price) {
            unitPrice = item.target_price;
            costInfo = {
              calculated_from: 'target_price',
              note: '基于RFQ目标价格，建议后续调整',
              sku: item.sku,
            };
          } else {
            // 完全没有价格参考
            unitPrice = 0;
            costInfo = {
              calculated_from: 'none',
              note: '无成本数据，请手动设置价格',
              sku: item.sku,
            };
          }
        }
      } else {
        // 产品没有 SKU，使用目标价格
        if (item.target_price) {
          unitPrice = item.target_price;
          costInfo = {
            calculated_from: 'target_price',
            note: '产品无SKU，基于RFQ目标价格',
          };
        } else {
          unitPrice = 0;
          costInfo = {
            calculated_from: 'none',
            note: '产品无SKU且无目标价格，请手动设置',
          };
        }
      }

      const totalPrice = unitPrice * item.quantity;
      totalAmount += totalPrice;

      // 计算利润率（如果有成本信息）
      let profitMargin = null;
      if (costInfo.cost_price && unitPrice > 0) {
        profitMargin = ((unitPrice - costInfo.cost_price) / costInfo.cost_price) * 100;
      }

      quotationItems.push({
        quotation_id: quotation.id,
        product_id: item.product_id,
        product_name: item.product_name,
        product_name_cn: item.product_name_cn,
        description: item.description || '',  // 产品描述
        sku: item.sku || null,  // SKU
        part_number: item.part_number || null,  // 产品型号
        specs: item.required_specs,
        quantity: item.quantity,
        unit: item.unit,
        unit_price: unitPrice,
        total_price: totalPrice,
        profit_margin: profitMargin,  // 保存利润率
        sort_order: index,
        notes: item.remarks,
        cost_info: costInfo,
        ai_recommended: false,
      });
    }

    // 9. 插入报价单明细
    const { error: itemsInsertError } = await supabase
      .from('quotation_items')
      .insert(quotationItems);

    if (itemsInsertError) {
      console.error('创建报价单明细失败:', itemsInsertError);
      // 回滚：删除报价单
      await supabase.from('quotations').delete().eq('id', quotation.id);
      return NextResponse.json({ error: '创建报价单明细失败' }, { status: 500 });
    }

    // 10. 更新报价单总金额
    await supabase
      .from('quotations')
      .update({
        total_amount: totalAmount,
        final_amount: totalAmount,
      })
      .eq('id', quotation.id);

    return NextResponse.json({
      success: true,
      quotation_id: quotation.id,
      quotation_number: quotationNumber,
      message: '转换成功，正在跳转到报价单编辑页面...',
    });

  } catch (error: any) {
    console.error('Error converting RFQ to quotation:', error);
    return NextResponse.json(
      { error: error.message || '服务器错误' },
      { status: 500 }
    );
  }
}

// 生成报价单编号
async function generateQuotationNumber(supabase: any): Promise<string> {
  const today = new Date();
  const year = today.getFullYear();
  const prefix = `QUO-${year}-`;
  
  const { data, error } = await supabase
    .from('quotations')
    .select('quotation_number')
    .like('quotation_number', `${prefix}%`)
    .order('created_at', { ascending: false })
    .limit(1);

  if (error || !data || data.length === 0) {
    return `${prefix}00001`;
  }

  const lastNumber = parseInt(data[0].quotation_number.split('-')[2]);
  const nextNumber = (lastNumber + 1).toString().padStart(5, '0');
  return `${prefix}${nextNumber}`;
}
