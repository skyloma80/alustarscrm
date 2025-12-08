import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// POST /api/rfqs/[id]/quotations - Save or update supplier quotation
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id: rfqId } = await params;
    const body = await request.json();
    const { supplier_id, supplier_record_id, quotation } = body;

    // Support both supplier_id (new) and supplier_record_id (legacy)
    let recordId = supplier_record_id;
    
    if (!recordId && supplier_id) {
      // Find the supplier record by supplier_id
      const { data: record } = await supabase
        .from('rfq_suppliers')
        .select('id')
        .eq('rfq_id', rfqId)
        .eq('supplier_id', supplier_id)
        .single();
      
      recordId = record?.id;
    }

    if (!recordId || !quotation) {
      return NextResponse.json(
        { error: 'Supplier ID/record ID and quotation data are required' },
        { status: 400 }
      );
    }

    // 创建或更新 rfq_quotations 记录
    const quotationData = {
      rfq_id: rfqId,
      supplier_id: supplier_id,
      quotation_number: quotation.quotation_number || null,
      quoted_by: quotation.quoted_by || null,
      currency: quotation.currency || 'USD',
      incoterm: quotation.incoterm || null,
      payment_terms: quotation.payment_terms || null,
      delivery_terms: quotation.delivery_terms || quotation.shipping_terms || null,
      lead_time_days: quotation.lead_time_days || null,
      valid_until: quotation.valid_until || null,
      total_amount: quotation.total_price || 0,
      status: 'received',
      notes: quotation.notes || null,
    };

    // 检查是否已存在该供应商的报价
    const { data: existingQuotation } = await supabase
      .from('rfq_quotations')
      .select('id')
      .eq('rfq_id', rfqId)
      .eq('supplier_id', supplier_id)
      .maybeSingle();

    let quotationId: string;

    if (existingQuotation) {
      // 更新现有报价
      const { data: updatedQuotation, error: updateError } = await supabase
        .from('rfq_quotations')
        .update(quotationData)
        .eq('id', existingQuotation.id)
        .select('id')
        .single();

      if (updateError) {
        console.error('Error updating quotation:', updateError);
        return NextResponse.json({ error: updateError.message }, { status: 500 });
      }

      quotationId = updatedQuotation.id;

      // 删除旧的明细
      await supabase
        .from('rfq_quotation_items')
        .delete()
        .eq('quotation_id', quotationId);
    } else {
      // 创建新报价
      const { data: newQuotation, error: createError } = await supabase
        .from('rfq_quotations')
        .insert(quotationData)
        .select('id')
        .single();

      if (createError) {
        console.error('Error creating quotation:', createError);
        return NextResponse.json({ error: createError.message }, { status: 500 });
      }

      quotationId = newQuotation.id;
    }

    // 保存报价明细
    if (quotation.items && quotation.items.length > 0) {
      const quotationItems = quotation.items.map((item: any) => ({
        quotation_id: quotationId,
        product_id: item.product_id || null,
        product_name: item.product_name,
        sku: item.sku || null,  // ✅ 保存 SKU
        part_number: item.part_number || null,  // ✅ 保存 Part Number
        product_description: item.description || item.product_description || null,
        specifications: item.specifications || null,
        quantity: item.quantity,
        unit: item.unit || 'pcs',
        unit_price: item.unit_price || 0,
        total_price: item.total_price || (item.unit_price * item.quantity),
        moq: item.moq || null,
        lead_time_days: item.lead_time_days || null,
        origin_country: item.origin_country || null,
        notes: item.notes || item.remarks || null,
      }));

      const { error: itemsError } = await supabase
        .from('rfq_quotation_items')
        .insert(quotationItems);

      if (itemsError) {
        console.error('Error saving quotation items:', itemsError);
        return NextResponse.json({ error: itemsError.message }, { status: 500 });
      }
    }

    // 更新 rfq_suppliers 状态
    const { error: supplierUpdateError } = await supabase
      .from('rfq_suppliers')
      .update({
        reply_status: 'replied',
        replied_at: new Date().toISOString(),
      })
      .eq('id', recordId)
      .eq('rfq_id', rfqId);

    if (supplierUpdateError) {
      console.error('Error updating supplier status:', supplierUpdateError);
    }

    // Update RFQ status to 'Responded' if at least one supplier has replied
    const { data: rfqSuppliers } = await supabase
      .from('rfq_suppliers')
      .select('reply_status')
      .eq('rfq_id', rfqId);

    const hasReplies = rfqSuppliers?.some(
      (record) => record.reply_status === 'replied'
    );

    if (hasReplies) {
      await supabase
        .from('rfqs')
        .update({ status: 'quoted' })
        .eq('id', rfqId)
        .eq('status', 'sent'); // Only update if currently 'sent'
    }

    return NextResponse.json({ 
      success: true, 
      quotation_id: quotationId 
    });
  } catch (error: any) {
    console.error('Error in POST /api/rfqs/[id]/quotations:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET /api/rfqs/[id]/quotations - Get all quotations for an RFQ
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id: rfqId } = await params;

    // 获取 RFQ 基本信息
    const { data: rfq, error: rfqError } = await supabase
      .from('rfqs')
      .select('*')
      .eq('id', rfqId)
      .single();

    if (rfqError) {
      console.error('Error fetching RFQ:', rfqError);
      return NextResponse.json({ error: rfqError.message }, { status: 500 });
    }

    if (!rfq) {
      return NextResponse.json({ error: 'RFQ not found' }, { status: 404 });
    }

    // 获取该 RFQ 的所有报价（包含供应商信息和明细）
    const { data: quotations, error: quotationsError } = await supabase
      .from('rfq_quotations')
      .select(`
        *,
        suppliers (
          id,
          supplier_number,
          name,
          name_cn,
          email,
          phone,
          country
        ),
        rfq_quotation_items (*)
      `)
      .eq('rfq_id', rfqId)
      .order('quoted_at', { ascending: false });

    if (quotationsError) {
      console.error('Error fetching quotations:', quotationsError);
      return NextResponse.json({ error: quotationsError.message }, { status: 500 });
    }

    // 获取供应商状态信息
    const { data: supplierRecords } = await supabase
      .from('rfq_suppliers')
      .select('*')
      .eq('rfq_id', rfqId);

    // 组装返回数据
    const suppliersWithQuotations = (quotations || []).map((quotation: any) => {
      const supplierRecord = supplierRecords?.find(
        (r: any) => r.supplier_id === quotation.supplier_id
      );

      return {
        supplier: quotation.suppliers,
        record: supplierRecord || {
          rfq_id: rfqId,
          supplier_id: quotation.supplier_id,
          reply_status: 'replied',
        },
        quotation: {
          id: quotation.id,
          quotation_number: quotation.quotation_number,
          quoted_by: quotation.quoted_by,
          quoted_at: quotation.quoted_at,
          currency: quotation.currency,
          incoterm: quotation.incoterm,
          payment_terms: quotation.payment_terms,
          delivery_terms: quotation.delivery_terms,
          lead_time_days: quotation.lead_time_days,
          valid_until: quotation.valid_until,
          total_price: quotation.total_amount,
          status: quotation.status,
          notes: quotation.notes,
          items: quotation.rfq_quotation_items || [],
        },
      };
    });

    return NextResponse.json({
      rfq,
      suppliers: suppliersWithQuotations,
    });
  } catch (error: any) {
    console.error('❌ Error in GET /api/rfqs/[id]/quotations:', error);
    console.error('Error stack:', error.stack);
    return NextResponse.json(
      { error: error.message || 'Internal server error', details: error.toString() },
      { status: 500 }
    );
  }
}

