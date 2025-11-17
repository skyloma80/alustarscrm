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
        .from('rfq_supplier_records')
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

    // Update the supplier record with the quotation
    const { data, error } = await supabase
      .from('rfq_supplier_records')
      .update({
        quotation,
        reply_status: 'Replied',
        replied_at: new Date().toISOString(),
      })
      .eq('id', recordId)
      .eq('rfq_id', rfqId)
      .select()
      .single();

    if (error) {
      console.error('Error saving quotation:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Update RFQ status to 'Responded' if at least one supplier has replied
    const { data: rfqSuppliers } = await supabase
      .from('rfq_supplier_records')
      .select('reply_status')
      .eq('rfq_id', rfqId);

    const hasReplies = rfqSuppliers?.some(
      (record) => record.reply_status === 'Replied'
    );

    if (hasReplies) {
      await supabase
        .from('rfq_records')
        .update({ status: 'Responded' })
        .eq('id', rfqId)
        .eq('status', 'Sent'); // Only update if currently 'Sent'
    }

    return NextResponse.json(data);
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

    // Get RFQ with supplier records and quotations
    const { data: rfq, error: rfqError } = await supabase
      .from('rfq_records')
      .select(`
        *,
        projects (
          name,
          customer_name
        ),
        rfq_supplier_records (
          *,
          suppliers (
            id,
            supplier_number,
            name,
            email,
            phone,
            country
          )
        )
      `)
      .eq('id', rfqId)
      .single();

    if (rfqError) {
      console.error('Error fetching RFQ:', rfqError);
      return NextResponse.json({ error: rfqError.message }, { status: 500 });
    }

    if (!rfq) {
      return NextResponse.json({ error: 'RFQ not found' }, { status: 404 });
    }

    // Filter supplier records to only those with quotations
    const suppliersWithQuotations = rfq.rfq_supplier_records?.filter(
      (record: any) => record.quotation && record.reply_status === 'Replied'
    ) || [];

    return NextResponse.json({
      rfq,
      suppliers: suppliersWithQuotations.map((record: any) => ({
        supplier: record.suppliers,
        record: {
          id: record.id,
          rfq_id: record.rfq_id,
          supplier_id: record.supplier_id,
          send_status: record.send_status,
          sent_at: record.sent_at,
          reply_status: record.reply_status,
          replied_at: record.replied_at,
          quotation: record.quotation,
          notes: record.notes,
        },
        quotation: record.quotation,
      })),
    });
  } catch (error: any) {
    console.error('Error in GET /api/rfqs/[id]/quotations:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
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
    const supplier_record_id = searchParams.get('supplier_record_id');

    if (!supplier_record_id) {
      return NextResponse.json(
        { error: 'Supplier record ID is required' },
        { status: 400 }
      );
    }

    // Clear the quotation
    const { error } = await supabase
      .from('rfq_supplier_records')
      .update({
        quotation: null,
        reply_status: 'NoReply',
        replied_at: null,
      })
      .eq('id', supplier_record_id)
      .eq('rfq_id', rfqId);

    if (error) {
      console.error('Error deleting quotation:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Check if any quotations remain
    const { data: remainingQuotations } = await supabase
      .from('rfq_supplier_records')
      .select('reply_status')
      .eq('rfq_id', rfqId)
      .eq('reply_status', 'Replied');

    // Update RFQ status if no quotations remain
    if (!remainingQuotations || remainingQuotations.length === 0) {
      await supabase
        .from('rfq_records')
        .update({ status: 'Sent' })
        .eq('id', rfqId)
        .eq('status', 'Responded');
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
