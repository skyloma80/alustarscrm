import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/rfqs/[id]/save-selections
 * 保存RFQ产品供应商选择（支持混合采购）
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: rfqId } = await params;
    const body = await request.json();
    const { selections } = body;

    if (!selections || !Array.isArray(selections)) {
      return NextResponse.json(
        { error: 'Invalid selections data' },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // 获取当前用户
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

    // 验证RFQ是否存在
    const { data: rfq, error: rfqError } = await supabase
      .from('rfqs')
      .select('id, project_id, rfq_number')
      .eq('id', rfqId)
      .single();

    if (rfqError || !rfq) {
      return NextResponse.json(
        { error: 'RFQ not found' },
        { status: 404 }
      );
    }

    // 准备数据：批量upsert
    const records = selections.map((sel: any) => ({
      rfq_id: rfqId,
      rfq_item_id: sel.rfq_item_id || null,
      product_id: sel.product_id || null,
      selected_quotation_id: sel.quotation_id,
      selected_quotation_item_id: sel.quotation_item_id,
      selected_supplier_id: sel.supplier_id,
      unit_price: sel.unit_price,
      currency: sel.currency || 'USD',
      selection_reason: sel.selection_reason || 'manual',
      selection_notes: sel.selection_notes || '',
      selected_by: user.id,
    }));

    console.log('📝 准备保存的选择记录:', records.map(r => ({
      rfq_item_id: r.rfq_item_id,
      product_id: r.product_id,
      supplier_id: r.selected_supplier_id,
    })));

    // 使用upsert批量保存
    // 注意：新系统使用rfq_item_id，旧系统使用product_id
    const { data, error } = await supabase
      .from('rfq_product_selections')
      .upsert(records, {
        ignoreDuplicates: false,
      })
      .select();

    if (error) {
      console.error('Error saving selections:', error);
      return NextResponse.json(
        { 
          error: 'Failed to save selections', 
          details: error.message 
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `成功保存${data?.length || 0}个产品的供应商选择`,
      data,
      rfq: {
        id: rfq.id,
        rfq_number: rfq.rfq_number,
        project_id: rfq.project_id,
      },
    });
  } catch (error: any) {
    console.error('Error in save-selections API:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: error.message 
      },
      { status: 500 }
    );
  }
}