// DELETE /api/rfqs/[id]/quotations/[supplier_record_id] - Delete a quotation
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id: rfqId } = await params;
    const { searchParams } = new URL(request.url);
    const quotation_id = searchParams.get('quotation_id');

    if (!quotation_id) {
      return NextResponse.json(
        { error: 'Quotation ID is required' },
        { status: 400 }
      );
    }

    // 删除报价明细
    await supabase
      .from('rfq_quotation_items')
      .delete()
      .eq('quotation_id', quotation_id);

    // 删除报价主记录
    const { error, data: deletedQuotation } = await supabase
      .from('rfq_quotations')
      .delete()
      .eq('id', quotation_id)
      .eq('rfq_id', rfqId)
      .select('supplier_id')
      .single();

    if (error) {
      console.error('Error deleting quotation:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // 更新 rfq_suppliers 状态
    if (deletedQuotation) {
      await supabase
        .from('rfq_suppliers')
        .update({
          reply_status: 'pending',
          replied_at: null,
        })
        .eq('rfq_id', rfqId)
        .eq('supplier_id', deletedQuotation.supplier_id);
    }

    // 检查是否还有其他报价
    const { data: remainingQuotations } = await supabase
      .from('rfq_quotations')
      .select('id')
      .eq('rfq_id', rfqId);

    // Update RFQ status if no quotations remain
    if (!remainingQuotations || remainingQuotations.length === 0) {
      await supabase
        .from('rfqs')
        .update({ status: 'sent' })
        .eq('id', rfqId)
        .eq('status', 'quoted');
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error in DELETE /api/rfqs/[id]/quotations:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
