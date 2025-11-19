import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/rfqs/[id]/selections
 * 获取RFQ的产品供应商选择记录
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rfqId } = await params;
    const supabase = await createClient();

    // 验证用户
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // 查询选择记录
    const { data: selectionsData, error } = await supabase
      .from('rfq_product_selections')
      .select('*')
      .eq('rfq_id', rfqId)
      .order('selected_at', { ascending: false });

    if (error) {
      console.error('Error fetching selections:', error);
      return NextResponse.json(
        { 
          error: 'Failed to fetch selections', 
          details: error.message 
        },
        { status: 500 }
      );
    }

    if (!selectionsData || selectionsData.length === 0) {
      return NextResponse.json({
        success: true,
        rfq_id: rfqId,
        selections: [],
        stats: {
          total_products: 0,
          unique_suppliers: 0,
          total_value: 0,
          currency: 'USD',
        },
      });
    }

    // 获取相关的产品、供应商、报价信息
    const productIds = selectionsData.map(s => s.product_id);
    const supplierIds = selectionsData.map(s => s.selected_supplier_id);
    const quotationIds = selectionsData.map(s => s.selected_quotation_id);

    const [productsRes, suppliersRes, quotationsRes] = await Promise.all([
      supabase.from('products').select('id, name, name_cn, sku, unit').in('id', productIds),
      supabase.from('suppliers').select('id, name, name_cn, contact_person').in('id', supplierIds),
      supabase.from('rfq_quotations').select('id, quotation_number, currency, incoterm, lead_time_days').in('id', quotationIds),
    ]);

    // 创建查找映射
    const productsMap = new Map(productsRes.data?.map(p => [p.id, p]) || []);
    const suppliersMap = new Map(suppliersRes.data?.map(s => [s.id, s]) || []);
    const quotationsMap = new Map(quotationsRes.data?.map(q => [q.id, q]) || []);

    // 格式化返回数据
    const selections = selectionsData.map((sel: any) => {
      const product = productsMap.get(sel.product_id);
      const supplier = suppliersMap.get(sel.selected_supplier_id);
      const quotation = quotationsMap.get(sel.selected_quotation_id);

      return {
        id: sel.id,
        product_id: sel.product_id,
        product_name: product?.name || 'Unknown Product',
        product_name_cn: product?.name_cn,
        product_sku: product?.sku,
        product_unit: product?.unit || 'pcs',
        
        selected_supplier_id: sel.selected_supplier_id,
        supplier_name: supplier?.name || 'Unknown Supplier',
        supplier_name_cn: supplier?.name_cn,
        supplier_contact: supplier?.contact_person,
        
        selected_quotation_id: sel.selected_quotation_id,
        quotation_number: quotation?.quotation_number,
        
        unit_price: sel.unit_price,
        currency: sel.currency,
        
        selection_reason: sel.selection_reason,
        selection_notes: sel.selection_notes,
        
        selected_at: sel.selected_at,
        
        // 额外信息
        incoterm: quotation?.incoterm,
        lead_time_days: quotation?.lead_time_days,
      };
    });

    // 统计信息
    const stats = {
      total_products: selections.length,
      unique_suppliers: new Set(selections.map(s => s.selected_supplier_id)).size,
      total_value: selections.reduce((sum, s) => sum + (s.unit_price || 0), 0),
      currency: selections[0]?.currency || 'USD',
    };

    return NextResponse.json({
      success: true,
      rfq_id: rfqId,
      selections,
      stats,
    });
  } catch (error: any) {
    console.error('Error in selections API:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: error.message 
      },
      { status: 500 }
      );
  }
}
